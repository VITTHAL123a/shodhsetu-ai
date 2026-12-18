# ShodhSetu AI

An independent, India-first research workspace for discovering scholarly literature and organizing evidence.

## Current capabilities

- Scholarly literature search using the public OpenAlex API.
- Source-linked search results with bibliographic metadata.
- PDF, Excel, Word and image analysis through the configured AI provider.
- MCP-powered research assistant: discovers tools from trusted configured MCP servers, lets the AI select relevant tools, executes calls server-side and synthesizes returned evidence.
- Four built-in read-only OpenAlex MCP tools: literature search, work lookup, author search and author lookup.

## Run locally

Requirements: Node.js 20+

```bash
npm install
npm run dev
```

Open http://localhost:3000.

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

Important: the hosted version uploads files to the server for extraction. It is not a fully local/offline privacy mode. Semantic embeddings, persistent storage, OCR, and Ollama integration are not implemented yet.
