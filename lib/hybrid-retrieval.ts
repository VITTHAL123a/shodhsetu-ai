import { embedTexts } from "@/lib/local-llm";
import { chunkKnowledgeDocuments, retrieveKnowledge, type KnowledgeDocument, type EvidenceChunk } from "@/lib/knowledge-retrieval";

function cosineSimilarity(a: number[], b: number[]) {
  if (a.length !== b.length || !a.length) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; normA += a[i] * a[i]; normB += b[i] * b[i]; }
  return normA && normB ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;
}

export type HybridRetrievalResult = { evidence: EvidenceChunk[]; mode: "hybrid-semantic-bm25" | "bm25-fallback"; embeddingModel: string | null };

export async function retrieveHybridKnowledge(documents: KnowledgeDocument[], query: string, topK = 6): Promise<HybridRetrievalResult> {
  const lexical = retrieveKnowledge(documents, query, 12);
  const allChunks = chunkKnowledgeDocuments(documents).slice(0, 96);
  if (!allChunks.length) return { evidence: [], mode: "bm25-fallback", embeddingModel: null };
  const embedded = await embedTexts([query, ...allChunks.map((item) => item.text)]);
  if (!embedded) return { evidence: lexical.slice(0, topK), mode: "bm25-fallback", embeddingModel: null };
  const [queryVector, ...passageVectors] = embedded.embeddings;
  const lexicalScores = new Map(lexical.map((item) => [item.id, item.score]));
  const maxLexical = Math.max(...lexical.map((item) => item.score), 0.000001);
  const ranked = allChunks.map((item, index) => {
    const semantic = Math.max(0, cosineSimilarity(queryVector, passageVectors[index]));
    const lexicalScore = (lexicalScores.get(item.id) ?? 0) / maxLexical;
    return { ...item, score: 0.65 * semantic + 0.35 * lexicalScore, semanticScore: semantic, lexicalScore };
  }).sort((a, b) => b.score - a.score || a.documentName.localeCompare(b.documentName));
  return { evidence: ranked.slice(0, Math.max(1, Math.min(12, topK))), mode: "hybrid-semantic-bm25", embeddingModel: embedded.model };
}
