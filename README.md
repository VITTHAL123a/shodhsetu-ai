# ShodhSetu AI

An independent, India-first research workspace for discovering scholarly literature and organizing evidence.

## Current capabilities

- Scholarly literature search using the public OpenAlex API.
- Source-linked search results with bibliographic metadata.
- PDF, Excel and Word extraction with keyless deterministic inspection; optional local Ollama LLM synthesis or optional hosted AI provider.
- MCP-powered research assistant: discovers tools from trusted configured MCP servers, lets the AI select relevant tools, executes calls server-side and synthesizes returned evidence.
- Four built-in read-only OpenAlex MCP tools: literature search, work lookup, author search and author lookup.

## Run locally

Requirements: Node.js 20+

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Keyless local AI

ShodhSetu's public scholarly discovery and deterministic paper/document workflows do not require a personal API key. Optional generated answers run through Ollama on the ShodhSetu server:

```bash
ollama pull qwen2.5:3b
ollama pull nomic-embed-text
# Optional for image understanding (larger model):
ollama pull qwen2.5vl:3b
```

Configure `OLLAMA_BASE_URL` (default `http://127.0.0.1:11434`), `OLLAMA_MODEL` (default preference `auto`) and `OLLAMA_EMBED_MODEL` (optional; auto-discovers a supported installed embedding model). The model selector prefers the configured chat model and otherwise chooses an installed non-embedding model. Check `/api/llm/status`.

Document RAG combines local semantic embeddings with BM25 lexical ranking when an embedding model is installed; otherwise it falls back to BM25 and keeps the retrieved evidence visible. Paper structuring also adds optional local cross-paper synthesis. Image analysis can use an installed local vision model such as Qwen2.5-VL or LLaVA; scanned-PDF OCR is still not implemented. The current semantic candidate set is capped at 96 chunks per request. This is not yet persistent indexing or a full offline browser app.

**Android + PC:** Run the ShodhSetu server and Ollama on a trusted PC, then open that PC's LAN URL from Android on the same network. Android is the client; inference runs on the PC. A hosted deployment cannot access Ollama on your personal device's localhost. Do not expose Ollama's unauthenticated port to the public internet.

## Hosted AI answers with Gemini

For a hosted Vercel deployment, set `GEMINI_API_KEY` in Project Settings → Environment Variables and redeploy. `GEMINI_MODEL` defaults to `gemini-2.5-flash`. This enables Gemini-generated research and document-grounded answers through the existing synthesis path; native scholarly discovery and evidence retrieval remain available without the key. A Google Gemini consumer-app subscription does not itself provide Gemini API access: create an API key in Google AI Studio and review its API usage/pricing separately. Keep the key server-side and never expose it in `NEXT_PUBLIC_*` variables.

## MCP setup

See [Vercel MCP deployment and client configuration](docs/VERCEL_MCP_DEPLOYMENT.md). Configure `OPENAI_API_KEY` and either one MCP endpoint using `SHODHSETU_MCP_URL` + `SHODHSETU_MCP_TOKEN`, or multiple trusted endpoints using `SHODHSETU_MCP_SERVERS`. Credentials must remain server-side.

The separate [`mcp-server/`](mcp-server/README.md) is an optional self-hosted Express/Docker implementation.

## Project principles

- Independent implementation; no copied proprietary source code or assets.
- Research claims should be traceable to cited sources.
- Clearly distinguish implemented features from planned features.
- Respect upstream data-provider terms and rate limits.
- Add account authentication, quotas and rate limiting before opening AI routes to unrestricted public traffic.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Feature matrix](docs/FEATURE_MATRIX.md)
- [Research suite roadmap](docs/RESEARCH_SUITE.md)
- [Vercel MCP deployment](docs/VERCEL_MCP_DEPLOYMENT.md)


## Native keyless research engine

The native research engine searches OpenAlex, Crossref and Europe PMC without requiring a personal API key for these public endpoints. It normalizes records, merges DOI/title duplicates, calculates an explainable discovery-relevance score, and returns a source-linked evidence report even when no hosted LLM key is configured. The score is not a study-quality or evidence-certainty rating.

See [Native Research Engine](docs/NATIVE_RESEARCH_ENGINE.md) for architecture, algorithm limits and verification requirements.

## Document knowledge workspace

A session-only knowledge workspace supports PDF, DOCX, XLSX/XLS, TXT, Markdown and CSV text extraction, chunking, and BM25-style evidence retrieval. It returns source filenames and chunk references without generating an unsupported answer. See [Knowledge RAG](docs/KNOWLEDGE_RAG.md) and [Reference Architecture Reverse Engineering](docs/REFERENCE_ARCHITECTURE_REVERSE_ENGINEERING.md).

Important: uploads are processed by the ShodhSetu server in hosted mode; this is not an on-device-only privacy mode. Hybrid semantic + BM25 retrieval and optional Ollama embeddings are implemented, but the current retrieval path is request-time and capped at 96 chunks; it is not a persistent vector index. Scanned-PDF OCR, account-isolated persistent storage, billing, consent management, and production authentication/authorization remain planned work. Do not treat the current prototype as a production multi-tenant SaaS until those controls are implemented and independently tested.
