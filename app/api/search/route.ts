import { NextRequest, NextResponse } from "next/server";
import { searchResearch } from "@/lib/research-engine";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();

  if (!query) {
    return NextResponse.json({ error: "Enter a research topic to search." }, { status: 400 });
  }
  if (query.length > 240) {
    return NextResponse.json({ error: "Search query is too long." }, { status: 400 });
  }

  try {
    const data = await searchResearch(query);
    if (data.sourceCount === 0) {
      return NextResponse.json({ error: "All scholarly sources are temporarily unavailable.", sources: data.sources }, { status: 502 });
    }
    return NextResponse.json({ ...data, source: "ShodhSetu Native Research Engine" });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Literature search is temporarily unavailable. Please try again."
    }, { status: 502 });
  }
}
