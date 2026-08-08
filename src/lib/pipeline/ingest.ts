import { chunkNormalizedDocument } from "./chunk";
import { embedSingle, generateEmbeddings } from "./embeddings";
import { normalizeBrightDataDocument } from "./normalize";
import { replaceCollectorChunks, searchVectorStore } from "./vector-store";
import type { VectorSearchResult } from "./vector-store";
import type { BrightDataStructuredDocument, IngestResult } from "./types";

export async function ingestScrapeResult(input: {
  collectorId: string;
  sourceUrl: string;
  title?: string;
  structuredData: BrightDataStructuredDocument | unknown;
}) : Promise<IngestResult> {
  const normalized = normalizeBrightDataDocument(input.structuredData, input.sourceUrl);
  const chunks = chunkNormalizedDocument({
    ...normalized,
    title: input.title?.trim() || normalized.title,
  });

  const embeddings = await generateEmbeddings(chunks.map((chunk) => chunk.text));
  const enrichedChunks = chunks.map((chunk, index) => ({
    ...chunk,
    metadata: {
      ...chunk.metadata,
      collectorId: input.collectorId,
    },
    embedding: embeddings[index] ?? [],
  }));

  await replaceCollectorChunks(input.collectorId, enrichedChunks);

  return {
    collectorId: input.collectorId,
    title: normalized.title,
    sourceUrl: normalized.sourceUrl,
    chunkCount: enrichedChunks.length,
    updatedAt: new Date().toISOString(),
  };
}

export async function updateKnowledgeBaseAfterRescrape(input: {
  collectorId: string;
  sourceUrl: string;
  structuredData: BrightDataStructuredDocument | unknown;
  title?: string;
}) {
  return ingestScrapeResult(input);
}

export async function buildRetrieverQuery(question: string, collectorId?: string): Promise<{
  question: string;
  embedding: number[];
  chunks: VectorSearchResult[];
}> {
  const embedding = await embedSingle(question);
  const chunks = await searchVectorStore(embedding, collectorId, 5);

  return {
    question,
    embedding,
    chunks,
  };
}
