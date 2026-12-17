# ShodhSetu AI

An independent, India-first research workspace for discovering scholarly literature and organizing evidence.

## MVP status

The first release is focused on:
- Scholarly literature search using the public OpenAlex API.
- Source-linked search results with bibliographic metadata.
- A responsive research workspace UI.

Planned, not yet implemented: paper triage, evidence extraction, literature matrices, research-gap analysis, manuscript assistance, data analysis and export workflows. See [FEATURE_MATRIX.md](docs/FEATURE_MATRIX.md).

## Run locally

Requirements: Node.js 20+

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Project principles

- Independent implementation; no copied YILA source code, private services, or proprietary assets.
- Research claims should be traceable to cited sources.
- Clearly distinguish implemented features from planned features.
- Respect upstream data-provider terms and rate limits.

## MCP server

The Vercel production MCP endpoint is integrated into the Next.js app at `/api/mcp` using Vercel's `mcp-handler`. It exposes four OpenAlex tools and requires the server-side `SHODHSETU_MCP_TOKEN` Bearer secret. See [Vercel MCP deployment](docs/VERCEL_MCP_DEPLOYMENT.md). The separate [`mcp-server/`](mcp-server/README.md) remains an optional self-hosted Express/Docker implementation.

## Data source

Literature discovery uses the OpenAlex public API. Each result links to its OpenAlex record and, when available, its DOI or landing page.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Feature matrix](docs/FEATURE_MATRIX.md)
- [Roadmap](docs/ROADMAP.md)
