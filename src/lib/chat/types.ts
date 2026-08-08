import type { VectorSearchResult } from "@/lib/pipeline/vector-store";

export type ChatRole = "system" | "user" | "assistant";

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export type ChatCitation = {
  id: string;
  title: string;
  sourceUrl: string;
  headingPath: string;
  excerpt: string;
  distance?: number;
};

export type ChatRequest = {
  question: string;
  collectorId?: string;
  history?: ChatMessage[];
};

export type ChatResponse = {
  answer: string;
  citations: ChatCitation[];
  model: string;
  sourcesUsed: number;
  history: ChatMessage[];
};

export type RetrievalContext = {
  question: string;
  chunks: VectorSearchResult[];
};
