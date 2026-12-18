import { NextRequest, NextResponse } from "next/server";
import { type KnowledgeDocument } from "@/lib/knowledge-retrieval";
import { retrieveHybridKnowledge } from "@/lib/hybrid-retrieval";
import { generateWithLocalModel } from "@/lib/local-llm";
export const runtime = "nodejs";
export const maxDuration = 60;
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
  const retrieval = await retrieveHybridKnowledge(documents, query, Number.isInteger(body.topK) ? body.topK : 6);
  const evidence = retrieval.evidence;
  if (!evidence.length) return NextResponse.json({ mode: "native-bm25-evidence-retrieval", query, documentsSearched: documents.length, evidence: [], answerGenerated: false, answer: "No matching passages were found. Try rephrasing the question or adding relevant documents.", limitations: ["Current retrieval is BM25-style lexical search; it may miss semantically related passages that use different words."] });
  try {
    const prompt = ["Question: " + query, "", "Evidence passages (cite using [document name, chunk number]):", evidence.map((item, index) => "[" + (index + 1) + "] Document: " + item.documentName + ", chunk: " + item.chunk + "\n" + item.text).join("\n\n"), "", "Answer only from these passages. Cite every factual claim. If evidence is insufficient or contradictory, say so. Include a short evidence summary and limitations."].join("\n");
    const generated = await generateWithLocalModel(prompt, "You are ShodhSetu document-grounded research assistant. Use only supplied passages. Never invent facts, quotations, page numbers or sources. Cite each factual statement with exact document name and chunk number. Answer in clear Hindi/Hinglish unless asked otherwise.", { numPredict: 1600 });
    if (generated) return NextResponse.json({ mode: retrieval.mode === "hybrid-semantic-bm25" ? "local-llm-hybrid-rag" : "local-llm-grounded-rag", query, documentsSearched: documents.length, evidence, answer: generated.text, answerGenerated: true, model: generated.model, retrievalMode: retrieval.mode, embeddingModel: retrieval.embeddingModel, limitations: ["Retrieval is BM25-style lexical matching, not vector embeddings or semantic similarity.", "Verify important claims in the original documents."] });
  } catch (error) { console.warn("Local RAG synthesis unavailable; returning evidence passages:", error); }
  return NextResponse.json({ mode: retrieval.mode === "hybrid-semantic-bm25" ? "hybrid-evidence-retrieval" : "native-bm25-evidence-retrieval", query, documentsSearched: documents.length, evidence, answerGenerated: false, retrievalMode: retrieval.mode, embeddingModel: retrieval.embeddingModel, answer: null, limitations: ["Retrieval uses BM25-style lexical matching, not vector embeddings or semantic similarity.", "No local LLM is available; evidence passages are returned without generated synthesis."] });
}
