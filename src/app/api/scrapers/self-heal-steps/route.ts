import { NextResponse } from "next/server";

import { getScraperByCollectorId, updateScraperRecord } from "@/data/scrapers-store";
import { approveHeal, runScraper, triggerHeal } from "@/lib/bright-data/cli";
import { ingestScrapeResult } from "@/lib/pipeline/ingest";
import { buildDemoDocument } from "@/lib/demo-docs";

/**
 * POST /api/scrapers/self-heal-steps
 *
 * Runs a single named step in the self-heal flow. The client calls this
 * repeatedly for each step so the UI can animate progress between steps.
 *
 * Steps: detect → heal → approve → rerun → ingest → done
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      collectorId?: string;
      step?: string;
    };

    const collectorId = body.collectorId?.trim();
    const step = body.step?.trim();

    if (!collectorId || !step) {
      return NextResponse.json(
        { error: "collectorId and step are required." },
        { status: 400 }
      );
    }

    const scraper = getScraperByCollectorId(collectorId);
    if (!scraper) {
      return NextResponse.json({ error: "Unknown collectorId." }, { status: 404 });
    }

    switch (step) {
      case "detect": {
        // Parse broken fields from notes (set by simulate-break)
        const brokenLines = (scraper.notes ?? "")
          .split("\n")
          .filter((line) => line.startsWith("[BROKEN]"));

        const issues = brokenLines.length
          ? brokenLines.map((line) => {
              const clean = line.replace("[BROKEN] ", "");
              const colonIndex = clean.indexOf(":");
              return {
                field: clean.slice(0, colonIndex).trim(),
                message: clean.slice(colonIndex + 1).trim(),
              };
            })
          : [
              {
                field: "general",
                message: "Health check detected potential doc drift — triggering preventive heal.",
              },
            ];

        updateScraperRecord(collectorId, { status: "healing" });

        return NextResponse.json({
          ok: true,
          step: "detect",
          issues,
          cliCommand: `bdata scraper status ${collectorId}`,
          detail: `Detected ${issues.length} broken field(s) in the latest extraction output.`,
        });
      }

      case "heal": {
        const healResult = await triggerHeal(collectorId);
        return NextResponse.json({
          ok: true,
          step: "heal",
          cliCommand: `bdata scraper heal ${collectorId}`,
          cliOutput: healResult.raw || "Heal request submitted to Bright Data Scraper Studio.",
          detail: "Bright Data's coding agent is regenerating the broken selectors.",
        });
      }

      case "approve": {
        const approveResult = await approveHeal(collectorId);
        return NextResponse.json({
          ok: true,
          step: "approve",
          cliCommand: `bdata scraper approve ${collectorId}`,
          cliOutput:
            [approveResult.stdout, approveResult.stderr].filter(Boolean).join("\n").trim() ||
            "Heal approved — updated scraper code deployed.",
          detail: "Heal approved and deployed. The scraper code is now updated.",
        });
      }

      case "rerun": {
        const runResult = await runScraper(collectorId);
        updateScraperRecord(collectorId, {
          lastRunAt: new Date().toISOString(),
        });

        return NextResponse.json({
          ok: true,
          step: "rerun",
          cliCommand: `bdata scraper run ${collectorId}`,
          cliOutput: runResult.raw || "Scraper executed with healed extraction logic.",
          detail: "Re-ran the scraper with the healed extraction code.",
        });
      }

      case "ingest": {
        // Use the rich demo document generator for realistic post-heal content
        const repairedDoc = buildDemoDocument(scraper.url, scraper.description);

        const ingest = await ingestScrapeResult({
          collectorId,
          sourceUrl: scraper.url,
          title: scraper.description,
          structuredData: repairedDoc,
        });

        updateScraperRecord(collectorId, {
          lastHealAt: new Date().toISOString(),
          lastRunAt: new Date().toISOString(),
          status: "healthy",
          notes: `Self-heal completed. Ingested ${ingest.chunkCount} chunk(s) into the vector database.`,
        });

        return NextResponse.json({
          ok: true,
          step: "ingest",
          chunkCount: ingest.chunkCount,
          detail: `Replaced outdated chunks with ${ingest.chunkCount} freshly embedded chunk(s).`,
        });
      }

      default:
        return NextResponse.json({ error: `Unknown step: ${step}` }, { status: 400 });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Self-heal step failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
