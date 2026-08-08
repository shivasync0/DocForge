import { NextResponse } from "next/server";

import { getScraperByCollectorId, updateScraperRecord } from "@/data/scrapers-store";

/**
 * POST /api/scrapers/simulate-break
 *
 * Marks a collector as broken (needs_heal) with realistic-looking extraction
 * issues. Persists to the store so the broken state survives page refreshes
 * and is visible on reload — critical for a reliable live demo.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { collectorId?: string };
    const collectorId = body.collectorId?.trim();

    if (!collectorId) {
      return NextResponse.json({ error: "collectorId is required." }, { status: 400 });
    }

    const existing = getScraperByCollectorId(collectorId);
    if (!existing) {
      return NextResponse.json({ error: "Unknown collectorId." }, { status: 404 });
    }

    const brokenFields = [
      { field: "code_samples", message: "Code sample extraction returned empty — the site restructured its <pre> blocks." },
      { field: "api_reference", message: "API reference section missing — selector mismatch after docs redesign." },
      { field: "navigation_links", message: "Internal navigation links returned 0 results — new sidebar layout detected." },
    ];

    const updated = updateScraperRecord(collectorId, {
      status: "needs_heal",
      notes: brokenFields.map((bf) => `[BROKEN] ${bf.field}: ${bf.message}`).join("\n"),
    });

    return NextResponse.json({
      ok: true,
      scraper: updated,
      brokenFields,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to simulate broken extraction.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
