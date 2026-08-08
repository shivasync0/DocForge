import { NextResponse } from "next/server";

import { runSelfHealDemo } from "@/lib/scraper-demo";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { collectorId?: string };
    const collectorId = body.collectorId?.trim();

    if (!collectorId) {
      return NextResponse.json({ error: "collectorId is required." }, { status: 400 });
    }

    const result = await runSelfHealDemo(collectorId);

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to run self-heal demo.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
