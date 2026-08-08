import { NextResponse } from "next/server";

import { createScraper } from "@/lib/bright-data/cli";
import { createScraperRecord } from "@/data/scrapers-store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: string; description?: string };
    const url = body.url?.trim();
    const description = body.description?.trim();

    if (!url || !description) {
      return NextResponse.json(
        { error: "Both url and description are required." },
        { status: 400 }
      );
    }

    const created = await createScraper(url, description);
    const record = createScraperRecord({
      collectorId: created.collectorId,
      url,
      description,
      notes: created.raw || undefined,
    });

    return NextResponse.json({
      ok: true,
      scraper: record,
      cli: created,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create scraper.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
