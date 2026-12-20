"use client";

import { FormEvent, useState } from "react";
import { ArrowUpRight, BookOpen, BrainCircuit, FileSearch, FlaskConical, Search, Sparkles, Upload, FileText, FileSpreadsheet, Image as ImageIcon } from "lucide-react";
import ResearchAssistant from "@/components/research-assistant";
import KnowledgeWorkspace from "@/components/knowledge-workspace";

type Work = {
  id: string;
  doi: string | null;
  title: string;
  publication_year: number | null;
  cited_by_count: number;
  type: string | null;
  authorships?: Array<{ author?: { display_name?: string } }>;
  primary_location?: { landing_page_url?: string | null; source?: { display_name?: string | null } | null } | null;
  abstract?: string | null;
  source?: string;
  matched_sources?: string[];
  relevance_score?: number;
  score_reasons?: string[];
};

export default function Home() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Work[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileQuestion, setFileQuestion] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [analysisNotes, setAnalysisNotes] = useState<string[]>([]);
  const [analysisMode, setAnalysisMode] = useState("");
  const [analysisError, setAnalysisError] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [fileType, setFileType] = useState("");

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    setSearched(true);
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Search failed.");
      setResults(data.results || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleAnalyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    setAnalyzing(true);
    setAnalysisError("");
    setAnalysis("");
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("question", fileQuestion);
      const response = await fetch("/api/analyze", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "File analysis failed.");
      setAnalysis(data.analysis || "");
      setAnalysisNotes(data.notes || []);
      setAnalysisMode(data.mode || (data.model ? "connected-model" : "native-file-inspection"));
      setFileType(data.fileType || "");
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : "Could not analyze this file.");
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <main className="min-h-screen app-shell">
      <aside className="sidebar">
        <a className="sidebar-brand" href="#"><span className="brand-mark"><FlaskConical size={18} /></span><span>ShodhSetu <i>AI</i></span></a>
        <a className="new-chat" href="#discover"><Sparkles size={16}/> New research</a>
        <div className="side-label">WORKSPACE</div>
        <a className="side-link active" href="#discover"><Search size={16}/> Discover papers</a>
        <a className="side-link" href="#research-assistant"><BrainCircuit size={16}/> Ask research</a>
        <a className="side-link" href="#knowledge"><BookOpen size={16}/> My library</a>
        <a className="side-link" href="#analyze"><FileSearch size={16}/> File analysis</a>
        <div className="side-label side-label-bottom">EXPLORE</div>
        <a className="side-link" href="#workflow"><FlaskConical size={16}/> Research tools</a>
        <div className="sidebar-foot"><span className="online-dot"></span> Evidence-first workspace</div>
      </aside>
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><FlaskConical size={19} /></span> ShodhSetu <span className="brand-ai">AI</span></a>
        <nav><a href="#discover">Discover</a><a href="#analyze">File analysis</a><a href="#workflow">Research tools</a></nav>
        <span className="status-pill"><span /> Research workspace</span>
      </header>

      <section className="hero" id="discover">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14} /> INDEPENDENT RESEARCH WORKSPACE</div>
          <h1>Turn research questions into <em>clear evidence.</em></h1>
          <p className="hero-sub">Discover scholarly work, analyze your own documents and data, and build your next research direction — with evidence kept in view.</p>
          <form className="search-box" onSubmit={handleSearch}>
            <Search size={20} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a topic, question, or keyword..." aria-label="Research topic" />
            <button type="submit" disabled={loading || !query.trim()}>{loading ? "Searching…" : "Search papers"} <ArrowUpRight size={16} /></button>
          </form>
          <div className="search-hint">Try: <button onClick={() => setQuery("artificial intelligence in agriculture")}>AI in agriculture</button><span>·</span><button onClick={() => setQuery("renewable energy storage")}>renewable energy storage</button><span>·</span><button onClick={() => setQuery("machine learning medical diagnosis")}>medical diagnosis</button></div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="core"><BrainCircuit size={54} strokeWidth={1.25} /><span>Evidence<br/>first</span></div>
          <div className="float-card card-a"><BookOpen size={17}/><span><b>Literature</b><small>Discover sources</small></span></div>
          <div className="float-card card-b"><FileSearch size={17}/><span><b>Research gaps</b><small>Explore questions</small></span></div>
          <div className="float-dot dot-a" /><div className="float-dot dot-b" />
        </div>
      </section>

      <section className="results-section">
        {error && <div className="notice error">{error}</div>}
        {loading && <div className="notice">Searching OpenAlex, Crossref and Europe PMC…</div>}
        {!loading && searched && !error && <div className="results-heading"><div><div className="eyebrow">LITERATURE DISCOVERY</div><h2>Search results</h2><p>{results.length} unique works found for “{query}” · Sources: {Array.from(new Set(results.flatMap((work) => work.matched_sources || []))).join(", ")}</p></div><span className="source-chip">ShodhSetu · Multi-source</span></div>}
        {!loading && searched && !error && results.length === 0 && <div className="empty-state">No results found. Try a broader or different search phrase.</div>}
        {!loading && results.length > 0 && <div className="result-list">{results.map((work) => {
          const authors = (work.authorships || []).slice(0, 3).map((a) => a.author?.display_name).filter(Boolean).join(", ");
          const href = work.doi ? (work.doi.startsWith("http") ? work.doi : `https://doi.org/${work.doi}`) : (work.primary_location?.landing_page_url || work.id);
          return <article className="result-card" key={work.id}>
            <div className="result-icon"><BookOpen size={18}/></div>
            <div className="result-main"><a href={href} target="_blank" rel="noreferrer" className="result-title">{work.title || "Untitled work"} <ArrowUpRight size={14}/></a><p>{authors || "Author details unavailable"}{work.publication_year ? ` · ${work.publication_year}` : ""}</p><div className="result-meta"><span>{work.type || "Scholarly work"}</span><span>{work.cited_by_count.toLocaleString()} citations</span><span>{work.primary_location?.source?.display_name || "Source record"}</span><span>Relevance {work.relevance_score ?? "—"}/100</span></div>{work.abstract && <p className="result-abstract">{work.abstract.slice(0, 320)}{work.abstract.length > 320 ? "…" : ""}</p>}</div>
          </article>;
        })}</div>}
        {!searched && <div className="below-search"><span>POWERED BY OPEN SCHOLARLY DATA</span><p>Search across OpenAlex, Crossref and Europe PMC. ShodhSetu merges duplicate records and ranks results with an explainable relevance heuristic.</p></div>}
      </section>


      <ResearchAssistant />
      <KnowledgeWorkspace />

      <section className="analyze-section" id="analyze">
        <div className="section-intro"><div className="eyebrow"><Sparkles size={13}/> DOCUMENT INTELLIGENCE</div><h2>Bring your own research.</h2><p>Upload a document, spreadsheet or image. ShodhSetu extracts its content and creates an evidence-grounded analysis.</p></div>
        <form className="upload-panel" onSubmit={handleAnalyze}>
          <label className="upload-drop" htmlFor="research-file">
            <span className="upload-icon"><Upload size={23}/></span>
            <strong>{file ? file.name : "Choose a file to analyze"}</strong>
            <span>{file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB · Ready for analysis` : "PDF · Excel XLSX/XLS · Word DOCX · PNG · JPG · WEBP"}</span>
            <input id="research-file" type="file" accept=".pdf,.xlsx,.xls,.docx,.png,.jpg,.jpeg,.webp" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setAnalysis(""); setAnalysisError(""); }}/>
          </label>
          <div className="file-types"><span><FileText size={15}/> PDF / DOCX</span><span><FileSpreadsheet size={15}/> Excel</span><span><ImageIcon size={15}/> Images</span></div>
          <label className="question-label" htmlFor="file-question">What should ShodhSetu investigate? <small>Optional</small></label>
          <textarea id="file-question" value={fileQuestion} onChange={(e) => setFileQuestion(e.target.value)} placeholder="Example: Summarize the findings, compare the data, identify trends, and point out limitations..." rows={3}/>
          <div className="upload-actions"><span>Maximum file size: 4 MB</span><button type="submit" disabled={analyzing || !file}>{analyzing ? "Analyzing file…" : <><Sparkles size={16}/> Analyze file</>}</button></div>
          {analysisError && <div className="notice error">{analysisError}</div>}
        </form>
        {analysis && <article className="analysis-result">
          <div className="analysis-result-head"><div><div className="eyebrow">{analysisMode === "native-file-inspection" ? "NATIVE FILE INSPECTION" : "AI FILE ANALYSIS"} · {fileType.toUpperCase()}</div><h3>{file?.name || "Research analysis"}</h3></div><button type="button" onClick={() => navigator.clipboard?.writeText(analysis)}>Copy report</button></div>
          {analysisNotes.length > 0 && <div className="analysis-notes">{analysisNotes.map((note,index)=><p key={index}>Note: {note}</p>)}</div>}
          <div className="analysis-content">{analysis}</div>
        </article>}
        <p className="privacy-note">Files are processed on the ShodhSetu server. When an AI provider is configured, extracted content is sent to that provider; without a provider key, supported documents use local deterministic text inspection. Do not upload confidential files unless you are comfortable with the configured processing.</p>
      </section>

      <section className="workflow" id="workflow">
        <div className="section-intro"><div className="eyebrow">THE SHODHSETU RESEARCH SUITE</div><h2>Five research capabilities. One workspace.</h2><p>Inspired by proven research workflows, built independently with traceable sources. Vendor APIs will only be used where access and licensing permit.</p></div>
        <div className="tool-grid research-grid">
          <div className="tool-card"><div className="tool-icon"><BookOpen size={20}/></div><h3>Smart citation checker</h3><p>Check whether later studies support, contrast with, or merely mention a paper's findings; flag retractions and reference concerns.</p><span className="planned-label">Scite-inspired · Planned</span></div>
          <div className="tool-card"><div className="tool-icon"><BrainCircuit size={20}/></div><h3>Evidence answers</h3><p>Answer a research question from multiple studies, compare findings, and attach source-level citations to claims.</p><span className="planned-label">Consensus-inspired · Planned</span></div>
          <div className="tool-card"><div className="tool-icon"><FileSearch size={20}/></div><h3>Literature review agent</h3><p>Screen papers, extract methods and outcomes, build study tables, and prepare a structured review with limitations.</p><span className="planned-label">Elicit-inspired · Planned</span></div>
          <div className="tool-card"><div className="tool-icon"><Search size={20}/></div><h3>Research connection map</h3><p>Explore related papers, shared references, citation paths, authors, and emerging clusters around seed papers.</p><span className="planned-label">ResearchRabbit-inspired · Planned</span></div>
          <div className="tool-card"><div className="tool-icon"><FileText size={20}/></div><h3>Paper reader & evidence tables</h3><p>Explain difficult papers, compare sections, extract cited data, and create reusable evidence tables and reports.</p><span className="planned-label">SciSpace-inspired · Planned</span></div>
        </div>
      </section>
      <nav className="mobile-dock" aria-label="Primary navigation"><a href="#discover"><Search size={17}/><span>Discover</span></a><a href="#research-assistant"><BrainCircuit size={17}/><span>Ask AI</span></a><a href="#knowledge"><BookOpen size={17}/><span>Library</span></a><a href="#analyze"><FileSearch size={17}/><span>Files</span></a></nav>\n      <footer id="about"><a className="brand" href="#"><span className="brand-mark"><FlaskConical size={17}/></span> ShodhSetu <span className="brand-ai">AI</span></a><p>Independent project · Built around transparent sources and evidence provenance.</p><span>Literature data: OpenAlex</span></footer>
    </main>
  );
}
