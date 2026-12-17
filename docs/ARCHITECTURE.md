# Architecture

## Current MVP

- Next.js App Router + TypeScript provides the web interface and API route.
- `GET /api/search?q=...` validates a query and calls OpenAlex.
- OpenAlex is the first scholarly discovery provider; result records link to source pages.

## MCP integration

- The production MCP endpoint is integrated into Next.js at `app/api/mcp/route.ts` and deployed as a Vercel Node.js Function.
- It uses Vercel's `mcp-handler` with stateless Streamable HTTP and a server-side `SHODHSETU_MCP_TOKEN` Bearer check.
- Four read-only OpenAlex tools are exposed: literature search, work lookup, author search, and author lookup.
- The separate `mcp-server/` Express implementation remains an optional self-hosted Docker service; it is not the Vercel production entry point.
- The web UI is not yet wired to call this MCP endpoint; the server-side MCP client/orchestration integration remains a follow-up task.

## Design constraints

- Keep provider access behind `lib/` adapters so additional sources can be added without coupling the UI to one API.
- Preserve source identifiers, DOI, publication year, authors and landing-page links.
- Do not generate unsupported research claims. Future synthesis features must retain evidence-to-claim traceability.
- Do not store uploaded papers or user queries until a clear privacy and retention policy is implemented.

## Planned provider expansion

Potential future adapters: Crossref, PubMed, arXiv and Semantic Scholar. Availability, API terms, rate limits and attribution requirements must be checked before implementation.
