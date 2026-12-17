"use client";

import { FormEvent, useState } from "react";
import { ArrowUpRight, BookOpen, BrainCircuit, FileSearch, FlaskConical, Search, Sparkles } from "lucide-react";

type Work = {
  id: string;
  doi: string | null;
  title: string;
  publication_year: number | null;
  cited_by_count: number;
  type: string | null;
  authorships?: Array<{ author?: { display_name?: string } }>;
  primary_location?: { landing_page_url?: string | null; source?: { display_name?: string | null } | null } | null;
};

export default function Home() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Work[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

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

  return (
    <main className="min-h-screen">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><FlaskConical size={19} /></span> ShodhSetu <span className="brand-ai">AI</span></a>
        <nav><a href="#discover">Discover</a><a href="#workflow">Research tools</a><a href="#about">About</a></nav>
        <span className="status-pill"><span /> Research workspace</span>
      </header>

      <section className="hero" id="discover">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14} /> INDEPENDENT RESEARCH WORKSPACE</div>
          <h1>Turn research questions into <em>clear evidence.</em></h1>
          <p className="hero-sub">Discover scholarly work, follow the evidence, and build your next research direction — with sources kept in view.</p>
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
        {loading && <div className="notice">Searching OpenAlex for relevant scholarly works…</div>}
        {!loading && searched && !error && <div className="results-heading"><div><div className="eyebrow">LITERATURE DISCOVERY</div><h2>Search results</h2><p>{results.length} works found for “{query}” · Source: OpenAlex</p></div><span className="source-chip">OpenAlex</span></div>}
        {!loading && searched && !error && results.length === 0 && <div className="empty-state">No results found. Try a broader or different search phrase.</div>}
        {!loading && results.length > 0 && <div className="result-list">{results.map((work) => {
          const authors = (work.authorships || []).slice(0, 3).map((a) => a.author?.display_name).filter(Boolean).join(", ");
          const href = work.doi ? (work.doi.startsWith("http") ? work.doi : `https://doi.org/${work.doi}`) : (work.primary_location?.landing_page_url || work.id);
          return <article className="result-card" key={work.id}>
            <div className="result-icon"><BookOpen size={18}/></div>
            <div className="result-main"><a href={href} target="_blank" rel="noreferrer" className="result-title">{work.title || "Untitled work"} <ArrowUpRight size={14}/></a><p>{authors || "Author details unavailable"}{work.publication_year ? ` · ${work.publication_year}` : ""}</p><div className="result-meta"><span>{work.type || "Scholarly work"}</span><span>{work.cited_by_count.toLocaleString()} citations</span><span>{work.primary_location?.source?.display_name || "Source record"}</span></div></div>
          </article>;
        })}</div>}
        {!searched && <div className="below-search"><span>POWERED BY OPEN SCHOLARLY DATA</span><p>Search across a broad index of research publications. Results link back to their original records.</p></div>}
      </section>

      <section className="workflow" id="workflow">
        <div className="section-intro"><div className="eyebrow">BUILT FOR THE RESEARCH JOURNEY</div><h2>From discovery to understanding.</h2><p>The workspace is being built in clear, verifiable stages. These are the next research capabilities on the roadmap.</p></div>
        <div className="tool-grid">
          <div className="tool-card"><div className="tool-icon"><BookOpen size={20}/></div><h3>Literature discovery</h3><p>Find relevant papers and follow links to source records.</p><span className="live-label">Available now</span></div>
          <div className="tool-card"><div className="tool-icon"><FileSearch size={20}/></div><h3>Evidence matrix</h3><p>Organize methods, findings, limitations, and source locations.</p><span className="planned-label">Planned</span></div>
          <div className="tool-card"><div className="tool-icon"><BrainCircuit size={20}/></div><h3>Research gap explorer</h3><p>Compare evidence and develop researchable questions.</p><span className="planned-label">Planned</span></div>
        </div>
      </section>
      <footer id="about"><a className="brand" href="#"><span className="brand-mark"><FlaskConical size={17}/></span> ShodhSetu <span className="brand-ai">AI</span></a><p>Independent project · Built around transparent sources and evidence provenance.</p><span>Literature data: OpenAlex</span></footer>
    </main>
  );
}
