import { NextRequest, NextResponse } from "next/server";
import { searchOpenAlex } from "@/lib/openalex";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();

  if (!query) {
    return NextResponse.json({ error: "Enter a research topic to search." }, { status: 400 });
  }
  if (query.length > 240) {
    return NextResponse.json({ error: "Search query is too long." }, { status: 400 });
  }

  try {
    const results = await searchOpenAlex(query);
    return NextResponse.json({ results, source: "OpenAlex" });
  } catch {
    return NextResponse.json({ error: "Literature search is temporarily unavailable. Please try again." }, { status: 502 });
  }
}
