import type { ChatMessage, RetrievalContext } from "./types";

function stringifyHistory(history: ChatMessage[]) {
  return history
    .slice(-8)
    .map((message) => `${message.role.toUpperCase()}: ${message.content.trim()}`)
    .join("\n");
}

function stringifySources(context: RetrievalContext) {
  if (!context.chunks.length) {
    return "No source chunks were retrieved.";
  }

  return context.chunks
    .map((chunk, index) => {
      const metadata = chunk.metadata as Record<string, unknown>;
      const title = String(metadata.title ?? "Untitled source");
      const sourceUrl = String(metadata.source_url ?? "");
      const headingPath = String(metadata.heading_path ?? "");
      return [
        `[${index + 1}] ${title}`,
        `URL: ${sourceUrl}`,
        `Heading: ${headingPath}`,
        `Content: ${chunk.text}`,
      ].join("\n");
    })
    .join("\n\n");
}

export function buildRagSystemPrompt(context: RetrievalContext, history: ChatMessage[] = []) {
  return [
    "You are DocForge, a documentation assistant that answers strictly from provided source chunks.",
    "If the answer is not supported by the chunks, say so directly and suggest what source is missing.",
    "Use short citations in the form [1], [2], etc. when referencing the provided sources.",
    "Prefer precise, factual, and concise answers.",
    "Do not invent links, APIs, or scraper behavior that is not in the sources.",
    "",
    "Conversation history:",
    stringifyHistory(history) || "No prior conversation.",
    "",
    "Retrieved sources:",
    stringifySources(context),
    "",
    "Respond with plain text only.",
  ].join("\n");
}
