/**
 * ShodhSetu Native Research Engine
 * Keyless discovery across documented public scholarly APIs.
 *
 * Ranking is an explainable discovery heuristic, not a study-quality score.
 */
export type ResearchWork = {
  id: string;
  doi: string | null;
  title: string;
  publication_year: number | null;
  cited_by_count: number;
  type: string | null;
  authorships: Array<{ author?: { display_name?: string } }>;
  primary_location: { landing_page_url?: string | null; source?: { display_name?: string | null } | null } | null;
  abstract?: string | null;
  source: string;
  matched_sources: string[];
  relevance_score: number;
  score_reasons: string[];
};

type ProviderResult = { source: string; works: ResearchWork[]; error?: string };

const TIMEOUT_MS = 12_000;
const MAX_QUERY = 240;
const STOP_WORDS = new Set(["a", "an", "and", "are", "as", "at", "by", "for", "from", "how", "in", "is", "of", "on", "or", "the", "to", "what", "with", "研究"]);

function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/\s+/g, " ").trim();
}

function yearFrom(value: unknown): number | null {
  if (typeof value === "number" && value > 0) return value;
  if (typeof value === "string") {
    const match = /^(\d{4})/.exec(value);
    if (match) return Number(match[1]);
  }
  return null;
}

function normalizeDoi(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const doi = value.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "").toLowerCase();
  return /^10\.\d{4,9}\/\S+$/.test(doi) ? doi.replace(/[.,;]+$/, "") : null;
}

function normalizeTitle(value: string): string {
  return cleanText(value).toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function authors(names: unknown): Array<{ author?: { display_name?: string } }> {
  if (!Array.isArray(names)) return [];
  return names.map((item: any) => {
    const name = typeof item === "string" ? item : (item?.author?.display_name ?? item?.name ?? (item?.given && item?.family ? item.given + " " + item.family : ""));
    return { author: { display_name: cleanText(name) } };
  }).filter((item) => Boolean(item.author?.display_name));
}

async function getJson(url: URL, source: string): Promise<any> {
  const response = await fetch(url, {
    headers: { "User-Agent": "ShodhSetuAI/0.4 (open scholarly discovery; https://github.com/VITTHAL123a/shodhsetu-ai)", "Accept": "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: 1800 }
  });
  if (!response.ok) throw new Error(`${source} returned HTTP ${response.status}`);
  return response.json();
}

async function searchOpenAlex(query: string): Promise<ProviderResult> {
  const url = new URL("https://api.openalex.org/works");
  url.searchParams.set("search", query);
  url.searchParams.set("per-page", "20");
  url.searchParams.set("sort", "relevance_score:desc");
  if (process.env.OPENALEX_API_KEY) url.searchParams.set("api_key", process.env.OPENALEX_API_KEY);
  if (process.env.OPENALEX_MAILTO) url.searchParams.set("mailto", process.env.OPENALEX_MAILTO);
  try {
    const data = await getJson(url, "OpenAlex");
    const works = (data.results ?? []).map((w: any): ResearchWork => ({
      id: String(w.id ?? ""),
      doi: normalizeDoi(w.doi),
      title: cleanText(w.title) || "Untitled work",
      publication_year: yearFrom(w.publication_year),
      cited_by_count: Number(w.cited_by_count ?? 0),
      type: w.type ?? null,
      authorships: (w.authorships ?? []).slice(0, 8).map((a: any) => ({ author: { display_name: cleanText(a.author?.display_name) } })),
      primary_location: { landing_page_url: w.primary_location?.landing_page_url ?? w.doi ?? null, source: { display_name: w.primary_location?.source?.display_name ?? null } },
      abstract: cleanText(w.abstract_inverted_index ? reconstructAbstract(w.abstract_inverted_index) : ""),
      source: "OpenAlex",
      matched_sources: ["OpenAlex"],
      relevance_score: 0,
      score_reasons: []
    }));
    return { source: "OpenAlex", works };
  } catch (error) {
    return { source: "OpenAlex", works: [], error: error instanceof Error ? error.message : "OpenAlex unavailable" };
  }
}

function reconstructAbstract(index: Record<string, number[]>): string {
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index ?? {})) {
    if (!Array.isArray(positions)) continue;
    for (const position of positions) {
      if (Number.isInteger(position) && position >= 0 && position < 100_000) words[position] = word;
    }
  }
  return words.join(" ");
}

async function searchCrossref(query: string): Promise<ProviderResult> {
  const url = new URL("https://api.crossref.org/works");
  url.searchParams.set("query.bibliographic", query);
  url.searchParams.set("rows", "20");
  url.searchParams.set("select", "DOI,title,author,published,created,type,is-referenced-by-count,URL,container-title,abstract");
  try {
    const data = await getJson(url, "Crossref");
    const works = (data.message?.items ?? []).map((w: any): ResearchWork => ({
      id: w.DOI ? `https://doi.org/${w.DOI}` : String(w.URL ?? ""),
      doi: normalizeDoi(w.DOI),
      title: cleanText(w.title?.[0]) || "Untitled work",
      publication_year: yearFrom(w.published?.["date-parts"]?.[0]?.[0] ?? w.created?.["date-parts"]?.[0]?.[0]),
      cited_by_count: Number(w["is-referenced-by-count"] ?? 0),
      type: w.type ?? null,
      authorships: authors(w.author),
      primary_location: { landing_page_url: w.URL ?? (w.DOI ? `https://doi.org/${w.DOI}` : null), source: { display_name: cleanText(w["container-title"]?.[0]) || null } },
      abstract: cleanText(w.abstract),
      source: "Crossref",
      matched_sources: ["Crossref"],
      relevance_score: 0,
      score_reasons: []
    }));
    return { source: "Crossref", works };
  } catch (error) {
    return { source: "Crossref", works: [], error: error instanceof Error ? error.message : "Crossref unavailable" };
  }
}

async function searchEuropePmc(query: string): Promise<ProviderResult> {
  const url = new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search");
  url.searchParams.set("query", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("pageSize", "20");
  url.searchParams.set("resultType", "core");
  try {
    const data = await getJson(url, "Europe PMC");
    const works = (data.resultList?.result ?? []).map((w: any): ResearchWork => ({
      id: w.doi ? `https://doi.org/${w.doi}` : `https://europepmc.org/article/MED/${w.pmid ?? w.id}`,
      doi: normalizeDoi(w.doi),
      title: cleanText(w.title) || "Untitled work",
      publication_year: yearFrom(w.firstPublicationDate ?? w.pubYear),
      cited_by_count: Number(w.citedByCount ?? 0),
      type: w.pubType ?? "journal-article",
      authorships: authors(cleanText(w.authorString).split(/,\s*/)),
      primary_location: { landing_page_url: w.doi ? `https://doi.org/${w.doi}` : `https://europepmc.org/article/MED/${w.pmid ?? w.id}`, source: { display_name: cleanText(w.journalTitle) || "Europe PMC" } },
      abstract: cleanText(w.abstractText),
      source: "Europe PMC",
      matched_sources: ["Europe PMC"],
      relevance_score: 0,
      score_reasons: []
    }));
    return { source: "Europe PMC", works };
  } catch (error) {
    return { source: "Europe PMC", works: [], error: error instanceof Error ? error.message : "Europe PMC unavailable" };
  }
}

function queryTerms(query: string): string[] {
  return Array.from(new Set((normalizeTitle(query).split(" ")).filter((term) => term.length > 2 && !STOP_WORDS.has(term))));
}

function scoreWork(work: ResearchWork, query: string, terms: string[]): ResearchWork {
  const title = normalizeTitle(work.title);
  const abstract = normalizeTitle(work.abstract ?? "");
  const full = `${title} ${abstract}`;
  const titleHits = terms.filter((term) => title.includes(term)).length;
  const abstractHits = terms.filter((term) => abstract.includes(term)).length;
  const coverage = terms.length ? (titleHits + abstractHits * 0.35) / (terms.length * 1.35) : 0;
  const normalizedQuery = normalizeTitle(query);
  const phrase = normalizedQuery.length > 0 && title.includes(normalizedQuery) ? 1 : 0;
  const citationSignal = Math.min(1, Math.log1p(Math.max(0, work.cited_by_count)) / Math.log1p(500));
  const hasAbstract = Boolean(abstract);
  const score = Math.round(Math.min(100, (coverage * 65 + phrase * 18 + citationSignal * 7 + (hasAbstract ? 10 : 0))) * 10) / 10;
  const reasons: string[] = [];
  if (titleHits) reasons.push(`Title matches ${titleHits}/${terms.length} query terms`);
  if (abstractHits) reasons.push(`Abstract matches ${abstractHits}/${terms.length} query terms`);
  if (phrase) reasons.push("Exact query phrase appears in title");
  if (hasAbstract) reasons.push("Abstract available for inspection");
  if (work.cited_by_count > 0) reasons.push("Citation count used as a small discovery signal only");
  return { ...work, relevance_score: score, score_reasons: reasons };
}

function mergeWorks(items: ResearchWork[]): ResearchWork[] {
  const byKey = new Map<string, ResearchWork>();
  for (const item of items) {
    const titleKey = normalizeTitle(item.title);
    const key = item.doi ? `doi:${item.doi}` : `title:${titleKey}`;
    const prior = byKey.get(key);
    if (!prior) {
      byKey.set(key, { ...item, matched_sources: [...item.matched_sources] });
      continue;
    }
    const sources = Array.from(new Set([...prior.matched_sources, ...item.matched_sources]));
    const preferIncoming = (!prior.abstract && Boolean(item.abstract)) ||
      (prior.authorships.length < item.authorships.length) ||
      (!prior.primary_location?.landing_page_url && Boolean(item.primary_location?.landing_page_url));
    const preferred = preferIncoming ? item : prior;
    byKey.set(key, {
      ...preferred,
      id: prior.id || item.id,
      doi: prior.doi || item.doi,
      cited_by_count: Math.max(prior.cited_by_count, item.cited_by_count),
      matched_sources: sources,
      source: sources.join(" + ")
    });
  }
  return [...byKey.values()];
}

export async function searchResearch(queryInput: string) {
  const query = queryInput.trim().slice(0, MAX_QUERY);
  if (query.length < 2) throw new Error("Enter at least 2 characters to search.");
  const providerResults = await Promise.all([
    searchOpenAlex(query),
    searchCrossref(query),
    searchEuropePmc(query)
  ]);
  const successful = providerResults.filter((item) => !item.error);
  const terms = queryTerms(query);
  const results = mergeWorks(providerResults.flatMap((item) => item.works))
    .map((work) => scoreWork(work, query, terms))
    .sort((a, b) => b.relevance_score - a.relevance_score || (b.publication_year ?? 0) - (a.publication_year ?? 0))
    .slice(0, 40);
  return {
    results,
    sources: providerResults.map(({ source, works, error }) => ({ source, returned: works.length, status: error ? "unavailable" : "ok", ...(error ? { error } : {}) })),
    sourceCount: successful.length,
    totalBeforeDeduplication: providerResults.reduce((sum, item) => sum + item.works.length, 0),
    totalAfterDeduplication: mergeWorks(providerResults.flatMap((item) => item.works)).length,
    rankingNote: "Relevance score is an explainable discovery heuristic, not a measure of scientific quality. Citation counts are only a small ranking signal."
  };
}
