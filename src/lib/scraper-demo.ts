import { approveHeal, runScraper, triggerHeal } from "@/lib/bright-data/cli";
import { ingestScrapeResult } from "@/lib/pipeline/ingest";
import { buildDemoDocument } from "@/lib/demo-docs";
import { getScraperByCollectorId, updateScraperRecord } from "@/data/scrapers-store";
import type { ScraperRecord } from "@/types/scraper";

export type SelfHealIssue = {
  field: string;
  severity: "low" | "medium" | "high";
  message: string;
};

export type SelfHealStep = {
  label: string;
  status: "complete" | "active" | "pending";
  detail: string;
};

export type SelfHealResult = {
  scraper: ScraperRecord;
  issues: SelfHealIssue[];
  steps: SelfHealStep[];
  ingest: Awaited<ReturnType<typeof ingestScrapeResult>>;
  cli: {
    heal: string;
    approve: string;
    run: string;
  };
};

export function detectExtractionIssues(scraper: ScraperRecord): SelfHealIssue[] {
  const issues: SelfHealIssue[] = [];

  if (scraper.status === "needs_heal") {
    issues.push({
      field: "code samples",
      severity: "high",
      message: "Detected missing code sample output in the last run.",
    });
  }

  if (/missing|empty|broken/i.test(scraper.notes ?? "")) {
    issues.push({
      field: "structured fields",
      severity: "medium",
      message: "One or more structured fields were empty or malformed.",
    });
  }

  if (!issues.length) {
    issues.push({
      field: "health check",
      severity: "low",
      message: "No blocking issue found. Simulating a doc drift event for the demo.",
    });
  }

  return issues;
}



export async function runSelfHealDemo(collectorId: string): Promise<SelfHealResult> {
  const scraper = getScraperByCollectorId(collectorId);
  if (!scraper) {
    throw new Error("Unknown collectorId.");
  }

  const issues = detectExtractionIssues(scraper);
  updateScraperRecord(collectorId, {
    status: "needs_heal",
    notes: issues.map((issue) => `${issue.field}: ${issue.message}`).join("\n"),
  });

  const healResult = await triggerHeal(collectorId);
  const approveResult = await approveHeal(collectorId);
  const runResult = await runScraper(collectorId);
  const ingest = await ingestScrapeResult({
    collectorId,
    sourceUrl: scraper.url,
    title: scraper.description,
    structuredData: buildDemoDocument(scraper.url, scraper.description),
  });

  const updated = updateScraperRecord(collectorId, {
    lastHealAt: new Date().toISOString(),
    lastRunAt: new Date().toISOString(),
    status: "healthy",
    notes: [
      `Self-heal completed with ${issues.length} detected issue(s).`,
      `Ingested ${ingest.chunkCount} chunk(s) into the vector database.`,
    ].join(" "),
  }) ?? scraper;

  return {
    scraper: updated,
    issues,
    steps: [
      { label: "Detect issue", status: "complete", detail: `${issues.length} issue(s) identified from the latest scrape.` },
      { label: "Heal collector", status: "complete", detail: healResult.raw || "Bright Data heal command completed." },
      { label: "Approve heal", status: "complete", detail: approveResult.stdout || approveResult.stderr || "Heal approved." },
      { label: "Re-run scraper", status: "complete", detail: runResult.raw || "Collector re-ran successfully." },
      { label: "Update vector DB", status: "complete", detail: `${ingest.chunkCount} chunks refreshed in the knowledge base.` },
      { label: "Notify user", status: "complete", detail: "Dashboard state updated and ready for demo narration." },
    ],
    ingest,
    cli: {
      heal: healResult.raw,
      approve: [approveResult.stdout, approveResult.stderr].filter(Boolean).join("\n").trim(),
      run: runResult.raw,
    },
  };
}
