# Clean-room capability review and implementation plan

Date: 2026-12-18

## Purpose

This document records a clean-room review of public project descriptions and repository documentation. It translates general research-workflow ideas into an independently specified ShodhSetu roadmap. It is not a port, clone, or copy of another project's source code, prompts, UI, data, or documentation.

## References reviewed

- `iampukar/reading-research-paper`: paper-reading checklist and annotated-paper/summary organization. Its README describes a reading guide and links to original papers, annotations, and summaries. No license file was found at the repository root during this review; do not copy its text, PDFs, images, or code.
- `BhaveshBytess/Research-Paper-Analyzer`: public README describes PDF-to-structured-data extraction, evidence links, schema validation, numeric checks, batch processing, and evaluation. The repository declares MIT; any future direct reuse would require preserving its copyright and license notices. This plan instead specifies original ShodhSetu behavior and does not copy its implementation.
- `SadiaK-art/research-paper-checker`: public README and app describe topic-to-paper relevance, PDF text extraction, citations, summaries, and report export using Cohere embeddings/generation. No root LICENSE file was found during this review; do not copy its code or UI.
- GitHub `google-gemini-ai` / `google-gemini` topics: broad discovery pages, not a single project or reusable dataset. For a Gemini provider, use Google's documented SDK/API and documented terms; do not depend on reverse-engineered private web endpoints or session-cookie APIs.
- GitHub `cloud-architecture` Python topic: a broad topic index, not one architecture to clone. ShodhSetu should use ordinary security and reliability principles appropriate to its own Next.js deployment.

## Clean-room product requirements

### A. Paper reading and triage

1. Accept a user research question and optional screening criteria.
2. Produce a short triage record: question fit, paper type, problem statement, claimed contribution, method, data, findings, limitations, and unresolved questions.
3. Keep each extracted field linked to an exact page/section and a short supporting excerpt when available.
4. Label missing information as `Not stated in the source`; never infer a page number or quote.
5. Keep human decisions (include / exclude / maybe) separate from model suggestions, with reason and reviewer timestamp.

### B. Structured evidence extraction

Define ShodhSetu-owned schemas for:
- bibliographic metadata;
- research question and hypotheses;
- methods, population/dataset, baselines and evaluation protocol;
- outcomes with value, unit, direction, sample size and uncertainty where reported;
- limitations, conflicts, ethics and funding;
- evidence anchors (document ID, page, section, excerpt, extraction confidence).

Validation rules:
- every non-trivial extracted claim must have an evidence anchor or be explicitly marked unsupported;
- numeric values must retain their original unit and context;
- percentages must be in valid ranges;
- baseline comparisons must identify the baseline and metric direction;
- schema failure must trigger a repair/review state, not silently accept malformed output.

### C. Relevance and literature matrix

- Treat relevance as a query-fit estimate, not a quality score.
- Show separate signals: keyword coverage, semantic similarity (only when an embedding provider is configured), metadata completeness, and recency.
- Do not use citation counts as evidence of correctness.
- Let users compare papers in a matrix with methods, datasets, outcomes, caveats, and source links.
- Support CSV/XLSX export only after a stable schema and tests exist.

### D. Citation and claim audit

- Parse references into candidate records and resolve them against DOI/Crossref/OpenAlex metadata.
- Detect unresolved, duplicate, retracted, or potentially mismatched references; show the evidence and source of each flag.
- Classify claim-to-paper relationships as supports, contradicts, mentions, or unclear only when full-text evidence is available.
- Never label a paper retracted without an authoritative retraction source.

### E. Review workflow and reproducibility

- Track search query, source, retrieval date, result count, deduplication, screening decisions, and exclusion reasons.
- Export a transparent review log and flow counts.
- Keep original documents separate from extracted text and generated analysis.
- Record model/provider/version and schema version for AI-assisted runs.

## Architecture principles for ShodhSetu

1. Keep the current native OpenAlex/Crossref/Europe PMC search path usable without a model key.
2. Put optional model providers behind a small adapter interface; a Gemini adapter must use the official documented Google GenAI SDK/API, and remain optional.
3. Keep document parsing deterministic and separate from model interpretation.
4. For larger workloads, move parsing and analysis to bounded background jobs rather than extending request timeouts.
5. Enforce file size/type limits, validate file signatures, isolate parsers, and avoid logging document contents or secrets.
6. Add authentication, per-user quotas/rate limits, request IDs, structured error logs, and secret management before public production use.
7. Keep source provenance and evidence anchors in the data model from the beginning.

## Implementation order

| Priority | Work item | Acceptance criteria |
|---|---|---|
| P0 | File validation and parser tests | PDF, DOCX, XLSX, XLS fixtures; malformed, empty, oversized and encrypted files fail safely |
| P1 | Page/section evidence anchors | Every extracted field stores source location; unsupported fields remain explicitly unsupported |
| P1 | Structured paper schema | Runtime schema validation plus tests for numeric units and missing values |
| P1 | Paper triage and screening | User-defined criteria, include/exclude/maybe, reasons, auditable decision history |
| P2 | Literature matrix | Compare multiple papers; export tested CSV/XLSX |
| P2 | Citation resolution and warnings | DOI resolution and authoritative retraction checks with links |
| P3 | Claim relationship analysis | Supports/contradicts/mentions labels backed by full-text snippets |
| P3 | Review flow and project persistence | Reproducible search/screening log and project-level storage |
| P4 | Optional Gemini provider | Official SDK only; disabled unless user configures credentials |

## Legal and provenance guardrails

- Publicly viewable does not mean public-domain or license-free.
- Do not copy code, prompts, diagrams, UI text, screenshots, paper annotations, benchmark datasets, or generated reports from the reviewed projects.
- Before any direct code reuse, verify the exact repository license and preserve required notices. If no license is present or the license is unclear, treat code as unavailable for reuse.
- Independently implement the requirements above; keep an internal source/decision log for architectural inspiration.
- This review is an engineering precaution, not a legal opinion or a guarantee that a product is free from all copyright claims.

## Current implementation boundary

This document is a roadmap only. It does not claim that the planned modules above have been implemented. Existing implemented capabilities remain those listed in `docs/FEATURE_MATRIX.md`.
