import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import { timingSafeEqual } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const PORT = Number(process.env.PORT || 3333);
const HOST = process.env.HOST || "127.0.0.1";
const TOKEN = process.env.MCP_AUTH_TOKEN || "";
const OPENALEX_BASE = "https://api.openalex.org";
const REQUEST_TIMEOUT_MS = 12_000;

if (TOKEN.length < 32) {
  throw new Error("MCP_AUTH_TOKEN is required and must contain at least 32 characters.");
}
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}

const app = express();
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",").map((value) => value.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed."));
  },
  methods: ["POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "Mcp-Session-Id", "Mcp-Protocol-Version"],
  exposedHeaders: ["Mcp-Session-Id", "Mcp-Protocol-Version"]
}));
app.use(express.json({ limit: "1mb", strict: true }));

function safeTokenMatch(candidate: string): boolean {
  const expected = Buffer.from(TOKEN);
  const received = Buffer.from(candidate);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.header("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match || !safeTokenMatch(match[1])) {
    res.status(401).set("WWW-Authenticate", "Bearer").json({ error: "Unauthorized" });
    return;
  }
  next();
}

const hits = new Map<string, { count: number; resetAt: number }>();
function rateLimit(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  const key = req.ip || "unknown";
  let entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + 60_000 };
    hits.set(key, entry);
  }
  entry.count += 1;
  if (hits.size > 5_000) {
    for (const [ip, value] of hits) if (value.resetAt <= now) hits.delete(ip);
  }
  if (entry.count > 90) {
    res.status(429).json({ error: "Rate limit exceeded. Try again in one minute." });
    return;
  }
  next();
}

async function openAlex(path: string, params: Record<string, string> = {}) {
  const url = new URL(path, OPENALEX_BASE);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  if (process.env.OPENALEX_MAILTO) url.searchParams.set("mailto", process.env.OPENALEX_MAILTO);
  if (process.env.OPENALEX_API_KEY) url.searchParams.set("api_key", process.env.OPENALEX_API_KEY);
  const response = await fetch(url, {
    headers: { "User-Agent": "ShodhSetuAI-MCP/0.1 (scholarly discovery)" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });
  if (!response.ok) throw new Error(`OpenAlex returned HTTP ${response.status}`);
  return response.json() as Promise<any>;
}

function textResult(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] };
}

function createMcpServer() {
  const server = new McpServer({ name: "shodhsetu-ai", version: "0.1.0" });

  server.registerTool("search_literature", {
    description: "Search scholarly works in OpenAlex. Returns titles, authors, year, DOI, citation counts, source and source links. Use this for evidence discovery; it does not assess study quality or prove a claim.",
    inputSchema: {
      query: z.string().trim().min(2).max(240).describe("Research topic or question"),
      per_page: z.number().int().min(1).max(25).optional().describe("Number of results; default 10")
    }
  }, async ({ query, per_page }) => {
    try {
      const data = await openAlex("/works", {
        search: query,
        "per-page": String(per_page ?? 10),
        sort: "relevance_score:desc"
      });
      const results = (data.results ?? []).map((work: any) => ({
        openalex_id: work.id,
        title: work.title,
        publication_year: work.publication_year,
        type: work.type,
        doi: work.doi,
        cited_by_count: work.cited_by_count,
        authors: (work.authorships ?? []).slice(0, 8).map((item: any) => item.author?.display_name).filter(Boolean),
        venue: work.primary_location?.source?.display_name ?? null,
        landing_page_url: work.primary_location?.landing_page_url ?? null,
        openalex_url: work.id
      }));
      return textResult({ source: "OpenAlex", count: results.length, results });
    } catch (error) {
      return textResult({ error: "Literature search failed", detail: error instanceof Error ? error.message : "Unknown upstream error" });
    }
  });

  server.registerTool("get_work", {
    description: "Get bibliographic metadata for one scholarly work by OpenAlex work ID (W...) or DOI (10....).",
    inputSchema: {
      id_or_doi: z.string().trim().min(3).max(300).describe("OpenAlex work ID, OpenAlex URL, DOI, or doi.org URL")
    }
  }, async ({ id_or_doi }) => {
    try {
      let id = id_or_doi.trim();
      if (/^https?:\/\/doi\.org\//i.test(id)) id = id.replace(/^https?:\/\/doi\.org\//i, "");
      if (/^https?:\/\/openalex\.org\/W\d+$/i.test(id)) id = id.split("/").pop()!;
      if (/^W\d+$/i.test(id)) id = `https://openalex.org/${id.toUpperCase()}`;
      else if (/^10\.\d{4,9}\//.test(id)) id = `https://doi.org/${id}`;
      else throw new Error("Use a valid OpenAlex W-ID or DOI.");
      const work = await openAlex(`/works/${encodeURIComponent(id)}`);
      return textResult({
        data_provider: "OpenAlex",
        openalex_id: work.id,
        title: work.title,
        publication_year: work.publication_year,
        type: work.type,
        doi: work.doi,
        cited_by_count: work.cited_by_count,
        authors: (work.authorships ?? []).map((item: any) => item.author?.display_name).filter(Boolean),
        abstract_inverted_index_available: Boolean(work.abstract_inverted_index),
        source: work.primary_location?.source?.display_name ?? null,
        landing_page_url: work.primary_location?.landing_page_url ?? null,
        openalex_url: work.id
      });
    } catch (error) {
      return textResult({ error: "Could not retrieve work", detail: error instanceof Error ? error.message : "Unknown upstream error" });
    }
  });

  server.registerTool("search_authors", {
    description: "Search OpenAlex author profiles by name. Returns profile links and basic publication/citation metrics.",
    inputSchema: {
      name: z.string().trim().min(2).max(160).describe("Author name"),
      per_page: z.number().int().min(1).max(20).optional()
    }
  }, async ({ name, per_page }) => {
    try {
      const data = await openAlex("/authors", { search: name, "per-page": String(per_page ?? 10) });
      const results = (data.results ?? []).map((author: any) => ({
        id: author.id,
        name: author.display_name,
        works_count: author.works_count,
        cited_by_count: author.cited_by_count,
        last_known_institution: author.last_known_institutions?.[0]?.display_name ?? null,
        profile_url: author.id
      }));
      return textResult({ source: "OpenAlex", count: results.length, results });
    } catch (error) {
      return textResult({ error: "Author search failed", detail: error instanceof Error ? error.message : "Unknown upstream error" });
    }
  });

  server.registerTool("get_author", {
    description: "Retrieve an OpenAlex author profile by author ID (A...) or OpenAlex author URL.",
    inputSchema: {
      author_id: z.string().trim().min(3).max(200).describe("OpenAlex author ID or URL")
    }
  }, async ({ author_id }) => {
    try {
      let id = author_id.trim();
      if (/^A\d+$/i.test(id)) id = `https://openalex.org/${id.toUpperCase()}`;
      if (!/^https?:\/\/openalex\.org\/A\d+$/i.test(id)) throw new Error("Use a valid OpenAlex A-ID or author URL.");
      const author = await openAlex(`/authors/${encodeURIComponent(id)}`);
      return textResult({
        source: "OpenAlex",
        id: author.id,
        name: author.display_name,
        works_count: author.works_count,
        cited_by_count: author.cited_by_count,
        h_index: author.summary_stats?.h_index ?? null,
        i10_index: author.summary_stats?.i10_index ?? null,
        last_known_institutions: (author.last_known_institutions ?? []).map((item: any) => item.display_name),
        profile_url: author.id
      });
    } catch (error) {
      return textResult({ error: "Could not retrieve author", detail: error instanceof Error ? error.message : "Unknown upstream error" });
    }
  });

  return server;
}

app.post("/mcp", authenticate, rateLimit, async (req, res) => {
  const server = createMcpServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => {
    void transport.close();
    void server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request failed:", error instanceof Error ? error.message : "unknown error");
    if (!res.headersSent) res.status(500).json({ error: "MCP request failed" });
  }
});

app.get("/healthz", (_req, res) => res.json({ status: "ok", service: "shodhsetu-mcp" }));
app.all("/mcp", (_req, res) => res.status(405).json({ error: "Use POST for stateless Streamable HTTP MCP requests." }));

app.listen(PORT, HOST, () => {
  console.log(`ShodhSetu MCP listening on http://${HOST}:${PORT}/mcp`);
});
