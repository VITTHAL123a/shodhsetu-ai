# Native Research Engine

## Goal

ShodhSetu should own its research workflow and algorithms instead of being a thin wrapper around any one AI vendor. The first native layer is a keyless scholarly discovery and evidence-reporting engine. It uses public scholarly metadata services and does not require a personal API key for the current connectors.

## Current public data connectors

- **OpenAlex** — scholarly works, author metadata, DOI, abstracts where available, and citation metadata.
- **Crossref** — DOI registration metadata, titles, authors, publication dates, references/citation metadata and publisher landing-page links.
- **Europe PMC** — biomedical and life-science publication metadata and abstracts where available.

Each connector is isolated. A timeout or error from one source is reported in the response and does not prevent the other sources from returning results. Availability, rate limits and terms are controlled by each upstream service; ShodhSetu must use documented public endpoints and cache responsibly.

## Native algorithms

### 1. Query normalization

- Trim and bound user input.
- Normalize case, Unicode diacritics and punctuation for matching.
- Remove common stop words when calculating lexical coverage.
- Preserve the original query for exact-phrase checks and display.

### 2. Record normalization

Each provider result is mapped into a common ResearchWork record with title, DOI, publication year, authors, abstract, venue, citation count, canonical record link and source provenance.

### 3. Duplicate resolution

- DOI is the primary identity key after DOI URL/prefix normalization.
- When DOI is absent, normalized title is used as a conservative fallback key.
- Duplicate records merge provider provenance and retain the richest available abstract, author list and landing-page link.
- Title-only matching can occasionally merge distinct works with identical titles; this is a known limitation and should be surfaced in later review tooling.

### 4. Explainable discovery ranking

The current heuristic combines:
- query-term coverage in title and abstract,
- exact query phrase in title,
- abstract availability,
- a deliberately small, logarithmic citation-count signal.

The returned score and reasons are visible. It is **not** a peer-review score, evidence certainty rating, methodological-quality rating or proof that a paper supports a claim. Citation counts must never be used as a substitute for critical appraisal.

### 5. Keyless evidence report

When no hosted model key is configured, the research assistant returns a deterministic evidence-discovery report with linked records, abstracts, source coverage and limitations. This is not represented as a generative foundation model or as a complete systematic review.

## Research workflow principles

The design takes methodological inspiration from public research projects:
- PaperQA2: evidence retrieval from research documents and source-grounded answering.
- ASReview: transparent active-learning prioritization with human screening decisions.
- PRISMA 2020: auditable screening counts and transparent inclusion/exclusion reporting.
- OpenAlex MCP: read-only scholarly discovery and citation/reference navigation.

These are independent references, not copied implementations or vendor integrations. Before reusing any third-party code, check the exact repository license, preserve notices and attribution, and review dependencies/security. ShodhSetu's native implementation is written independently around documented public data interfaces.

## Planned next layers

1. Query expansion with user-visible search strategies and reproducible query logs.
2. Citation/reference graph traversal and author/institution relationships.
3. Human-in-the-loop title/abstract screening with inclusion criteria and exclusion reasons.
4. Structured evidence extraction with DOI plus page/section provenance.
5. Contradiction and support/mention classification only when the underlying citation context is actually available.
6. Research-gap hypotheses with counter-evidence and confidence explanations.
7. Local-model adapter (for example Ollama) as an optional reasoning layer; never required for core discovery.
8. Project persistence, export and authentication before multi-user production rollout.

## Verification checklist

- Test each connector independently and test partial-source outages.
- Test DOI normalization, duplicate merge, title fallback and missing metadata.
- Test ranking determinism and score explanations.
- Verify all result links resolve to the source record or DOI.
- Confirm the keyless research endpoint works without OPENAI_API_KEY.
- Keep credentials server-side and do not log user-uploaded document contents.
- Do not claim a systematic review, citation-context classification or AI-generated conclusion until that workflow is implemented and validated.
