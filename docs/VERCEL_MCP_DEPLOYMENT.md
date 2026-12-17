# ShodhSetu MCP on Vercel

## Architecture

The production MCP endpoint is part of the existing Next.js App Router application:

- Route: `app/api/mcp/route.ts`
- URL after deployment: `https://YOUR-APP.vercel.app/api/mcp`
- Runtime: Vercel Node.js Function
- Transport: stateless Streamable HTTP via Vercel's `mcp-handler`
- Authentication: private Bearer token (`SHODHSETU_MCP_TOKEN`)
- Data provider: public OpenAlex API

The separate `mcp-server/` directory remains a self-hostable Express/Docker option. It is not the Vercel production entry point.

## Deploy

1. Import `VITTHAL123a/shodhsetu-ai` into Vercel.
2. Keep the project root directory set to the repository root.
3. Use Node.js 20 or newer.
4. Add `SHODHSETU_MCP_TOKEN` to the Vercel Production environment. Generate a high-entropy value, e.g. `openssl rand -hex 32`. Do not commit it.
5. Optionally set `OPENALEX_MAILTO` for OpenAlex polite-pool use.
6. Deploy the production branch.

The repository's `vercel.json` enables Fluid compute and sets the MCP route maximum duration to 30 seconds.

## Connect only ShodhSetu's own backend

The MCP route rejects requests without a valid Bearer token. Keep the token server-side; never expose it through a `NEXT_PUBLIC_*` variable or browser JavaScript.

For an internal MCP client, configure:

- URL: `https://YOUR-APP.vercel.app/api/mcp`
- Header: `Authorization: Bearer <SHODHSETU_MCP_TOKEN>`

The current web UI is not yet wired as an MCP client. The endpoint is implemented and protected; a subsequent integration step must add an MCP client to the server-side AI orchestration path before the UI can call these tools automatically.

## Available tools

- `search_literature`
- `get_work`
- `search_authors`
- `get_author`

## Local checks

```bash
npm install
npm run typecheck
npm run build
```

Do not use a real production token in local logs, CI output, screenshots, or commits.
