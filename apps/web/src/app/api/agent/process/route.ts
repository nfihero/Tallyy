import { TallySmallAgent } from "@tally/agent";
import { NextResponse } from "next/server";

/**
 * POST /api/agent/process
 * Invoked after the mobile offline queue uploads a receipt photo or voice memo.
 * Runs the Flash-class multimodal agent and deterministic clarification rules.
 */
export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured" },
      { status: 500 }
    );
  }

  const body = await request.json();
  const agent = new TallySmallAgent({
    apiKey,
    modelId: process.env.GEMINI_MODEL_ID
  });

  // Scaffold handler — Phase 2 wires Supabase Storage download + DB commit + audit log
  if (body.mode === "voice_or_text") {
    const actions = await agent.parseVoiceOrText({
      text: body.text,
      audioBase64: body.audioBase64,
      audioMimeType: body.audioMimeType,
      defaultHourlyCents: body.defaultHourlyCents ?? 8500,
      defaultMarkupPct: body.defaultMarkupPct ?? 0,
      ratePresets: body.ratePresets ?? []
    });
    return NextResponse.json({ actions });
  }

  return NextResponse.json({
    status: "queued",
    message: "Receipt ingestion route scaffold ready for Supabase Storage wiring."
  });
}
