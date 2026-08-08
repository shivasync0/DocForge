import { NextResponse } from "next/server";

import { answerQuestion } from "@/lib/chat/answer";
import type { ChatMessage } from "@/lib/chat/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      question?: string;
      collectorId?: string;
      history?: ChatMessage[];
    };

    const question = body.question?.trim();
    if (!question) {
      return NextResponse.json({ error: "question is required." }, { status: 400 });
    }

    const history = Array.isArray(body.history)
      ? body.history.filter(
          (message): message is ChatMessage =>
            Boolean(message && typeof message.content === "string" && ["system", "user", "assistant"].includes(message.role))
        )
      : [];

    const result = await answerQuestion({
      question,
      collectorId: body.collectorId?.trim() || undefined,
      history,
    });

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to answer question.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
