import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const maxDuration = 30;

const OPENALEX = "https://api.openalex.org";
const TOKEN = process.env.SHODHSETU_MCP_TOKEN || "";

function authorized(request: Request): boolean {
  if (TOKEN.length < 32) return false;
  const match = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") || "");
  if (!match) return false;
  const expected = Buffer.from(TOKEN);
  const received = Buffer.from(match[1]);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

async function openAlex(path: string, params: Record<string, string> = {}) {
  const url = new URL(path, OPENALEX);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  if (process.env.OPENALEX_MAILTO) url.searchParams.set("mailto", process.env.OPENALEX_MAILTO);
  if (process.env.OPENALEX_API_KEY) url.searchParams.set("api_key", process.env.OPENALEX_API_KEY);
  const response = await fetch(url, {
    headers: { "User-Agent": "ShodhSetuAI/0.2 (Vercel MCP research tools)" },
    signal: AbortSignal.timeout(12_000),
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`OpenAlex returned HTTP ${response.status}`);
  return response.json() as Promise<any>;
}

const handler = createMcpHandler((server) => {
  server.registerTool(
    "search_literature",
    {
      title: "Search scholarly literature",
      description: "Search OpenAlex for scholarly works. Returns source-linked titles, authors, years, DOIs, venues and citation counts. Citation count is not a measure of study quality.",
      inputSchema: z.object({
        query: z.string().trim().min(2).max(240),
        per_page: z.number().int().min(1).max(25).optional()
      })
    },
    async ({ query, per_page }) => {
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
        return { content: [{ type: "text", text: JSON.stringify({ provider: "OpenAlex", count: results.length, results }, null, 2) }] };
      } catch (error) {
        return { isError: true, content: [{ type: "text", text: error instanceof Error ? error.message : "Literature search failed" }] };
      }
    }
  );

  server.registerTool(
    "get_work",
    {
      title: "Get scholarly work",
      description: "Retrieve a scholarly work by OpenAlex W-ID or DOI.",
      inputSchema: z.object({ id_or_doi: z.string().trim().min(3).max(300) })
    },
    async ({ id_or_doi }) => {
      try {
        let id = id_or_doi.trim();
        if (/^https?:\/\/doi\.org\//i.test(id)) id = id.replace(/^https?:\/\/doi\.org\//i, "");
        if (/^https?:\/\/openalex\.org\/W\d+$/i.test(id)) id = id.split("/").pop()!;
        if (/^W\d+$/i.test(id)) id = `https://openalex.org/${id.toUpperCase()}`;
        else if (/^10\.\d{4,9}\//.test(id)) id = `https://doi.org/${id}`;
        else throw new Error("Provide a valid OpenAlex W-ID or DOI.");
        const work = await openAlex(`/works/${encodeURIComponent(id)}`);
        const result = {
          openalex_id: work.id, title: work.title, publication_year: work.publication_year,
          type: work.type, doi: work.doi, cited_by_count: work.cited_by_count,
          authors: (work.authorships ?? []).map((item: any) => item.author?.display_name).filter(Boolean),
          venue: work.primary_location?.source?.display_name ?? null,
          landing_page_url: work.primary_location?.landing_page_url ?? null
        };
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      } catch (error) {
        return { isError: true, content: [{ type: "text", text: error instanceof Error ? error.message : "Work lookup failed" }] };
      }
    }
  );

  server.registerTool(
    "search_authors",
    {
      title: "Search research authors",
      description: "Search OpenAlex author profiles by name.",
      inputSchema: z.object({
        name: z.string().trim().min(2).max(160),
        per_page: z.number().int().min(1).max(20).optional()
      })
    },
    async ({ name, per_page }) => {
      try {
        const data = await openAlex("/authors", { search: name, "per-page": String(per_page ?? 10) });
        const results = (data.results ?? []).map((author: any) => ({
          id: author.id, name: author.display_name, works_count: author.works_count,
          cited_by_count: author.cited_by_count,
          last_known_institution: author.last_known_institutions?.[0]?.display_name ?? null,
          profile_url: author.id
        }));
        return { content: [{ type: "text", text: JSON.stringify({ provider: "OpenAlex", count: results.length, results }, null, 2) }] };
      } catch (error) {
        return { isError: true, content: [{ type: "text", text: error instanceof Error ? error.message : "Author search failed" }] };
      }
    }
  );

  server.registerTool(
    "get_author",
    {
      title: "Get author profile",
      description: "Retrieve an OpenAlex author profile and summary metrics by A-ID or OpenAlex URL.",
      inputSchema: z.object({ author_id: z.string().trim().min(3).max(200) })
    },
    async ({ author_id }) => {
      try {
        let id = author_id.trim();
        if (/^A\d+$/i.test(id)) id = `https://openalex.org/${id.toUpperCase()}`;
        if (!/^https?:\/\/openalex\.org\/A\d+$/i.test(id)) throw new Error("Provide a valid OpenAlex A-ID or author URL.");
        const author = await openAlex(`/authors/${encodeURIComponent(id)}`);
        const result = {
          id: author.id, name: author.display_name, works_count: author.works_count,
          cited_by_count: author.cited_by_count, h_index: author.summary_stats?.h_index ?? null,
          i10_index: author.summary_stats?.i10_index ?? null,
          institutions: (author.last_known_institutions ?? []).map((item: any) => item.display_name)
        };
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      } catch (error) {
        return { isError: true, content: [{ type: "text", text: error instanceof Error ? error.message : "Author lookup failed" }] };
      }
    }
  );
}, { serverInfo: { name: "shodhsetu-ai", version: "0.2.0" } });

async function protectedHandler(request: Request): Promise<Response> {
  if (!authorized(request)) {
    return Response.json({ error: "Unauthorized" }, {
      status: 401,
      headers: { "WWW-Authenticate": "Bearer", "Cache-Control": "no-store" }
    });
  }
  const response = await handler(request);
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export { protectedHandler as GET, protectedHandler as POST, protectedHandler as DELETE };
