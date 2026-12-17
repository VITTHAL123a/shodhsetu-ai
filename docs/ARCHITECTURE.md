# Architecture

## Current MVP

- Next.js App Router + TypeScript provides the web interface and API route.
- `GET /api/search?q=...` validates a query and calls OpenAlex.
- OpenAlex is the first scholarly discovery provider; result records link to source pages.

## MCP integration

- A standalone TypeScript MCP service lives in `mcp-server/` and exposes OpenAlex literature and author lookup over Streamable HTTP.
- The MCP service is separately deployed from the Next.js web app; compatible AI clients connect to its `/mcp` endpoint using a Bearer token.
- The first version is read-only and does not expose filesystem, shell, arbitrary URL-fetch, or code-execution tools.

## Design constraints

- Keep provider access behind `lib/` adapters so additional sources can be added without coupling the UI to one API.
- Preserve source identifiers, DOI, publication year, authors and landing-page links.
- Do not generate unsupported research claims. Future synthesis features must retain evidence-to-claim traceability.
- Do not store uploaded papers or user queries until a clear privacy and retention policy is implemented.

## Planned provider expansion

Potential future adapters: Crossref, PubMed, arXiv and Semantic Scholar. Availability, API terms, rate limits and attribution requirements must be checked before implementation.
