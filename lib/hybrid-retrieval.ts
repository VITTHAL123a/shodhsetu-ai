import { embedTexts } from "@/lib/local-llm";
import { retrieveKnowledge, type KnowledgeDocument, type EvidenceChunk } from "@/lib/knowledge-retrieval";

function cosineSimilarity(a: number[], b: number[]) {
  if (a.length !== b.length || !a.length) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; normA += a[i] * a[i]; normB += b[i] * b[i]; }
  return normA && normB ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;
}

export type HybridRetrievalResult = { evidence: EvidenceChunk[]; mode: "hybrid-semantic-bm25" | "bm25-fallback"; embeddingModel: string | null };

export async function retrieveHybridKnowledge(documents: KnowledgeDocument[], query: string, topK = 6): Promise<HybridRetrievalResult> {
  const lexical = retrieveKnowledge(documents, query, Math.max(topK * 3, 12));
  const passages = lexical.length ? lexical : retrieveKnowledge(documents, query, topK);
  if (!passages.length) return { evidence: [], mode: "bm25-fallback", embeddingModel: null };
  const embedded = await embedTexts([query, ...passages.map((item) => item.text)]);
  if (!embedded) return { evidence: lexical.slice(0, topK), mode: "bm25-fallback", embeddingModel: null };
  const [queryVector, ...passageVectors] = embedded.embeddings;
  const maxLexical = Math.max(...passages.map((item) => item.score), 0.000001);
  const ranked = passages.map((item, index) => {
    const semantic = Math.max(0, cosineSimilarity(queryVector, passageVectors[index]));
    const lexicalScore = item.score / maxLexical;
    return { ...item, score: 0.55 * semantic + 0.45 * lexicalScore, semanticScore: semantic, lexicalScore };
  }).sort((a, b) => b.score - a.score || a.documentName.localeCompare(b.documentName));
  return { evidence: ranked.slice(0, Math.max(1, Math.min(12, topK))), mode: "hybrid-semantic-bm25", embeddingModel: embedded.model };
}
