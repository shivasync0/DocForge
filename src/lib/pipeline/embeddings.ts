import { createHash } from "crypto";

const OPENAI_EMBEDDING_MODEL = "text-embedding-3-small";
const LOCAL_EMBEDDING_DIMENSIONS = 1536;

function tokenize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

function tokenToIndex(token: string, dimensions: number) {
  const digest = createHash("sha256").update(token).digest();
  return digest.readUInt32BE(0) % dimensions;
}

function deterministicEmbedding(text: string, dimensions = LOCAL_EMBEDDING_DIMENSIONS) {
  const values = new Array(dimensions).fill(0);
  const tokens = tokenize(text);

  if (!tokens.length) {
    return values;
  }

  for (const token of tokens) {
    const index = tokenToIndex(token, dimensions);
    values[index] += 1;
  }

  const magnitude = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0)) || 1;
  return values.map((value) => Number((value / magnitude).toFixed(6)));
}

async function embedWithOpenAI(texts: string[]) {
  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: OPENAI_EMBEDDING_MODEL,
      input: texts,
    }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`OpenAI embeddings request failed: ${message}`);
  }

  const payload = (await response.json()) as {
    data?: Array<{ embedding: number[] }>;
  };

  return payload.data?.map((item) => item.embedding) ?? [];
}

export async function generateEmbeddings(texts: string[]) {
  if (process.env.OPENAI_API_KEY) {
    try {
      return await embedWithOpenAI(texts);
    } catch {
      // Fall back to a deterministic local embedding so the demo still works offline.
    }
  }

  return texts.map((text) => deterministicEmbedding(text));
}

export function embedSingle(text: string) {
  return generateEmbeddings([text]).then((embeddings) => embeddings[0] ?? deterministicEmbedding(text));
}
