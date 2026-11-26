import { NextResponse } from "next/server";

/**
 * GET /api/bills/[token]/pdf
 * Phase 4: Renders /b/[token] to a print-ready PDF matching the web bill pixel-for-pixel.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  return NextResponse.json(
    {
      token,
      status: "not_implemented_yet",
      nextStep: "Attach Playwright / Chromium HTML-to-PDF renderer for /b/[token]."
    },
    { status: 501 }
  );
}
