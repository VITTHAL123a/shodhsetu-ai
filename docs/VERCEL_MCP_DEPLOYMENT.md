# ShodhSetu MCP on Vercel

## Architecture

- MCP server endpoint: `app/api/mcp/route.ts`
- MCP client adapter: `lib/mcp-client.ts`
- AI tool orchestration: `app/api/research/route.ts`
- UI: `components/research-assistant.tsx`
- Transport: Streamable HTTP
- Server authentication: private Bearer token
- Initial research provider: OpenAlex

The separate `mcp-server/` directory remains an optional self-hostable Express/Docker server.

## Deploy the MCP server

1. Import `VITTHAL123a/shodhsetu-ai` into Vercel.
2. Keep the project root directory set to the repository root.
3. Use Node.js 20 or newer.
4. Add `SHODHSETU_MCP_TOKEN` in Vercel Production environment. Generate a high-entropy value, for example `openssl rand -hex 32`.
5. Optionally add `OPENALEX_MAILTO`.
6. Deploy. The MCP endpoint is `https://YOUR-APP.vercel.app/api/mcp`.

Never commit or expose the token in browser code or a `NEXT_PUBLIC_*` variable.

## Connect the AI MCP client

Set these environment variables on the ShodhSetu Next.js deployment:

- `OPENAI_API_KEY`: required for AI synthesis.
- `OPENAI_MODEL`: optional; defaults to `gpt-4.1-mini`.
- `SHODHSETU_MCP_URL`: your deployed MCP endpoint.
- `SHODHSETU_MCP_TOKEN`: the same private Bearer token configured on the MCP server.

The `/api/research` endpoint connects to the configured MCP server, discovers its tools, presents those tools to the AI model, executes selected tool calls server-side, and sends tool results back to the model for synthesis. The dashboard's “MCP-powered research assistant” uses this endpoint.

## Multiple MCP servers

For additional trusted servers, set `SHODHSETU_MCP_SERVERS` to a JSON array. This setting takes precedence over the single-server variables.

Example (replace all example URLs and secrets):

```json
[
  {
    "id": "shodhsetu",
    "url": "https://YOUR-APP.vercel.app/api/mcp",
    "token": "YOUR_64_CHARACTER_SECRET"
  },
  {
    "id": "crossref",
    "url": "https://YOUR-TRUSTED-MCP-HOST/mcp",
    "token": "ANOTHER_64_CHARACTER_SECRET"
  }
]
```

Each server needs a unique lowercase ID, an HTTPS URL in production, and a token of at least 32 characters. The AI sees namespaced tool names such as `shodhsetu__search_literature`. Only add MCP servers you trust: their tools can return untrusted content, and tool calls may consume provider quota.

## Security and limits

- MCP URLs and credentials are read only from server environment variables; browser requests cannot choose arbitrary MCP hosts.
- Production endpoints must use HTTPS. The client connects only to the configured servers.
- Each research request exposes at most 40 discovered tools and executes at most 4 tool calls.
- Tool output is truncated before being passed to the model.
- The API route currently has no built-in per-user authentication or rate limiter. Before opening the app to public traffic, add account authentication, per-user quotas and rate limiting to protect AI/provider spend.
- Keep tokens out of source control, browser bundles, logs and screenshots.

## Local verification

```bash
npm install
npm run typecheck
npm run build
```
