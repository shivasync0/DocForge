import type { ChatMessage, RetrievalContext } from "./types";
import { buildRagSystemPrompt } from "./prompt";

const OPENAI_CHAT_MODEL = "gpt-4o-mini";
const ANTHROPIC_CHAT_MODEL = "claude-3-5-sonnet-latest";

function trimMessages(history: ChatMessage[]) {
  return history.slice(-8);
}

function formatPrompt(context: RetrievalContext, history: ChatMessage[]) {
  return buildRagSystemPrompt(context, history);
}

async function callOpenAI(question: string, context: RetrievalContext, history: ChatMessage[]) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: OPENAI_CHAT_MODEL,
      temperature: 0.2,
      messages: [
        { role: "system", content: formatPrompt(context, history) },
        ...trimMessages(history),
        { role: "user", content: question },
      ],
    }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`OpenAI chat request failed: ${message}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  return payload.choices?.[0]?.message?.content?.trim() || "";
}

async function callAnthropic(question: string, context: RetrievalContext, history: ChatMessage[]) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env.ANTHROPIC_API_KEY ?? "",
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: ANTHROPIC_CHAT_MODEL,
      max_tokens: 1024,
      temperature: 0.2,
      system: formatPrompt(context, history),
      messages: [
        ...trimMessages(history),
        { role: "user", content: question },
      ],
    }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Anthropic chat request failed: ${message}`);
  }

  const payload = (await response.json()) as {
    content?: Array<{ text?: string }>;
  };

  return payload.content?.map((item) => item.text ?? "").join("").trim() || "";
}

function localAnswer(question: string, context: RetrievalContext) {
  const firstChunk = context.chunks[0];
  if (!firstChunk) {
    return `I could not find any matching documentation chunks for: ${question}`;
  }

  const metadata = firstChunk.metadata as Record<string, unknown>;
  const sourceTitle = String(metadata.title ?? "the documentation source");
  const headingPath = String(metadata.heading_path ?? "");

  return [
    `I found the closest relevant documentation in ${sourceTitle}${headingPath ? ` under ${headingPath}` : ""}.`,
    `\nRelevant excerpt: ${firstChunk.text.slice(0, 280)}${firstChunk.text.length > 280 ? "..." : ""}`,
    "\nUse the cited sources panel for exact links.",
  ].join("");
}

export async function generateRagAnswer(input: {
  question: string;
  context: RetrievalContext;
  history: ChatMessage[];
}) {
  if (process.env.OPENAI_API_KEY) {
    try {
      return { answer: await callOpenAI(input.question, input.context, input.history), model: OPENAI_CHAT_MODEL };
    } catch {
      // fall through to Anthropic or local fallback
    }
  }

  if (process.env.ANTHROPIC_API_KEY) {
    try {
      return { answer: await callAnthropic(input.question, input.context, input.history), model: ANTHROPIC_CHAT_MODEL };
    } catch {
      // fall through to local fallback
    }
  }

  return { answer: localAnswer(input.question, input.context), model: "local-fallback" };
}
