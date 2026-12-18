# Feature matrix

Status is intentionally conservative: only features present in this repository are marked implemented.

| Capability | Status | Notes |
|---|---|---|
| Research workspace landing page | In progress | UI foundation being added |
| Scholarly search | Implemented in API | OpenAlex, Crossref and Europe PMC; keyless public endpoints, normalized and deduplicated |
| MCP server | Implemented (separate service) | Streamable HTTP; Bearer-token protected; OpenAlex work/author tools |
| Source-linked bibliographic records | Implemented in API | Multi-source records, DOI, landing-page links and provider provenance |
| Keyless evidence discovery report | Implemented | Deterministic report with linked records and optional local Ollama synthesis over retrieved abstracts |
| Keyless file analysis | Implemented | PDF/DOCX/XLSX/XLS text extraction with optional local Ollama synthesis; optional local vision model for images; scanned-PDF OCR remains future work |
| Explainable relevance ranking | Implemented | Title/abstract term coverage, exact phrase, abstract availability and small citation signal; not study quality |
| DOI/title deduplication | Implemented | DOI-first, normalized-title fallback; provenance merged |
| Literature review synthesis | Implemented in API | Optional local Ollama synthesis over structured paper evidence; citations limited to supplied paper numbers |
| Paper triage / screening | Implemented in API | Lexical include/exclude/maybe suggestions with explicit human-review requirement |
| Native paper structuring API | Implemented in API | Deterministic extraction of abstract, objectives, methods, results, limitations and conclusion from supplied text; paragraph-order evidence anchors; no model key required |
| Human-reviewed screening triage | Implemented in API | Include/exclude/maybe suggestions from lexical overlap; always requires human review; not semantic relevance or study quality |
| Literature matrix response | Implemented in API | Multi-paper comparison plus optional local LLM cross-paper synthesis; JSON response, not spreadsheet export |
| Evidence extraction / literature matrix | In progress | Paragraph-order evidence anchors available; verified PDF page/section anchors and robust layout parsing remain future work |
| Research gap validation | Planned | Must distinguish evidence from hypotheses |
| Manuscript writing / polishing | Planned | No claims of functionality yet |
| Data analysis / charting | Planned | Requires safe file handling and reproducible outputs |
| Export to DOCX / XLSX / PPTX | Planned | Not implemented |

## Status definitions

- **Implemented:** usable code exists in this repository.
- **In progress:** partially implemented; not ready to claim as complete.
- **Planned:** not implemented.
