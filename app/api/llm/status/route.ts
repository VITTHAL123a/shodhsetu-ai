import { NextResponse } from "next/server";
import { getLocalModelStatus } from "@/lib/local-llm";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const status = await getLocalModelStatus();
  return NextResponse.json({
    mode: status.available ? "local-llm-ready" : "keyless-evidence-fallback",
    localModelAvailable: status.available,
    model: status.model,
    reason: status.reason ?? null,
    apiKeyRequired: false
  }, { headers: { "Cache-Control": "no-store" } });
}
