/**
 * ShodhSetu deterministic knowledge retrieval.
 * BM25-style lexical ranking is a keyless baseline, not semantic retrieval.
 */
export type KnowledgeDocument = { id: string; name: string; text: string };
export type EvidenceChunk = { id: string; documentId: string; documentName: string; chunk: number; text: string; score: number; matchedTerms: string[] };
const STOP = new Set("a an and are as at be been but by can could did do does for from had has have how i in into is it its may might of on or our should that the their them there these they this those to was we were what when where which who why will with would you your".split(" "));
const tokenize = (value: string) => (value.toLocaleLowerCase().normalize("NFKC").match(/[\p{L}\p{N}]{2,}/gu) ?? []).filter(t => !STOP.has(t));
const uniqueId = (value: string) => value.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().slice(0, 180);
export function splitKnowledgeText(text: string, maxChars = 1400, overlap = 180): string[] {
  const paragraphs = text.replace(/\r\n?/g, "\n").split(/\n\s*\n/u).map(p => p.replace(/\s+/g, " ").trim()).filter(Boolean);
  const chunks: string[] = []; let current = "";
  const push = () => { if (current.trim()) chunks.push(current.trim()); };
  for (const paragraph of paragraphs) {
    if (paragraph.length > maxChars) {
      push(); current = "";
      for (let start = 0; start < paragraph.length; start += maxChars - overlap) { const part = paragraph.slice(start, start + maxChars).trim(); if (part) chunks.push(part); }
    } else if (!current) current = paragraph;
    else if ((current + "\n\n" + paragraph).length <= maxChars) current += "\n\n" + paragraph;
    else { push(); current = paragraph; }
  }
  push(); return chunks;
}
export function chunkKnowledgeDocuments(documents: KnowledgeDocument[]): EvidenceChunk[] {
  return documents.flatMap((doc) => splitKnowledgeText(doc.text).map((text, index) => ({
    id: doc.id + ":" + (index + 1), documentId: doc.id, documentName: doc.name,
    chunk: index + 1, text, score: 0, matchedTerms: []
  })));
}

export function retrieveKnowledge(documents: KnowledgeDocument[], query: string, topK = 6): EvidenceChunk[] {
  const queryTerms = [...new Set(tokenize(query))]; if (!queryTerms.length) return [];
  const rows = documents.flatMap(doc => splitKnowledgeText(doc.text).map((text, index) => ({ id: doc.id + ":" + (index + 1), documentId: doc.id, documentName: doc.name, chunk: index + 1, text, tokens: tokenize(text) })));
  if (!rows.length) return [];
  const avgLength = rows.reduce((sum, row) => sum + row.tokens.length, 0) / rows.length || 1;
  const df = new Map<string, number>();
  for (const term of queryTerms) df.set(term, rows.reduce((n, row) => n + (row.tokens.includes(term) ? 1 : 0), 0));
  const scored = rows.map(row => {
    const counts = new Map<string, number>(); for (const term of row.tokens) counts.set(term, (counts.get(term) ?? 0) + 1);
    const matchedTerms = queryTerms.filter(term => counts.has(term));
    const score = matchedTerms.reduce((sum, term) => {
      const frequency = counts.get(term) ?? 0, documentFrequency = df.get(term) ?? 0;
      const idf = Math.log(1 + (rows.length - documentFrequency + 0.5) / (documentFrequency + 0.5));
      const k1 = 1.2, b = 0.75;
      return sum + idf * ((frequency * (k1 + 1)) / (frequency + k1 * (1 - b + b * row.tokens.length / avgLength)));
    }, 0);
    return { ...row, score, matchedTerms };
  }).filter(row => row.score > 0).sort((a, b) => b.score - a.score || a.documentName.localeCompare(b.documentName));
  const seen = new Set<string>();
  return scored.filter(row => { const key = row.documentId + ":" + uniqueId(row.text); if (seen.has(key)) return false; seen.add(key); return true; })
    .slice(0, Math.max(1, Math.min(12, topK))).map(({ tokens, ...row }) => row);
}
