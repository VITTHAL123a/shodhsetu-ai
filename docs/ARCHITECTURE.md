# Architecture

## Current MVP

- Next.js App Router + TypeScript provides the web interface and API routes.
- `GET /api/search?q=...` validates a query and calls OpenAlex directly.
- `POST /api/analyze` extracts user-uploaded document content and sends it to the configured AI provider.

## MCP server and client

- `app/api/mcp/route.ts` exposes four read-only OpenAlex tools through Streamable HTTP.
- The route requires a server-side `SHODHSETU_MCP_TOKEN` Bearer secret.
- `lib/mcp-client.ts` connects to one or more trusted, environment-configured MCP servers using the official TypeScript client SDK.
- `app/api/research/route.ts` discovers tools, gives their schemas to the AI model, executes selected tool calls on the server, and asks the model to synthesize the results.
- `components/research-assistant.tsx` provides the dashboard interface.
- Configure one server with `SHODHSETU_MCP_URL` and `SHODHSETU_MCP_TOKEN`, or multiple servers with the JSON `SHODHSETU_MCP_SERVERS` environment variable.
- The optional `mcp-server/` Express/Docker implementation is separate from the Vercel route.

## Security boundaries

- The browser never receives MCP server URLs' credentials or Bearer tokens.
- Users cannot submit arbitrary MCP URLs; only server-side configured endpoints are connected.
- Production MCP endpoints must use HTTPS and tokens of at least 32 characters.
- Tool outputs are treated as untrusted data, bounded before model synthesis, and limited to four calls per research request.
- Add user authentication, per-user quotas and rate limiting before exposing AI-backed research routes to unrestricted public traffic.

## Evidence and provider constraints

- Preserve source identifiers, DOI, publication year, authors and landing-page links.
- Do not generate unsupported research claims. Synthesis should distinguish retrieved evidence from model interpretation.
- Respect upstream data-provider terms, rate limits and attribution requirements.
