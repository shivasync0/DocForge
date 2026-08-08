import { NextResponse } from "next/server";

import { approveHeal, triggerHeal } from "@/lib/bright-data/cli";
import { getScraperByCollectorId, updateScraperRecord } from "@/data/scrapers-store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { collectorId?: string };
    const collectorId = body.collectorId?.trim();

    if (!collectorId) {
      return NextResponse.json(
        { error: "collectorId is required." },
        { status: 400 }
      );
    }

    const existing = getScraperByCollectorId(collectorId);
    if (!existing) {
      return NextResponse.json({ error: "Unknown collectorId." }, { status: 404 });
    }

    const healResult = await triggerHeal(collectorId);
    const approveResult = await approveHeal(collectorId);

    const updated = updateScraperRecord(collectorId, {
      lastHealAt: new Date().toISOString(),
      status: healResult.raw || approveResult.ok ? "healing" : "failed",
      notes: [healResult.raw, approveResult.stderr || approveResult.stdout, existing.notes]
        .filter(Boolean)
        .join("\n\n"),
    });

    return NextResponse.json({
      ok: true,
      scraper: updated,
      cli: {
        heal: healResult,
        approve: approveResult,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to heal scraper.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
