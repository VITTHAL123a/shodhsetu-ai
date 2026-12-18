"use client";

import { FormEvent, useEffect, useState } from "react";
import { BrainCircuit, Sparkles } from "lucide-react";

export default function ResearchAssistant() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [toolsUsed, setToolsUsed] = useState<string[]>([]);
  const [mode, setMode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);\n  const [modelStatus, setModelStatus] = useState<{available:boolean;model:string|null;reason:string|null}|null>(null);\n\n  useEffect(() => {\n    let active = true;\n    fetch("/api/llm/status", { cache: "no-store" }).then((response) => response.json()).then((data) => {\n      if (active) setModelStatus({ available: Boolean(data.localModelAvailable), model: data.model ?? null, reason: data.reason ?? null });\n    }).catch(() => { if (active) setModelStatus({ available: false, model: null, reason: "Local model status is unavailable; keyless evidence search remains enabled." }); });\n    return () => { active = false; };\n  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError("");
    setAnswer("");
    setToolsUsed([]);
    setMode("");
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
      setMode(data.mode || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Research request failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="analyze-section" id="research-assistant">
      <div className="section-intro">
        <div className="eyebrow"><BrainCircuit size={13}/> NATIVE RESEARCH ENGINE</div>
        <h2>Ask. Let the AI choose its research tools.</h2>
        <p>ShodhSetu searches open scholarly databases, merges duplicate papers, and ranks evidence. It works without a paid AI API key; configured MCP/model connections are optional.</p>
      </div>
      <form className="upload-panel" onSubmit={submit}>
        <label className="question-label" htmlFor="research-question">Your research question</label>
        <textarea id="research-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Example: Find recent research on AI in agriculture and summarize the most relevant papers." rows={4} maxLength={2000}/>
        <div className="upload-actions">
          <span>{modelStatus?.available ? `Local model ready · ${modelStatus.model}` : "No API key required · Evidence search always available"}</span>
          <button type="submit" disabled={loading || question.trim().length < 3}>{loading ? "Researching…" : <><Sparkles size={16}/> Ask ShodhSetu</>}</button>
        </div>
        {error && <div className="notice error">{error}</div>}
      </form>
      {answer && <article className="analysis-result">
        <div className="analysis-result-head"><div><div className="eyebrow">SHODHSETU RESEARCH RESPONSE</div><h3>Research answer</h3>{mode === "native-evidence-engine" && <p>Keyless evidence engine · no local LLM detected</p>}{mode === "local-llm-research" && <p>Local LLM · {modelStatus?.model || "Ollama"} · no hosted API key used</p>}{mode === "connected-model" && <p>Connected model + configured research tools</p> }</div></div>
        {toolsUsed.length > 0 && <div className="analysis-notes"><p>Tools used: {toolsUsed.join(", ")}</p></div>}
        <div className="analysis-content" style={{ whiteSpace: "pre-wrap" }}>{answer}</div>
      </article>}
    </section>
  );
}
