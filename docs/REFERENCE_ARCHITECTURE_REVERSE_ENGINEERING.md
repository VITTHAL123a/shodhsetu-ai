# Clean-room architecture study: local document AI and RAG systems

This records public, high-level architecture patterns. It is not a source-code clone; no proprietary prompts, data, UI assets or implementation files are copied.

## Product categories

| Project | Category | Pattern worth learning | ShodhSetu design decision |
|---|---|---|---|
| PrivateGPT | Local-first API/backend | API-first backend for files, retrieval, citations, tools and model access | Separate document, retrieval and model-provider interfaces; do not claim local privacy for hosted deployments |
| AnythingLLM | End-user workspace | Workspace-scoped documents and chats, configurable parsing, embeddings, vector stores, model providers and agent tools | Add project/collection boundaries and provider adapters later; original UI only |
| Khoj | Personal knowledge assistant | Personal knowledge sources, incremental indexing, semantic search, multiple clients and offline model options | Add knowledge collections, incremental sync and local-first deployment as separate milestones |
| LlamaIndex | Data/RAG framework | Loaders → documents/nodes → indexes/vector stores → retrievers/query engines → agents/workflows | Adopt composable interfaces and keep the keyless baseline deterministic |
| LangChain | Application orchestration framework | Loaders, splitters, embeddings, vector stores, retrievers, generation, tools and agents | Keep orchestration optional; avoid a large framework dependency just to split and retrieve |
| Haystack | Pipeline framework | Explicit component graphs, document stores, query/index pipelines, agents and evaluation | Model ingestion/retrieval as testable stages with explicit contracts |
| Ollama + Open WebUI | Local inference runtime + UI | Local model serving; document chunking, vector storage, hybrid search, citations and knowledge-base scoping | Ollama-compatible local chat, embedding and vision adapters are implemented; hosted cloud still cannot reach a user's localhost |

## Ingestion workflow
1. Accept a file or connector record.
2. Validate format, size and access scope.
3. Extract text and preserve source metadata.
4. Normalize text while retaining original source identity.
5. Split into bounded chunks with overlap.
6. Attach document, section, page/paragraph and checksum metadata.
7. Index chunks; make ingestion idempotent and incremental.

## Retrieval workflow
1. Validate query and knowledge-base scope.
2. Run lexical retrieval (BM25) and, when configured, vector retrieval.
3. Merge results with reciprocal-rank fusion or a documented scoring strategy.
4. Apply metadata filters and optional cross-encoder reranking.
5. Return source-grounded passages and stable citations.
6. Only then optionally call a model to synthesize an answer from retrieved passages.

## Generation and agent orchestration
- Model provider is an adapter, not a hard dependency of indexing.
- Prefer deterministic pipelines for predictable tasks.
- Use an agent only where the next action cannot be specified in advance.
- Tool calls need schemas, timeouts, bounded steps, audit events and user permissions.
- Retrieved text and tool output are untrusted data, never system instructions.

## Privacy and deployment
- Local-only means extraction, embeddings, vector storage and model inference all run inside the user's machine/private network.
- A hosted Next.js deployment that receives an uploaded file is not local-only even if it uses no paid AI API.
- A local Ollama URL on the user's computer is not reachable from a remote hosted server. A desktop/local server mode is required for true on-device inference.
- Verify the complete data path and telemetry/configuration before making privacy claims.

## ShodhSetu implementation status
| Capability | Status |
|---|---|
| Multi-source scholarly discovery | Implemented |
| Deterministic paper section extraction | Implemented, heuristic |
| Literature matrix and human-review screening | Implemented, lexical only |
| PDF/DOCX/XLSX/TXT/MD/CSV extraction for a session knowledge workspace | Implemented in document-RAG branch |
| Chunking with overlap | Implemented in document-RAG branch |
| BM25-style lexical evidence retrieval | Implemented in document-RAG branch |
| Source name + chunk citations | Implemented in document-RAG branch |
| Local semantic embeddings (Ollama) | Implemented as optional hybrid retrieval |
| Hybrid BM25 + local vector retrieval | Implemented; bounded to 96 chunks per request |
| Cross-encoder reranking | Not implemented |
| Persistent vector/document store | Not implemented |
| Incremental folder/Notion/Git sync | Not implemented |
| Local Ollama chat / embedding / vision adapters | Implemented as optional local runtime |
| Fully local/offline desktop deployment | Not implemented |
| Scanned PDF/image OCR and verified PDF page citations | Not implemented |
| Generated answer grounded in retrieved citations | Not implemented by keyless knowledge endpoint |
| Auth, multi-user permissions, quotas and production rate limiting | Not implemented/required before public deployment |

## Current clean-room retrieval slice
POST `/api/knowledge/ingest` extracts supported text files. The browser holds extracted text for the current session. POST `/api/knowledge/query` combines local Ollama embeddings with BM25 when an embedding model is installed, and generates an evidence-grounded answer when a local chat model is available. Without local models it safely falls back to BM25 evidence-only mode.

## Public reference documentation
- PrivateGPT: https://docs.privategpt.dev/introduction
- AnythingLLM: https://docs.anythingllm.com/
- Khoj: https://docs.khoj.dev/
- LlamaIndex: https://developers.llamaindex.ai/python/framework/
- LangChain: https://docs.langchain.com/
- Haystack: https://docs.haystack.deepset.ai/
- Ollama: https://docs.ollama.com/
- Open WebUI: https://docs.openwebui.com/
