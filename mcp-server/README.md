# ShodhSetu MCP Server

A standalone, independently implemented Model Context Protocol server for ShodhSetu AI. It exposes ShodhSetu's OpenAlex-powered scholarly discovery as MCP tools over **Streamable HTTP** at `/mcp`.

## Included tools

- `search_literature` — search OpenAlex works and return source-linked bibliographic records.
- `get_work` — retrieve one work by OpenAlex ID or DOI.
- `search_authors` — find authors in OpenAlex.
- `get_author` — retrieve an author profile and summary metrics.

This server does not pretend that Scite, Consensus, Elicit, SciSpace or ResearchRabbit are connected. Those integrations require their own supported access, credentials and terms. It currently uses the public OpenAlex API only.

## Run locally

Requirements: Node.js 20+.

```bash
cd mcp-server
npm install
cp .env.example .env
# Set MCP_AUTH_TOKEN to a long random secret in .env
npm run dev
```

The default bind address is `127.0.0.1:3333`. For a hosted deployment, set `HOST=0.0.0.0`, provide HTTPS at the platform/reverse proxy, and set a strong `MCP_AUTH_TOKEN`.

## Connect an MCP client

Use the deployed HTTPS URL ending in `/mcp` and send the token as a Bearer token. Example configuration for clients that support remote Streamable HTTP:

```json
{
  "mcpServers": {
    "shodhsetu": {
      "url": "https://YOUR-DOMAIN.example/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_MCP_AUTH_TOKEN"
      }
    }
  }
}
```

Do not commit real tokens or put them in browser-side JavaScript. Store them in the MCP client's server-side secret manager.

## Security

- Bearer-token authentication is required for every MCP request.
- Binds to localhost by default; expose publicly only behind HTTPS.
- Optional origin allowlist, bounded JSON request size, input validation, upstream timeout and basic per-IP rate limiting.
- No filesystem, shell, arbitrary URL fetch, or arbitrary code-execution tools are exposed.
- Do not log bearer tokens or user research content.
- For multiple users, replace the single shared token with per-user OAuth and enforce tenant-level authorization before adding private libraries or document tools.

## Current limitations

This is the first MCP layer, not a claim that the full ResearchOS is complete. It does not yet expose private document upload/analysis, evidence matrices, citation-context checks, research-gap validation, or graph exploration. The existing Next.js app remains the user interface; this server is a separate MCP endpoint that AI clients can call.

## Test

```bash
npm run build
```

Then connect with an MCP Inspector that supports Streamable HTTP to `http://127.0.0.1:3333/mcp`, supplying the Bearer token.
