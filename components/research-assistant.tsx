"use client";

import { FormEvent, useEffect, useState } from "react";
import { BrainCircuit, Sparkles, History, Trash2, MessageSquare, ArrowUp, Plus, X, Command } from "lucide-react";

type SavedConversation = { id: string; question: string; answer: string; mode: string; toolsUsed: string[]; createdAt: string; role?: string };
const roles = ["Default", "Historian", "Storyteller", "Data Scientist"];
const roleHints: Record<string,string> = {
  Default: "A balanced, evidence-first research assistant.",
  Historian: "Explain historical context, chronology, primary sources and historiographical uncertainty.",
  Storyteller: "Explain clearly with engaging narrative structure while keeping facts and sources accurate.",
  "Data Scientist": "Focus on data, methods, metrics, statistical interpretation, limitations and reproducibility."
};

export default function ResearchAssistant() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [toolsUsed, setToolsUsed] = useState<string[]>([]);
  const [mode, setMode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [modelStatus, setModelStatus] = useState<{available:boolean;model:string|null;reason:string|null}|null>(null);
  const [history, setHistory] = useState<SavedConversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const [historyReady, setHistoryReady] = useState(false);
  const [role, setRole] = useState("Default");
  const [customRole, setCustomRole] = useState("");
  const [addingRole, setAddingRole] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => { try { const saved = localStorage.getItem("shodhsetu-research-history"); if (saved) setHistory(JSON.parse(saved)); } catch { /* ignore invalid local history */ } finally { setHistoryReady(true); } }, []);
  useEffect(() => { if (!historyReady) return; try { localStorage.setItem("shodhsetu-research-history", JSON.stringify(history.slice(0, 30))); } catch { /* storage may be unavailable */ } }, [history, historyReady]);
  useEffect(() => {
    let active = true;
    fetch("/api/llm/status", { cache: "no-store" }).then((response) => response.json()).then((data) => {
      if (active) setModelStatus({ available: Boolean(data.localModelAvailable), model: data.model ?? null, reason: data.reason ?? null });
    }).catch(() => { if (active) setModelStatus({ available: false, model: null, reason: "Evidence search remains available." }); });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim() || loading) return;
    setLoading(true); setError(""); setAnswer(""); setToolsUsed([]); setMode("");
    const activeRole = role === "Custom" ? customRole.trim() || "Default" : role;
    try {
      const response = await fetch("/api/research", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: question.trim(), role: activeRole }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Research request failed.");
      const nextAnswer = data.answer || "No answer was returned.";
      const nextTools = data.toolsUsed || [];
      const nextMode = data.mode || "";
      setAnswer(nextAnswer); setToolsUsed(nextTools); setMode(nextMode);
      const record: SavedConversation = { id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`, question: question.trim(), answer: nextAnswer, mode: nextMode, toolsUsed: nextTools, createdAt: new Date().toISOString(), role: activeRole };
      setHistory(current => [record, ...current].slice(0, 30)); setActiveConversation(record.id);
    } catch (err) { setError(err instanceof Error ? err.message : "Research request failed."); }
    finally { setLoading(false); }
  }

  return (
    <section className="assistant-home" id="assistant">
      <header className="assistant-topbar">
        <a className="assistant-brand" href="#assistant"><span className="assistant-brand-mark"><BrainCircuit size={19}/></span><span>ShodhSetu <i>AI</i></span></a>
        <nav aria-label="Main navigation"><a className="active" href="#assistant">Assistant</a><a href="#discover">Discover</a><a href="#knowledge">Library</a><a href="#analyze">Files</a><a href="#workflow">Research tools</a></nav>
        <button className="history-toggle" type="button" onClick={() => setShowHistory(v => !v)}><History size={16}/> History</button>
      </header>
      <div className="assistant-stage">
        <div className="assistant-orb-wrap" aria-hidden="true"><div className="assistant-orb-halo"/><div className="assistant-orb"><span/><span/><span/><span/><span/><span/></div></div>
        <p className="assistant-kicker">YOUR RESEARCH COMPANION</p>
        <h1>How can I help you <span>today?</span></h1>
        <p className="assistant-subtitle">Ask anything. Explore ideas. Turn questions into clear evidence.</p>
        <div className="assistant-composer">
          <div className="role-tabs" aria-label="Choose assistant role">
            {roles.map(item => <button type="button" key={item} className={role === item ? "selected" : ""} onClick={() => setRole(item)}><span>{item === "Default" ? "✦" : item === "Historian" ? "◷" : item === "Storyteller" ? "✧" : "▥"}</span>{item}</button>)}
            <button type="button" className={role === "Custom" ? "selected" : ""} onClick={() => { setRole("Custom"); setAddingRole(true); }}><Plus size={13}/> Add role</button>
          </div>
          {addingRole && <div className="custom-role-row"><input value={customRole} onChange={e => setCustomRole(e.target.value)} placeholder="Name your assistant role…" maxLength={40}/><button type="button" onClick={() => { setRole(customRole.trim() ? "Custom" : "Default"); setAddingRole(false); }} aria-label="Save role"><Plus size={15}/></button><button type="button" onClick={() => {setAddingRole(false);setRole("Default");}} aria-label="Cancel"><X size={15}/></button></div>}
          <form className="assistant-prompt" onSubmit={submit}>
            <textarea value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} placeholder="Ask me anything…" rows={2} maxLength={2000} aria-label="Ask ShodhSetu"/>
            <button type="submit" disabled={loading || question.trim().length < 3} aria-label="Send question">{loading ? <span className="send-spinner"/> : <ArrowUp size={19}/>}</button>
          </form>
          <div className="assistant-composer-foot"><span><span className="status-light"/> {modelStatus?.available ? `Local AI · ${modelStatus.model || "Ready"}` : "Evidence search ready"}</span><span>Enter to send · Shift + Enter for new line</span></div>
        </div>
        {error && <div className="assistant-error">{error}</div>}
        {loading && <div className="assistant-thinking"><span/> ShodhSetu is exploring your question…</div>}
        {answer && <article className="assistant-answer"><div className="answer-heading"><span><Sparkles size={16}/> SHODHSETU RESPONSE</span><small>{mode || "Research result"}</small></div><div className="answer-body">{answer}</div>{toolsUsed.length > 0 && <div className="answer-tools">Tools used: {toolsUsed.join(", ")}</div>}</article>}
        {showHistory && <aside className="assistant-history"><div className="assistant-history-head"><b><History size={15}/> Recent conversations</b><button type="button" onClick={() => {setHistory([]);setActiveConversation(null);}} aria-label="Clear history"><Trash2 size={15}/></button><button type="button" onClick={() => setShowHistory(false)} aria-label="Close history"><X size={15}/></button></div>{history.length === 0 ? <p>Your recent questions will appear here.</p> : history.map(item => <button type="button" className={activeConversation === item.id ? "selected" : ""} key={item.id} onClick={() => {setQuestion(item.question);setAnswer(item.answer);setMode(item.mode);setToolsUsed(item.toolsUsed);setRole(item.role && roles.includes(item.role) ? item.role : "Default");setActiveConversation(item.id);setShowHistory(false);}}><MessageSquare size={14}/><span>{item.question}</span></button>)}</aside>}
        <div className="assistant-privacy"><Command size={12}/> Independent research workspace · Sources and evidence stay visible</div>
      </div>
    </section>
  );
}
