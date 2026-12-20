"use client";
import { ChangeEvent, FormEvent, useState } from "react";
import { BookOpen, FilePlus2, Search, Trash2 } from "lucide-react";
type Doc = { id: string; name: string; kind: string; characters: number; text: string };
type Evidence = { id: string; documentName: string; chunk: number; text: string; score: number; matchedTerms: string[] };
export default function KnowledgeWorkspace() {
  const [documents, setDocuments] = useState<Doc[]>([]), [query, setQuery] = useState("");
  const [evidence, setEvidence] = useState<Evidence[]>([]), [error, setError] = useState(""), [status, setStatus] = useState("");
  const [answer, setAnswer] = useState(""), [answerMode, setAnswerMode] = useState("");
  const [loading, setLoading] = useState(false);
  async function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files; if (!files?.length) return;
    const remaining = 10 - documents.length;
    if (files.length > remaining) { setError("You can add only " + remaining + " more file(s). Remove a document before adding more."); event.target.value = ""; return; }
    setLoading(true); setError(""); setStatus("Extracting document text…");
    try {
      const form = new FormData(); Array.from(files).forEach(file => form.append("files", file));
      const response = await fetch("/api/knowledge/ingest", { method: "POST", body: form }), data = await response.json();
      if (!response.ok) throw new Error(data.error || "Document extraction failed.");
      const incoming = (data.documents ?? []) as Doc[];
      setDocuments(current => [...current, ...incoming]); setEvidence([]); setAnswer("");
      setStatus(incoming.length + " document(s) ready in this browser session.");
    } catch (err) { setError(err instanceof Error ? err.message : "Document extraction failed."); setStatus(""); }
    finally { setLoading(false); event.target.value = ""; }
  }
  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!query.trim() || !documents.length) return;
    setLoading(true); setError(""); setEvidence([]); setAnswer(""); setAnswerMode("");
    try {
      const response = await fetch("/api/knowledge/query", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: query.trim(), documents, topK: 8 }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Knowledge search failed.");
      setEvidence(data.evidence ?? []); setAnswer(data.answer ?? ""); setAnswerMode(data.mode ?? ""); setStatus("Searched " + data.documentsSearched + " document(s). " + (data.evidence?.length ?? 0) + " evidence passage(s) found.");
    } catch (err) { setError(err instanceof Error ? err.message : "Knowledge search failed."); }
    finally { setLoading(false); }
  }
  return <section className="knowledge-section" id="knowledge">
    <div className="section-intro"><div className="eyebrow"><BookOpen size={13}/> PRIVATE KNOWLEDGE WORKSPACE</div><h2>Ask questions across your documents.</h2><p>Add research papers and notes. ShodhSetu uses local semantic embeddings when installed, combines them with BM25, and keeps source/chunk evidence visible. Without an embedding model it falls back to BM25.</p></div>
    <div className="knowledge-panel">
      <label className="knowledge-upload"><FilePlus2 size={19}/><span>{loading ? "Working…" : "Add PDF, DOCX, XLSX, TXT, MD or CSV · 4 MB total"}</span><input type="file" multiple accept=".pdf,.docx,.xlsx,.xls,.txt,.md,.csv" onChange={addFiles} disabled={loading || documents.length >= 10}/></label>
      {documents.length > 0 && <div className="knowledge-docs">{documents.map(doc => <div className="knowledge-doc" key={doc.id}><span><b>{doc.name}</b><small>{doc.kind} · {doc.characters.toLocaleString()} characters</small></span><button type="button" aria-label={"Remove " + doc.name} onClick={() => { setDocuments(current => current.filter(item => item.id !== doc.id)); setEvidence([]); }}><Trash2 size={15}/></button></div>)}</div>}
      <form onSubmit={search} className="knowledge-query"><label htmlFor="knowledge-question">Question for your knowledge base</label><textarea id="knowledge-question" rows={3} maxLength={2000} value={query} onChange={event => setQuery(event.target.value)} placeholder="Example: What methods did these papers use, and what limitations did they report?"/><button type="submit" disabled={loading || !documents.length || query.trim().length < 2}><Search size={16}/>{loading ? "Searching…" : "Find evidence"}</button></form>
      {status && <p className="knowledge-status">{status}</p>}{error && <div className="notice error">{error}</div>}
      {answer && <article className="analysis-result"><div className="eyebrow">{answerMode === "local-llm-hybrid-rag" ? "LOCAL LLM · SEMANTIC + BM25 RAG" : answerMode === "local-llm-grounded-rag" ? "LOCAL LLM · BM25 GROUNDED RAG" : "KEYLESS EVIDENCE RESULT"}</div><h3>Answer</h3><div className="analysis-content" style={{ whiteSpace: "pre-wrap" }}>{answer}</div></article>}{evidence.length > 0 && <div className="knowledge-evidence"><h3>Retrieved evidence</h3>{evidence.map(item => <article className="knowledge-hit" key={item.id}><div><b>{item.documentName}</b><span>Chunk {item.chunk} · Matched: {item.matchedTerms.join(", ")}</span></div><p>{item.text}</p></article>)}</div>}
      {documents.length > 0 && evidence.length === 0 && !loading && <p className="knowledge-status">No evidence shown yet. Ask a question to search the uploaded documents.</p>}
    </div>
    <p className="knowledge-privacy">Privacy note: in this hosted version, files are uploaded to the ShodhSetu server for text extraction. Extracted text is held in browser memory for this session and is sent back to the server for each search; this endpoint does not persist it. This is not fully local/offline processing. Do not upload confidential files.</p>
  </section>;
}
