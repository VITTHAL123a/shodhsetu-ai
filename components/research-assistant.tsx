"use client";

import { FormEvent, useEffect, useState } from "react";
import { BrainCircuit, BookOpen, Compass, Database, FileText, FlaskConical, History, Plus, Send, Sparkles, Trash2 } from "lucide-react";

type ChatItem = { id: string; question: string; answer: string; role: string; tools: string[] };

const roles = [
  { name: "Default", icon: "✦" },
  { name: "Historian", icon: "⌛" },
  { name: "Storyteller", icon: "✧" },
  { name: "Data Scientist", icon: "▥" }
];

export default function ResearchAssistant() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [toolsUsed, setToolsUsed] = useState<string[]>([]);
  const [mode, setMode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState("Default");
  const [history, setHistory] = useState<ChatItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    try { const saved = localStorage.getItem("shodhsetu-chat-history"); if (saved) setHistory(JSON.parse(saved)); } catch {}
  }, []);

  function saveHistory(items: ChatItem[]) {
    setHistory(items);
    try { localStorage.setItem("shodhsetu-chat-history", JSON.stringify(items.slice(0, 30))); } catch {}
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = question.trim();
    if (prompt.length < 3 || loading) return;
    setLoading(true); setError(""); setAnswer(""); setToolsUsed([]); setMode("");
    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt, role })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Research request failed.");
      const result = data.answer || "No answer was returned.";
      const used = data.toolsUsed || [];
      setAnswer(result); setToolsUsed(used); setMode(data.mode || "");
      saveHistory([{ id: String(Date.now()), question: prompt, answer: result, role, tools: used }, ...history].slice(0, 30));
      setQuestion("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Research request failed.");
    } finally { setLoading(false); }
  }

  function newChat() { setQuestion(""); setAnswer(""); setError(""); setToolsUsed([]); setMode(""); }

  return (
    <section className="assistant-view" id="assistant">
      <div className="assistant-stage">
        <div className="assistant-orb-wrap" aria-hidden="true">
          <div className="assistant-orb-halo" />
          <div className="assistant-orb"><span/><span/><span/><span/><span/><span/></div>
        </div>
        <div className="assistant-kicker">YOUR INDEPENDENT RESEARCH COMPANION</div>
        <h1>How can I help you <span>today?</span></h1>
        <p className="assistant-subtitle">Ask anything. Explore scholarly evidence. Understand your research.</p>

        <form className="assistant-composer" onSubmit={submit}>
          <div className="role-tabs" aria-label="Choose assistant role">
            {roles.map(item => <button type="button" key={item.name} className={role === item.name ? "selected" : ""} onClick={() => setRole(item.name)}><span>{item.icon}</span>{item.name}</button>)}
          </div>
          <div className="assistant-prompt">
            <textarea value={question} onChange={event => setQuestion(event.target.value)} placeholder="Ask ShodhSetu anything about your research…" rows={2} maxLength={2000} aria-label="Your research question" />
            <button type="submit" disabled={loading || question.trim().length < 3} aria-label="Send research question">{loading ? <span className="send-spinner"/> : <Send size={18}/>}</button>
          </div>
          <div className="assistant-composer-foot"><span><i className="status-light"/> Evidence search available</span><span>Enter your question · up to 2,000 characters</span></div>
        </form>

        {error && <div className="assistant-error">{error}</div>}
        {loading && <div className="assistant-thinking"><span/> Searching scholarly sources and preparing your evidence…</div>}
        {answer && <article className="assistant-answer">
          <div className="answer-heading"><span><Sparkles size={15}/> SHODHSETU RESPONSE</span><small>{mode === "native-evidence-engine" ? "Open scholarly evidence" : mode === "local-llm-research" ? "Local AI + evidence" : "Connected research tools"}</small></div>
          <div className="answer-body">{answer}</div>
          {toolsUsed.length > 0 && <div className="answer-tools">Tools used: {toolsUsed.join(", ")}</div>}
        </article>}

        <div className="assistant-quick-prompts">
          <button type="button" onClick={() => setQuestion("Find recent research on AI in agriculture and summarize the strongest evidence.")}><Sparkles size={14}/> AI in agriculture</button>
          <button type="button" onClick={() => setQuestion("What are the latest research gaps in renewable energy storage?")}><Compass size={14}/> Research gaps</button>
          <button type="button" onClick={() => setQuestion("Compare recent studies on machine learning for medical diagnosis.")}><BookOpen size={14}/> Compare studies</button>
        </div>

        {showHistory && <div className="assistant-history">
          <div className="assistant-history-head"><b><History size={14}/> Recent conversations</b><button type="button" onClick={() => saveHistory([])} aria-label="Clear history"><Trash2 size={14}/></button></div>
          {history.length === 0 ? <p>No saved conversations yet.</p> : history.map(item => <button type="button" key={item.id} onClick={() => { setQuestion(item.question); setAnswer(item.answer); setRole(item.role); setToolsUsed(item.tools); setShowHistory(false); }}><span>{item.question}</span></button>)}
        </div>}
        <button className="history-toggle assistant-history-toggle" type="button" onClick={() => setShowHistory(value => !value)}><History size={14}/>{showHistory ? "Hide history" : "Recent conversations"} · {history.length}</button>
        <div className="assistant-privacy"><Database size={12}/> Open scholarly sources · Transparent evidence · Privacy-aware document tools</div>
      </div>
    </section>
  );
}
