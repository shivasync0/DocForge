import { randomUUID } from "crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "fs";
import path from "path";

import type { ScraperRecord, ScraperStatus } from "@/types/scraper";

const storePath =
  process.env.DOCFORGE_STORE_PATH ?? path.join(process.cwd(), "data", "docforge-store.json");

function ensureStoreDirectory() {
  mkdirSync(path.dirname(storePath), { recursive: true });
}

function readStore(): ScraperRecord[] {
  if (!existsSync(storePath)) {
    return [];
  }

  const raw = readFileSync(storePath, "utf8");
  if (!raw.trim()) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as ScraperRecord[];
    if (!Array.isArray(parsed)) {
      return [];
    }

    const deduped = new Map<string, ScraperRecord>();
    for (const record of parsed) {
      if (record?.collectorId) {
        deduped.set(record.collectorId, record);
      }
    }

    return Array.from(deduped.values());
  } catch {
    return [];
  }
}

function writeStore(records: ScraperRecord[]) {
  ensureStoreDirectory();
  const deduped = new Map<string, ScraperRecord>();
  for (const record of records) {
    if (record?.collectorId) {
      deduped.set(record.collectorId, record);
    }
  }

  writeFileSync(storePath, JSON.stringify(Array.from(deduped.values()), null, 2), "utf8");
}

export function listScrapers() {
  return readStore();
}

export function getScraperByCollectorId(collectorId: string) {
  return readStore().find((record) => record.collectorId === collectorId) ?? null;
}

export function createScraperRecord(input: {
  collectorId: string;
  url: string;
  description: string;
  status?: ScraperStatus;
  notes?: string;
}) {
  const records = readStore();
  const createdAt = new Date().toISOString();
  const record: ScraperRecord = {
    id: randomUUID(),
    collectorId: input.collectorId,
    url: input.url,
    description: input.description,
    createdAt,
    lastRunAt: null,
    lastHealAt: null,
    status: input.status ?? "created",
    notes: input.notes,
  };

  const nextRecords = records.filter((existingRecord) => existingRecord.collectorId !== input.collectorId);
  nextRecords.unshift(record);
  writeStore(nextRecords);
  return record;
}

export function updateScraperRecord(
  collectorId: string,
  patch: Partial<Omit<ScraperRecord, "id" | "collectorId" | "createdAt">>
) {
  const records = readStore();
  const index = records.findIndex((record) => record.collectorId === collectorId);
  if (index < 0) {
    return null;
  }

  const updated = {
    ...records[index],
    ...patch,
  };

  records[index] = updated;
  writeStore(records);
  return updated;
}
