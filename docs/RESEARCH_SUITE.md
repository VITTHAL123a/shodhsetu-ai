# ShodhSetu Research Suite

## Product goal

Build an independent, India-first research workspace that combines the most useful workflows associated with Scite, Consensus, Elicit, ResearchRabbit, and SciSpace. This is a capability roadmap, not a claim that ShodhSetu is affiliated with or already connected to those vendors.

## Five core workflows

1. **Smart citation checking (Scite-inspired)**
   - Classify citation context as supporting, contrasting, or mentioning when a licensed source provides that classification.
   - Check retractions, corrections, and editorial notices.
   - Show the source statement and link to the citing paper.
   - Do not infer a support/contrast label from citation counts alone.

2. **Evidence answers (Consensus-inspired)**
   - Convert a natural-language question into a documented search strategy.
   - Retrieve relevant papers, compare study findings, and synthesize an answer.
   - Attach paper-level citations to each material claim.
   - Say when evidence is insufficient or conflicting.

3. **Literature review agent (Elicit-inspired)**
   - Define inclusion/exclusion criteria.
   - Screen title/abstract records and preserve exclusion reasons.
   - Extract methods, population, sample size, outcomes, findings, and limitations.
   - Produce a traceable study table and structured narrative review.

4. **Research connection map (ResearchRabbit-inspired)**
   - Start from seed papers.
   - Traverse references, cited-by links, shared references, co-citations, and co-authors when source data is available.
   - Visualize paper and author networks and allow users to save collections.
   - Use documented scholarly metadata/citation sources; do not scrape private endpoints.

5. **Paper reader and evidence tables (SciSpace-inspired)**
   - Explain a paper section-by-section.
   - Compare methods and findings across papers.
   - Extract user-specified values into evidence tables.
   - Keep a link from each extracted value back to its paper and available page/section evidence.

## Integration and access policy

- Keep all provider credentials on the server in deployment secrets. Never put keys in browser code, public Git history, or user-visible responses.
- Use provider APIs only under their published terms and the appropriate plan/licence. Scite, Consensus, Elicit, and SciSpace publish API access paths; availability and costs differ by plan and endpoint.
- ResearchRabbit's public help material documents citation-network discovery and collections, but no public developer API was identified in the official material reviewed. Build the first graph using documented OpenAlex metadata/citation relationships, and add a formal partner integration only if ResearchRabbit publishes or grants supported access.
- Do not present a vendor-inspired workflow as a direct integration. Label data provenance and vendor connectivity separately in the UI.
- Add per-provider timeouts, rate limits, usage accounting, caching, and graceful fallback. Never let one provider failure make the entire research workspace unavailable.
- For any AI-generated synthesis, preserve source IDs/DOIs and distinguish extracted evidence from model interpretation.

## Delivery order

### Stage 1 — reliable foundation
- Fix and verify the existing file-analysis flow.
- Expand scholarly search metadata and filters.
- Add DOI normalization, deduplication, source links, and clear empty/error states.

### Stage 2 — native ShodhSetu research engine
- Evidence answer with claim-level citations.
- Paper comparison and evidence matrix.
- Citation/reference graph based on documented open scholarly metadata.
- Literature review screening and extraction with an audit trail.

### Stage 3 — licensed provider adapters
- Scite: citation classifications, reference checks, and citation statements.
- Consensus: search and research-thread answers.
- Elicit: reports and systematic-review workflows where the account plan permits.
- SciSpace: search, research tasks, and document knowledge store where licensed.
- ResearchRabbit: supported integration only if a public or partner API becomes available.

### Stage 4 — hosted product
- ShodhSetu login, server-side provider credentials, usage limits, transparent credits, and cost monitoring.
- User libraries, saved projects, exports, and privacy controls.

## Current implementation status

The dashboard now has a native keyless literature discovery engine across OpenAlex, Crossref and Europe PMC, with DOI/title deduplication, explainable relevance ranking and a deterministic evidence report. PDF, DOCX and XLSX/XLS text extraction plus deterministic preview works without OPENAI_API_KEY; AI interpretation and image understanding require a configured model. The five workflow cards describe capabilities at different implementation stages. The native discovery layer is implemented; the full Scite/Consensus/Elicit/ResearchRabbit/SciSpace feature set is not yet implemented or connected to those vendors. AI-powered file interpretation requires a server-side `OPENAI_API_KEY`; keyless mode provides deterministic extraction and preview; the end-user product should eventually use ShodhSetu-managed credentials and controlled usage rather than asking each user for a provider key.
