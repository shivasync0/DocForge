import type { ChunkRecord, NormalizedDocument } from "./types";

const DEFAULT_CHUNK_SIZE = 800;
const DEFAULT_CHUNK_OVERLAP = 120;

function headingPathToString(headingPath: string[]) {
  return headingPath.filter(Boolean).join(" > ");
}

function splitBySentences(text: string) {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function sliceIntoChunks(text: string, chunkSize = DEFAULT_CHUNK_SIZE, chunkOverlap = DEFAULT_CHUNK_OVERLAP) {
  const sentences = splitBySentences(text);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    const next = current ? `${current} ${sentence}` : sentence;
    if (next.length <= chunkSize) {
      current = next;
      continue;
    }

    if (current) {
      chunks.push(current.trim());
    }

    const overlap = current.slice(Math.max(0, current.length - chunkOverlap)).trim();
    current = overlap ? `${overlap} ${sentence}`.trim() : sentence;
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}

export function chunkNormalizedDocument(document: NormalizedDocument): ChunkRecord[] {
  return document.sections.flatMap((section, sectionIndex) => {
    const textChunks = sliceIntoChunks(section.text);
    const headingPath = headingPathToString(section.headingPath);

    return textChunks.map((text, chunkIndex) => {
      const id = `${document.sourceUrl || document.title}:${sectionIndex}:${chunkIndex}`;

      return {
        id,
        text,
        metadata: {
          collectorId: "",
          source_url: section.sourceUrl || document.sourceUrl,
          title: document.title,
          heading_path: headingPath,
          chunk_id: id,
          section_index: sectionIndex,
        },
        embedding: [],
      };
    });
  });
}
