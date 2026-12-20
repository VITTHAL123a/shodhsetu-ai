/**
 * Optional local Ollama runtime. No API key is required.
 * The app remains fully usable in evidence-only mode when Ollama is absent.
 */
export type LocalModelStatus = { available: boolean; baseUrl: string; model: string | null; reason?: string };

function baseUrl() {
  return (process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434").replace(/\/+$/, "");
}
function preferredModel() {
  return process.env.OLLAMA_MODEL || "auto";
}
const EMBEDDING_MODEL_NAMES = ["nomic-embed-text", "mxbai-embed-large", "bge-m3", "all-minilm"];
function isEmbeddingModel(name: string) {
  return EMBEDDING_MODEL_NAMES.some((candidate) => name.toLowerCase().startsWith(candidate));
}

export async function getLocalModelStatus(): Promise<LocalModelStatus> {
  const base = baseUrl();
  try {
    const response = await fetch(base + "/api/tags", { signal: AbortSignal.timeout(2500), cache: "no-store" });
    if (!response.ok) return { available: false, baseUrl: base, model: null, reason: "Local model server returned HTTP " + response.status };
    const data = await response.json();
    const models: string[] = (data.models ?? []).map((item: any) => String(item.name ?? "")).filter(Boolean);
    if (!models.length) return { available: false, baseUrl: base, model: null, reason: "Ollama is running, but no model is installed. Install a model such as qwen2.5:3b." };
    const generativeModels = models.filter((name) => !isEmbeddingModel(name));
    if (!generativeModels.length) return { available: false, baseUrl: base, model: null, reason: "Only embedding models are installed. Install a chat model such as qwen2.5:3b." };
    const preferred = preferredModel();
    const automaticPreference = ["qwen2.5:3b", "qwen3:4b", "gemma3:4b", "llama3.2:3b", "phi3:mini", "qwen2.5:7b"];
    const model = preferred !== "auto"
      ? generativeModels.find((name) => name === preferred || name.startsWith(preferred + ":")) ?? generativeModels[0]
      : automaticPreference.map((candidate) => generativeModels.find((name) => name === candidate || name.startsWith(candidate + ":"))).find(Boolean) ?? generativeModels[0];
    return { available: true, baseUrl: base, model };
  } catch {
    return { available: false, baseUrl: base, model: null, reason: "Local Ollama is not reachable. Start Ollama on this machine to enable local LLM answers." };
  }
}

export async function generateWithLocalModel(prompt: string, system: string, options?: { temperature?: number; numPredict?: number }): Promise<{ text: string; model: string } | null> {
  // Hosted deployments cannot reach a developer's localhost Ollama instance.
  // Prefer Gemini when configured, then fall back to Ollama for local deployments.
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: options?.temperature ?? 0.2, maxOutputTokens: options?.numPredict ?? 1800 }
      }),
      signal: AbortSignal.timeout(55000),
      cache: "no-store"
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload?.error?.message || "Gemini API request failed.");
    const text = (payload?.candidates?.[0]?.content?.parts ?? []).map((part: any) => typeof part.text === "string" ? part.text : "").join("").trim();
    if (!text) throw new Error("Gemini returned an empty response.");
    return { text, model: `Gemini ${model}` };
  }

  const status = await getLocalModelStatus();
  if (!status.available || !status.model) return null;
  const response = await fetch(status.baseUrl + "/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: status.model,
      stream: false,
      messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
      options: { temperature: options?.temperature ?? 0.2, num_predict: options?.numPredict ?? 1800 }
    }),
    signal: AbortSignal.timeout(55000),
    cache: "no-store"
  });
  if (!response.ok) throw new Error("Local LLM returned HTTP " + response.status);
  const data = await response.json();
  const text = typeof data?.message?.content === "string" ? data.message.content.trim() : "";
  if (!text) throw new Error("Local LLM returned an empty response.");
  return { text, model: status.model };
}


export async function embedTexts(inputs: string[]): Promise<{ model: string; embeddings: number[][] } | null> {
  if (!inputs.length) return { model: "", embeddings: [] };
  const base = baseUrl();
  try {
    const response = await fetch(base + "/api/tags", { signal: AbortSignal.timeout(2500), cache: "no-store" });
    if (!response.ok) return null;
    const tags = await response.json();
    const installed: string[] = (tags.models ?? []).map((item: any) => String(item.name ?? "")).filter(Boolean);
    const requested = process.env.OLLAMA_EMBED_MODEL;
    const model = requested
      ? installed.find((name) => name === requested || name.startsWith(requested + ":"))
      : EMBEDDING_MODEL_NAMES.map((candidate) => installed.find((name) => name === candidate || name.startsWith(candidate + ":"))).find(Boolean);
    if (!model) return null;
    const responseEmbed = await fetch(base + "/api/embed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, input: inputs }),
      signal: AbortSignal.timeout(45000),
      cache: "no-store"
    });
    if (!responseEmbed.ok) return null;
    const payload = await responseEmbed.json();
    const embeddings = Array.isArray(payload.embeddings) ? payload.embeddings : [];
    if (embeddings.length !== inputs.length || embeddings.some((vector: any) => !Array.isArray(vector) || !vector.length || vector.some((n: any) => typeof n !== "number" || !Number.isFinite(n)))) return null;
    return { model, embeddings };
  } catch {
    return null;
  }
}


export async function generateWithLocalVisionModel(prompt: string, system: string, imageDataUrl: string): Promise<{ text: string; model: string } | null> {
  const base = baseUrl();
  try {
    const tagsResponse = await fetch(base + "/api/tags", { signal: AbortSignal.timeout(2500), cache: "no-store" });
    if (!tagsResponse.ok) return null;
    const tags = await tagsResponse.json();
    const installed: string[] = (tags.models ?? []).map((item: any) => String(item.name ?? "")).filter(Boolean);
    const visionFamilies = ["qwen3-vl", "qwen2.5vl", "llava", "minicpm-v", "moondream", "gemma3"];
    const model = visionFamilies.map((family) => installed.find((name) => name.toLowerCase().startsWith(family))).find(Boolean);
    if (!model) return null;
    const base64 = imageDataUrl.slice(imageDataUrl.indexOf(",") + 1);
    if (!base64 || base64 === imageDataUrl) return null;
    const response = await fetch(base + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model, stream: false,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt, images: [base64] }
        ],
        options: { temperature: 0.2, num_predict: 1800 }
      }),
      signal: AbortSignal.timeout(90000),
      cache: "no-store"
    });
    if (!response.ok) throw new Error("Local vision model returned HTTP " + response.status);
    const payload = await response.json();
    const text = typeof payload?.message?.content === "string" ? payload.message.content.trim() : "";
    return text ? { text, model } : null;
  } catch (error) {
    console.warn("Local vision inference unavailable:", error);
    return null;
  }
}
