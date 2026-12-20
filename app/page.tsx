"use client";

import { FormEvent, useState } from "react";
import { ArrowUpRight, BookOpen, BrainCircuit, Compass, FileSearch, FileSpreadsheet, FileText, FlaskConical, Image as ImageIcon, Search, Sparkles, Upload, Workflow, type LucideIcon } from "lucide-react";
import ResearchAssistant from "@/components/research-assistant";
import KnowledgeWorkspace from "@/components/knowledge-workspace";

type Work = {
  id: string; doi: string | null; title: string; publication_year: number | null; cited_by_count: number;
  type: string | null; authorships?: Array<{ author?: { display_name?: string } }>;
  primary_location?: { landing_page_url?: string | null; source?: { display_name?: string | null } | null } | null;
  abstract?: string | null; matched_sources?: string[]; relevance_score?: number;
};

type View = "assistant" | "discover" | "library" | "files" | "tools";

function DiscoverView() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Work[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!query.trim()) return;
    setLoading(true); setError(""); setSearched(true);
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Search failed.");
      setResults(data.results || []);
    } catch (err) { setError(err instanceof Error ? err.message : "Search failed."); setResults([]); }
    finally { setLoading(false); }
  }
  return <section className="workspace-view discover-view">
    <div className="workspace-heading"><span>OPEN SCHOLARLY DISCOVERY</span><h1>Find the research <em>that matters.</em></h1><p>Search across OpenAlex, Crossref and Europe PMC. Duplicate records are merged and relevance is explained.</p></div>
    <form className="search-box" onSubmit={search}><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search a topic, question, or keyword…" aria-label="Research topic"/><button disabled={loading || !query.trim()}>{loading ? "Searching…" : "Search papers"} <ArrowUpRight size={16}/></button></form>
    <div className="search-hint">Try <button type="button" onClick={()=>setQuery("AI in agriculture")}>AI in agriculture</button><span>·</span><button type="button" onClick={()=>setQuery("renewable energy storage")}>renewable energy storage</button><span>·</span><button type="button" onClick={()=>setQuery("machine learning medical diagnosis")}>medical diagnosis</button></div>
    {error && <div className="notice error">{error}</div>}
    {loading && <div className="notice">Searching OpenAlex, Crossref and Europe PMC…</div>}
    {!loading && searched && !error && <div className="discover-results"><div className="eyebrow">LITERATURE DISCOVERY · {results.length} UNIQUE WORKS</div>{results.length === 0 ? <div className="notice">No results found. Try a broader search phrase.</div> : results.map(work=>{
      const authors=(work.authorships||[]).slice(0,3).map(a=>a.author?.display_name).filter(Boolean).join(", ");
      const href=work.doi?(work.doi.startsWith("http")?work.doi:`https://doi.org/${work.doi}`):(work.primary_location?.landing_page_url||work.id);
      return <article className="result-card" key={work.id}><div className="result-icon"><BookOpen size={18}/></div><div className="result-main"><a className="result-title" href={href} target="_blank" rel="noreferrer">{work.title||"Untitled work"} <ArrowUpRight size={14}/></a><p>{authors||"Author details unavailable"}{work.publication_year?` · ${work.publication_year}`:""}</p><div className="result-meta"><span>{work.type||"Scholarly work"}</span><span>{work.cited_by_count.toLocaleString()} citations</span><span>{work.primary_location?.source?.display_name||"Source record"}</span><span>Relevance {work.relevance_score??"—"}/100</span></div>{work.abstract&&<p className="result-abstract">{work.abstract.slice(0,380)}{work.abstract.length>380?"…":""}</p>}</div></article>;
    })}</div>}
    {!searched && <div className="workspace-hint-grid"><div><Compass/><b>Discover sources</b><span>Find relevant scholarly work.</span></div><div><Sparkles/><b>Explore questions</b><span>Surface new directions and gaps.</span></div><div><Workflow/><b>Trace evidence</b><span>Keep sources and relevance visible.</span></div></div>}
  </section>;
}

function FileAnalysisView() {
  const [file,setFile]=useState<File|null>(null),[question,setQuestion]=useState(""),[analysis,setAnalysis]=useState(""),[notes,setNotes]=useState<string[]>([]),[mode,setMode]=useState(""),[error,setError]=useState(""),[loading,setLoading]=useState(false);
  async function analyze(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!file)return;setLoading(true);setError("");setAnalysis("");
    try{const body=new FormData();body.append("file",file);body.append("question",question);const response=await fetch("/api/analyze",{method:"POST",body});const data=await response.json();if(!response.ok)throw new Error(data.error||"File analysis failed.");setAnalysis(data.analysis||"");setNotes(data.notes||[]);setMode(data.mode||"native-file-inspection");}
    catch(err){setError(err instanceof Error?err.message:"Could not analyze this file.");}finally{setLoading(false);}
  }
  return <section className="workspace-view files-view">
    <div className="workspace-heading"><span>DOCUMENT INTELLIGENCE</span><h1>Your research, <em>understood.</em></h1><p>Bring a paper, spreadsheet or image. Get an evidence-aware analysis with limitations made clear.</p></div>
    <form className="upload-panel" onSubmit={analyze}>
      <label className="upload-drop" htmlFor="research-file"><span className="upload-icon"><Upload size={23}/></span><strong>{file?file.name:"Choose a file to analyze"}</strong><span>{file?`${(file.size/(1024*1024)).toFixed(2)} MB · Ready for analysis`:"PDF · Excel XLSX/XLS · Word DOCX · PNG · JPG · WEBP"}</span><input id="research-file" type="file" accept=".pdf,.xlsx,.xls,.docx,.png,.jpg,.jpeg,.webp" onChange={e=>{setFile(e.target.files?.[0]??null);setAnalysis("");setError("");}}/></label>
      <div className="file-types"><span><FileText size={15}/> PDF / DOCX</span><span><FileSpreadsheet size={15}/> Excel</span><span><ImageIcon size={15}/> Images</span></div>
      <label className="question-label" htmlFor="file-question">What should ShodhSetu investigate? <small>Optional</small></label><textarea id="file-question" rows={3} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Summarize findings, compare methods, identify trends and limitations…"/>
      <div className="upload-actions"><span>Maximum file size: 15 MB</span><button type="submit" disabled={loading||!file}>{loading?"Analyzing…":<><Sparkles size={16}/> Analyze file</>}</button></div>
      {error&&<div className="notice error">{error}</div>}
    </form>
    {analysis&&<article className="analysis-result"><div className="eyebrow">{mode==="native-file-inspection"?"NATIVE FILE INSPECTION":"AI FILE ANALYSIS"}</div><h3>{file?.name}</h3>{notes.map((note,i)=><p className="analysis-notes" key={i}>{note}</p>)}<div className="analysis-content">{analysis}</div></article>}
    <p className="privacy-note">Files are processed on the ShodhSetu server. When an AI provider is configured, extracted content is sent to that provider. Do not upload confidential files unless you are comfortable with the configured processing.</p>
  </section>;
}

function ToolsView() {
  const tools=[["Smart citation checker","Check whether later studies support, contrast with, or merely mention a paper’s findings; flag retractions and reference concerns.","Scite-inspired · Planned"],["Evidence answers","Compare findings across multiple studies and attach source-level citations to claims.","Consensus-inspired · Planned"],["Literature review agent","Screen papers, extract methods and outcomes, and build structured study tables.","Elicit-inspired · Planned"],["Research connection map","Explore related papers, shared references, citation paths and emerging clusters.","ResearchRabbit-inspired · Planned"],["Paper reader & evidence tables","Explain difficult papers, compare sections and create reusable evidence tables.","SciSpace-inspired · Planned"]];
  return <section className="workspace-view tools-view"><div className="workspace-heading"><span>THE SHODHSETU RESEARCH SUITE</span><h1>One workspace. <em>More ways to think.</em></h1><p>Research workflows built independently around transparent sources and evidence provenance.</p></div><div className="suite-grid">{tools.map(([name,description,tag],i)=><article className="suite-card" key={name}><div className="suite-icon">{i===0?<BookOpen/>:i===1?<BrainCircuit/>:i===2?<FileSearch/>:i===3?<Compass/>:<FileText/>}</div><h3>{name}</h3><p>{description}</p><span>{tag}</span></article>)}</div></section>;
}

export default function Home() {
  const [view,setView]=useState<View>("assistant");
  const nav: { key: View; label: string; Icon: LucideIcon }[]=[
    {key:"assistant",label:"Assistant",Icon:BrainCircuit},{key:"discover",label:"Discover",Icon:Compass},{key:"library",label:"Library",Icon:BookOpen},{key:"files",label:"File analysis",Icon:FileSearch},{key:"tools",label:"Research tools",Icon:FlaskConical}
  ];
  return <main className="assistant-home">
    <header className="assistant-topbar">
      <a className="assistant-brand" href="#" onClick={e=>{e.preventDefault();setView("assistant");}}><span className="assistant-brand-mark"><FlaskConical size={18}/></span><span>ShodhSetu <i>AI</i></span></a>
      <nav aria-label="Main navigation">{nav.map(({key,label,Icon})=><button type="button" key={key} className={view===key?"active":""} onClick={()=>setView(key)}><Icon size={14}/>{label}</button>)}</nav>
      <span className="assistant-status"><i/> Independent research workspace</span>
    </header>
    {view==="assistant"&&<ResearchAssistant/>}
    {view==="discover"&&<DiscoverView/>}
    {view==="library"&&<div className="library-view"><KnowledgeWorkspace/></div>}
    {view==="files"&&<FileAnalysisView/>}
    {view==="tools"&&<ToolsView/>}
    <footer className="assistant-footer"><span>ShodhSetu AI</span><p>Independent research workspace · Literature data from OpenAlex, Crossref and Europe PMC.</p><span>Evidence first. Always.</span></footer>
    <nav className="assistant-mobile-nav" aria-label="Mobile navigation">{nav.slice(0,4).map(({key,label,Icon})=><button type="button" key={key} className={view===key?"active":""} onClick={()=>setView(key)}><Icon size={17}/><span>{label==="File analysis"?"Files":label}</span></button>)}</nav>
  </main>;
}
