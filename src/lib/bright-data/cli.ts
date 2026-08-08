import { execFile } from "child_process";
import { promisify } from "util";

import type { BrightDataCliResult } from "@/types/scraper";

const execFileAsync = promisify(execFile);

export type BrightDataScraperCreateResult = {
  collectorId: string;
  raw: string;
};

export type BrightDataScraperRunResult = {
  collectorId: string;
  raw: string;
  parsed: unknown;
};

export type BrightDataScraperHealResult = {
  collectorId: string;
  raw: string;
};

function normalizeOutput(stdout: string, stderr: string) {
  return {
    stdout: stdout.trim(),
    stderr: stderr.trim(),
  };
}

async function runBdataCommand(args: string[]): Promise<BrightDataCliResult<unknown>> {
  try {
    const { stdout, stderr } = await execFileAsync("bdata", args, {
      env: {
        ...process.env,
        BRIGHT_DATA_API_TOKEN: process.env.BRIGHT_DATA_API_TOKEN,
      },
      windowsHide: true,
      maxBuffer: 1024 * 1024 * 8,
    });

    const output = normalizeOutput(stdout, stderr);
    return {
      ok: true,
      command: `bdata ${args.join(" ")}`,
      stdout: output.stdout,
      stderr: output.stderr,
      data: parseBestEffortJson(output.stdout),
    };
  } catch (error) {
    const failure = error as NodeJS.ErrnoException & {
      stdout?: string;
      stderr?: string;
    };

    const output = normalizeOutput(failure.stdout ?? "", failure.stderr ?? failure.message);
    return {
      ok: false,
      command: `bdata ${args.join(" ")}`,
      stdout: output.stdout,
      stderr: output.stderr,
      data: null,
    };
  }
}

function parseBestEffortJson(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    return { output: trimmed };
  }
}

function extractCollectorId(result: BrightDataCliResult<unknown>, fallbackUrl?: string) {
  const candidateValues = [
    typeof result.data === "object" && result.data ? JSON.stringify(result.data) : "",
    result.stdout,
  ].filter(Boolean);

  for (const value of candidateValues) {
    const match = value.match(/collector[_-]?id[:=\s]+([A-Za-z0-9_-]+)/i) ?? value.match(/collector[:=\s]+([A-Za-z0-9_-]+)/i);
    if (match?.[1]) {
      return match[1];
    }
  }

  if (fallbackUrl) {
    return `collector_${Buffer.from(fallbackUrl).toString("base64url").slice(0, 12)}`;
  }

  return `collector_${Date.now()}`;
}

export async function createScraper(url: string, description: string): Promise<BrightDataScraperCreateResult> {
  const result = await runBdataCommand(["scraper", "create", url, description]);
  const collectorId = extractCollectorId(result, url);

  return {
    collectorId,
    raw: [result.stdout, result.stderr].filter(Boolean).join("\n").trim(),
  };
}

export async function runScraper(collectorId: string): Promise<BrightDataScraperRunResult> {
  const result = await runBdataCommand(["scraper", "run", collectorId]);
  return {
    collectorId,
    raw: [result.stdout, result.stderr].filter(Boolean).join("\n").trim(),
    parsed: result.data,
  };
}

export async function triggerHeal(collectorId: string): Promise<BrightDataScraperHealResult> {
  const result = await runBdataCommand(["scraper", "heal", collectorId]);
  return {
    collectorId,
    raw: [result.stdout, result.stderr].filter(Boolean).join("\n").trim(),
  };
}

export async function approveHeal(collectorId: string): Promise<BrightDataCliResult<unknown>> {
  return runBdataCommand(["scraper", "approve", collectorId]);
}

export async function getScraperStatus(collectorId: string) {
  return runBdataCommand(["scraper", "status", collectorId]);
}
