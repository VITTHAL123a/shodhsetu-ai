export type Work = {
  id: string;
  doi: string | null;
  title: string;
  publication_year: number | null;
  cited_by_count: number;
  type: string | null;
  authorships?: Array<{ author?: { display_name?: string } }>;
  primary_location?: { landing_page_url?: string | null; source?: { display_name?: string | null } | null } | null;
};

export async function searchOpenAlex(query: string): Promise<Work[]> {
  const url = new URL("https://api.openalex.org/works");
  url.searchParams.set("search", query);
  url.searchParams.set("per-page", "12");
  url.searchParams.set("sort", "relevance_score:desc");
  if (process.env.OPENALEX_API_KEY) url.searchParams.set("api_key", process.env.OPENALEX_API_KEY);
  if (process.env.OPENALEX_MAILTO) url.searchParams.set("mailto", process.env.OPENALEX_MAILTO);

  const response = await fetch(url.toString(), {
    headers: { "User-Agent": "ShodhSetuAI/0.1 (scholarly discovery MVP)" },
    next: { revalidate: 3600 }
  });

  if (!response.ok) {
    throw new Error(`OpenAlex request failed: ${response.status}`);
  }

  const data = (await response.json()) as { results?: Work[] };
  return data.results ?? [];
}
