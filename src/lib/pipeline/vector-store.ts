import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";

import { ChromaClient } from "chromadb";

import type { ChunkRecord } from "./types";

export type VectorSearchResult = {
  id: string;
  text: string;
  metadata: Record<string, unknown>;
  distance?: number;
};

type VectorCollection = {
  add: (input: {
    ids: string[];
    embeddings: number[][];
    documents: string[];
    metadatas: Record<string, unknown>[];
  }) => Promise<void>;
  upsert?: (input: {
    ids: string[];
    embeddings: number[][];
    documents: string[];
    metadatas: Record<string, unknown>[];
  }) => Promise<void>;
  query: (input: {
    queryEmbeddings: number[][];
    nResults: number;
    where?: Record<string, unknown>;
  }) => Promise<{
    ids?: Array<Array<string> | null>;
    documents?: Array<Array<string | null> | null>;
    metadatas?: Array<Array<Record<string, unknown> | null> | null>;
    distances?: Array<Array<number | null> | null>;
  }>;
  delete?: (input: { where?: Record<string, unknown> }) => Promise<void>;
};

type LocalVectorEntry = ChunkRecord & { collectorId: string };

let cachedCollection: Promise<VectorCollection | null> | null = null;
let chromaUnavailable = false;

const vectorStorePath =
  process.env.DOCFORGE_VECTOR_STORE_PATH ?? path.join(process.cwd(), "data", "docforge-vectors.json");

function ensureVectorStoreDirectory() {
  mkdirSync(path.dirname(vectorStorePath), { recursive: true });
}

function readLocalVectorStore(): LocalVectorEntry[] {
  if (!existsSync(vectorStorePath)) {
    return [];
  }

  try {
    const raw = readFileSync(vectorStorePath, "utf8");
    if (!raw.trim()) {
      return [];
    }

    const parsed = JSON.parse(raw) as LocalVectorEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalVectorStore(entries: LocalVectorEntry[]) {
  ensureVectorStoreDirectory();
  writeFileSync(vectorStorePath, JSON.stringify(entries, null, 2), "utf8");
}

function cosineSimilarity(left: number[], right: number[]) {
  let dotProduct = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;

  const length = Math.min(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    dotProduct += left[index] * right[index];
    leftMagnitude += left[index] * left[index];
    rightMagnitude += right[index] * right[index];
  }

  if (!leftMagnitude || !rightMagnitude) {
    return 0;
  }

  return dotProduct / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
}

async function getChromaCollection() {
  if (chromaUnavailable) {
    return null;
  }

  if (!cachedCollection) {
    cachedCollection = (async () => {
      try {
        const chroma = new ChromaClient({
          path: process.env.CHROMA_URL || "http://localhost:8000",
        });

        return (await chroma.createCollection({ name: "docforge_chunks" })) as unknown as VectorCollection;
      } catch {
        chromaUnavailable = true;
        return null;
      }
    })();
  }

  return cachedCollection;
}

export async function replaceCollectorChunks(collectorId: string, chunks: ChunkRecord[]) {
  const collection = await getChromaCollection();
  const payload = {
    ids: chunks.map((chunk) => chunk.id),
    embeddings: chunks.map((chunk) => chunk.embedding),
    documents: chunks.map((chunk) => chunk.text),
    metadatas: chunks.map((chunk) => ({
      ...chunk.metadata,
      collector_id: collectorId,
    })),
  };

  if (!collection) {
    const nextEntries: LocalVectorEntry[] = [
      ...readLocalVectorStore().filter((entry) => entry.collectorId !== collectorId),
      ...chunks.map((chunk, index) => ({
        ...chunk,
        collectorId,
        metadata: {
          ...chunk.metadata,
          collector_id: collectorId,
        },
        embedding: payload.embeddings[index] ?? chunk.embedding,
      })),
    ];

    writeLocalVectorStore(nextEntries);
    return;
  }

  if (collection.delete) {
    await collection.delete({ where: { collector_id: collectorId } });
  }

  if (collection.upsert) {
    await collection.upsert(payload);
    return;
  }

  await collection.add(payload);
}

export async function searchVectorStore(
  queryEmbedding: number[],
  collectorId?: string,
  limit = 5
): Promise<VectorSearchResult[]> {
  const collection = await getChromaCollection();

  if (!collection) {
    return readLocalVectorStore()
      .filter((entry) => (collectorId ? entry.collectorId === collectorId : true))
      .map((entry) => ({
        id: entry.id,
        text: entry.text,
        metadata: entry.metadata,
        distance: 1 - cosineSimilarity(queryEmbedding, entry.embedding),
      }))
      .sort((left, right) => (left.distance ?? 1) - (right.distance ?? 1))
      .slice(0, limit);
  }

  const result = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: limit,
    where: collectorId ? { collector_id: collectorId } : undefined,
  });

  const ids = result.ids?.[0] ?? [];
  const documents = result.documents?.[0] ?? [];
  const metadatas = result.metadatas?.[0] ?? [];
  const distances = result.distances?.[0] ?? [];

  const results = ids
    .map((id, index) => {
      const text = documents[index] ?? "";
      const metadata = metadatas[index] ?? {};
      const distance = distances[index] ?? undefined;

      if (!id || !text) {
        return null;
      }

      return {
        id,
        text,
        metadata,
        ...(distance === undefined ? {} : { distance }),
      } satisfies VectorSearchResult;
    })
    .filter((value): value is VectorSearchResult => Boolean(value));

  return results;
}
