export type ScraperStatus = "idle" | "created" | "running" | "healthy" | "needs_heal" | "healing" | "failed";

export type ScraperRecord = {
  id: string;
  collectorId: string;
  url: string;
  description: string;
  createdAt: string;
  lastRunAt: string | null;
  lastHealAt: string | null;
  status: ScraperStatus;
  notes?: string;
};

export type BrightDataCliResult<T> = {
  ok: boolean;
  command: string;
  stdout: string;
  stderr: string;
  data: T | null;
};
