export type BrightDataSection = {
  heading?: string;
  level?: number;
  text?: string;
  url?: string;
  children?: BrightDataSection[];
};

export type BrightDataStructuredDocument = {
  title?: string;
  url?: string;
  sections?: BrightDataSection[];
  content?: string;
  text?: string;
  [key: string]: unknown;
};

export type NormalizedSection = {
  headingPath: string[];
  level: number;
  text: string;
  sourceUrl: string;
};

export type NormalizedDocument = {
  title: string;
  sourceUrl: string;
  sections: NormalizedSection[];
  raw: unknown;
};

export type ChunkMetadata = {
  collectorId: string;
  source_url: string;
  title: string;
  heading_path: string;
  chunk_id: string;
  section_index: number;
};

export type ChunkRecord = {
  id: string;
  text: string;
  metadata: ChunkMetadata;
  embedding: number[];
};

export type IngestResult = {
  collectorId: string;
  title: string;
  sourceUrl: string;
  chunkCount: number;
  updatedAt: string;
};
