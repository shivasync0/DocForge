import { NextResponse } from "next/server";

import { listScrapers } from "@/data/scrapers-store";

export async function GET() {
  try {
    return NextResponse.json({
      ok: true,
      scrapers: listScrapers(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load scrapers.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
