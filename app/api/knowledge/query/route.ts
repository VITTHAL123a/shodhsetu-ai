import { NextRequest, NextResponse } from "next/server";
import { retrieveKnowledge, type KnowledgeDocument } from "@/lib/knowledge-retrieval";
export const runtime = "nodejs";
export const maxDuration = 30;
export async function POST(request: NextRequest) {
  let body: any; try { body = await request.json(); } catch { return NextResponse.json({ error: "Send a valid JSON request." }, { status: 400 }); }
  const query = typeof body?.query === "string" ? body.query.trim() : "";
  if (query.length < 2 || query.length > 2000) return NextResponse.json({ error: "Query must contain 2 to 2,000 characters." }, { status: 400 });
  if (!Array.isArray(body?.documents) || body.documents.length < 1 || body.documents.length > 10) return NextResponse.json({ error: "Provide between 1 and 10 indexed documents." }, { status: 400 });
  let total = 0; const documents: KnowledgeDocument[] = [];
  for (const item of body.documents) {
    if (!item || typeof item.text !== "string" || !item.text.trim() || typeof item.name !== "string" || typeof item.id !== "string") return NextResponse.json({ error: "Each document must include id, name and readable text." }, { status: 400 });
    if (item.text.length > 120_000) return NextResponse.json({ error: item.name + " exceeds the 120,000 character limit." }, { status: 413 });
    total += item.text.length; if (total > 500_000) return NextResponse.json({ error: "Combined document text exceeds 500,000 characters." }, { status: 413 });
    documents.push({ id: item.id.slice(0, 100), name: item.name.slice(0, 240), text: item.text });
  }
  const evidence = retrieveKnowledge(documents, query, Number.isInteger(body.topK) ? body.topK : 6);
  return NextResponse.json({ mode: "native-bm25-evidence-retrieval", query, documentsSearched: documents.length, evidence, answerGenerated: false, limitations: ["Retrieval uses BM25-style lexical matching, not vector embeddings or semantic similarity.", "Returned passages are evidence candidates; read the original document before relying on them.", "No LLM answer is generated, so the endpoint does not invent a synthesis."] });
}
