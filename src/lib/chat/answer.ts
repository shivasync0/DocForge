import type { ChatCitation, ChatMessage, ChatResponse, RetrievalContext } from "./types";
import { generateRagAnswer } from "./llm";
import { buildRetrieverQuery } from "@/lib/pipeline/ingest";

function toCitation(chunk: RetrievalContext["chunks"][number], index: number): ChatCitation {
  const metadata = chunk.metadata as Record<string, unknown>;
  return {
    id: `${index + 1}`,
    title: String(metadata.title ?? "Untitled source"),
    sourceUrl: String(metadata.source_url ?? ""),
    headingPath: String(metadata.heading_path ?? ""),
    excerpt: chunk.text.slice(0, 280),
    distance: chunk.distance,
  };
}

export async function answerQuestion(input: {
  question: string;
  collectorId?: string;
  history?: ChatMessage[];
}): Promise<ChatResponse> {
  const history = input.history ?? [];
  const retrieval = await buildRetrieverQuery(input.question, input.collectorId);
  const completion = await generateRagAnswer({
    question: input.question,
    context: retrieval,
    history,
  });

  const citations = retrieval.chunks.map(toCitation);

  return {
    answer: completion.answer,
    citations,
    model: completion.model,
    sourcesUsed: citations.length,
    history: [...history, { role: "user", content: input.question }, { role: "assistant", content: completion.answer }],
  };
}
