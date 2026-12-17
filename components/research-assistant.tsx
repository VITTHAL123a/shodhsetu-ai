"use client";

import { FormEvent, useState } from "react";
import { BrainCircuit, Sparkles } from "lucide-react";

export default function ResearchAssistant() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [toolsUsed, setToolsUsed] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError("");
    setAnswer("");
    setToolsUsed([]);
    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Research request failed.");
      setAnswer(data.answer || "No answer was returned.");
      setToolsUsed(data.toolsUsed || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Research request failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="analyze-section" id="research-assistant">
      <div className="section-intro">
        <div className="eyebrow"><BrainCircuit size={13}/> MCP-POWERED RESEARCH ASSISTANT</div>
        <h2>Ask. Let the AI choose its research tools.</h2>
        <p>ShodhSetu connects to your configured MCP servers, discovers their available tools, and lets the AI call relevant tools from your own backend.</p>
      </div>
      <form className="upload-panel" onSubmit={submit}>
        <label className="question-label" htmlFor="research-question">Your research question</label>
        <textarea id="research-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Example: Find recent research on AI in agriculture and summarize the most relevant papers." rows={4} maxLength={2000}/>
        <div className="upload-actions">
          <span>Uses server-configured MCP tools only</span>
          <button type="submit" disabled={loading || question.trim().length < 3}>{loading ? "Researching…" : <><Sparkles size={16}/> Ask ShodhSetu</>}</button>
        </div>
        {error && <div className="notice error">{error}</div>}
      </form>
      {answer && <article className="analysis-result">
        <div className="analysis-result-head"><div><div className="eyebrow">MCP RESEARCH RESPONSE</div><h3>Research answer</h3></div></div>
        {toolsUsed.length > 0 && <div className="analysis-notes"><p>Tools used: {toolsUsed.join(", ")}</p></div>}
        <div className="analysis-content" style={{ whiteSpace: "pre-wrap" }}>{answer}</div>
      </article>}
    </section>
  );
}
