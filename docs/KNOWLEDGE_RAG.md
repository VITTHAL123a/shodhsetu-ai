# ShodhSetu document knowledge workspace

## Current implementation
- POST `/api/knowledge/ingest`: extracts PDF, DOCX, XLSX/XLS, TXT, Markdown and CSV.
- POST `/api/knowledge/query`: splits text into overlapping chunks and ranks passages with a BM25-style lexical score.
- Browser holds extracted text in component state for the current session; refreshing clears it.
- Evidence responses include source filename, chunk number, matched terms and excerpt.
- Without a local model, the endpoint returns evidence candidates only. When Ollama is available, it generates a grounded answer and keeps the retrieved passages visible.

## Limits
- Up to 10 files per workspace, 4 MB total upload per request, 120,000 extracted characters per file and 500,000 extracted characters total. The 4 MB request cap stays below Vercel Functions' default 4.5 MB request-body limit.
- No scanned-PDF OCR, image OCR, exact page-level PDF citation, persistent database, embeddings, vector search, reranking, or model synthesis.
- Text extraction in hosted deployment happens on the ShodhSetu server. This is not on-device private mode.
- No authentication or rate limiting is added here; do not expose this endpoint to unrestricted public use with sensitive documents.

## API
Upload files as multipart form data using field name `files`. Response contains `documents` with `id`, `name`, `kind`, `characters`, and extracted `text`. Then POST to `/api/knowledge/query` with a `query`, optional `topK`, and the returned documents array. Response includes `mode: native-bm25-evidence-retrieval`, an `evidence` array, `answerGenerated: false`, and limitations.


For larger files, use a future direct-to-object-storage upload flow rather than increasing the function request size blindly. Vercel's 20 MiB request-body beta requires eligible Pro/Enterprise configuration and is not assumed here.
\n\n## Optional local LLM synthesis\n\nThe server can call an Ollama runtime without a hosted API key. Configure `OLLAMA_BASE_URL` (default `http://127.0.0.1:11434`) and optional `OLLAMA_MODEL` (default preference `qwen2.5:3b`). The model is discovered from Ollama's installed tags; the preferred model is used when present, otherwise the first installed model is selected. `GET /api/llm/status` reports readiness. Research answers synthesize only retrieved metadata/abstracts and cite the supplied records. Document analysis sends extracted text to the local model. If Ollama is absent or fails, the routes fall back to deterministic evidence reports and extraction inspection.\n\nThis is local-to-server inference, not browser-only inference. For Android use, run the app server and Ollama on a trusted PC on the same LAN, then open the PC-hosted app from the phone. Do not expose Ollama's unauthenticated port publicly.\n