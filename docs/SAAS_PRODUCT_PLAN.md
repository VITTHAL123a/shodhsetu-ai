# ShodhSetu AI — Product, Privacy & SaaS Architecture

Status: implementation plan for the existing prototype. Planned controls are not claimed as implemented.

## Product direction
Build an India-first research workspace for students, independent researchers and institutions. Preserve the current keyless scholarly discovery, evidence extraction, document workspace and MCP integrations. Add SaaS capabilities incrementally; do not replace working research workflows.

## Product principles
1. Evidence first: generated claims cite retrieved papers or uploaded-document chunks. Show uncertainty and evidence gaps.
2. Privacy by default: each account's documents, notes, prompts and outputs are private to that account and excluded from model training by default.
3. Explicit training consent: training contribution is a separate, revocable opt-in, not bundled into general terms. Explain exactly which data is included and provide a withdrawal/deletion process for future training sets where feasible.
4. Provider transparency: label local processing versus cloud processing before upload or inference. Never imply cloud inference is on-device processing.
5. Portability: export and delete account data. Avoid vendor lock-in in model and storage layers.
6. Preserve existing code: add migrations and modules incrementally; no destructive rewrite of the native research engine.

## Recommended initial architecture
- Web application: existing Next.js app, responsive for Android browsers and desktop. Native Android can follow after the web workflow is stable.
- Identity: managed authentication with verified email, session rotation, CSRF protections and server-side authorization on every user-owned resource.
- API boundary: all model-provider calls and secrets stay on the server. Browser/mobile clients never receive provider credentials.
- Database: PostgreSQL with user_id ownership on every tenant row; enforce tenant isolation in authorization and database row-level security where supported.
- File storage: private object storage, encryption at rest, short-lived signed upload/download URLs, malware/type/size validation, retention policy and deletion jobs.
- Retrieval: persistent per-tenant document metadata and vector index plus lexical BM25; retrieve only within the authenticated tenant. Keep source IDs, chunk IDs and page/section anchors.
- Model gateway: provider-neutral interface with local Ollama, Gemini API and other providers behind adapters. Select provider by deployment policy, capability, cost and user consent. Do not route private documents to cloud models unless the user clearly opts into that processing.
- Observability: redact prompts, document text, tokens and secrets from logs. Log request IDs, latency, model, usage and error classes instead.
- Billing: server-verified subscription webhooks, entitlement checks and usage metering. Never trust client-supplied plan or usage values.

## Privacy and training policy
Default: private research data is used only to provide the requested service and is not used to train ShodhSetu models.

Separate controls:
- Cloud inference consent: whether selected content may be sent to the named external model provider for a particular task.
- Product analytics consent: optional minimized telemetry; no document or prompt content.
- Model-improvement consent: separate explicit opt-in for clearly described, selected data. Keep a consent record (user, scope, purpose, timestamp, policy version) and allow future opt-out.
- Local-only mode: use local Ollama on a trusted user-controlled machine. The hosted server cannot access a user's localhost runtime.
- Delete/export: export account data and request deletion of source files, extracted text, embeddings, outputs and indexes. Define backup expiry and legal-retention exceptions honestly.

Do not claim absolute privacy or zero retention until infrastructure, provider contracts, backups, logs and subprocessors have been audited.

## Model strategy
Phase 1: keep deterministic keyless research and optional local Ollama. Add a server-side model gateway; never commit secrets.
Phase 2: implement tenant-scoped RAG with persistent embeddings, lexical retrieval, reranking and evidence citations. RAG is the knowledge layer, not model training.
Phase 3: create an opt-in curated training dataset with provenance, license checks, PII screening, quality review and holdout evaluation.
Phase 4: fine-tune or serve an open model only when evaluation demonstrates measurable improvement. Keep rollback and model-version tracking.
Phase 5: offer self-hosted/on-prem deployments for institutions needing stronger data control.

Gemini consumer subscriptions must not be treated as API entitlements. Gemini integration requires an authorized server-side API credential and separately monitored API quota/billing. Users must not paste secrets into the browser or chat.

## Monetization (provisional; validate with real inference and storage costs)
| Tier | Indicative price | Initial entitlement |
|---|---:|---|
| Free | ₹0 | Small monthly research quota; limited document storage |
| Student | ₹99/month | Higher search and document quota; basic exports |
| Researcher | ₹299/month | Larger projects, advanced synthesis and persistent workspace |
| Professional | ₹699/month | Higher usage, collaboration-ready features and priority processing |
| Institution | Custom | Admin controls, pooled seats, retention and deployment options |

These prices are hypotheses, not market-validated prices. Calculate contribution margin using model tokens, embeddings, storage, bandwidth, payment fees, taxes and support. Apply transparent fair-use limits and hard spend ceilings. Never promise unlimited AI usage at a low fixed price.

## Delivery milestones and release gates
### M0 — Stabilize prototype
- Resolve current CI failures and contradictory capability documentation.
- Add tests for PDF/DOCX/XLSX ingestion, retrieval fallback and local model unavailable states.
- Keep PR changes isolated; do not merge or deploy automatically.

### M1 — Secure SaaS foundation
- Authentication, tenant ownership, database migrations, private object storage.
- Authorization tests proving one user cannot read, search, overwrite or delete another user's records.
- Rate limits, upload limits, abuse protection, secret management and audit events.

### M2 — Persistent research workspace
- Projects, folders, saved papers, annotations, citations, document versions and background ingestion jobs.
- Persistent tenant-scoped vector + lexical retrieval with source/page anchors.
- Export, delete, retention and backup-expiry workflows.

### M3 — AI gateway and consent
- Provider adapters, local/cloud processing labels, per-task consent, usage metering and budget caps.
- Model outputs carry evidence references and distinguish supported findings from inference.

### M4 — Paid launch
- Payment integration, signed webhook verification, plans/entitlements, receipts and cancellation flow.
- Admin support tools, privacy policy, terms, refund policy and incident response runbook.
- Security review and restore/deletion drills before accepting customer documents.

### M5 — Own model
- Opt-in dataset pipeline, licensing/PII checks, evaluation suite, fine-tuning tracking and rollback.
- Never train directly on the entire document store.

## Non-negotiable launch checklist
- [ ] Authentication and server-side authorization on every private route
- [ ] Tenant isolation tests and database constraints
- [ ] Private encrypted storage and signed URLs
- [ ] Explicit cloud-processing consent and provider disclosure
- [ ] Export, deletion, retention and backup expiry
- [ ] Prompt/document redaction from logs
- [ ] Rate limits, quotas, usage metering and spend caps
- [ ] Payment webhook verification and entitlement enforcement
- [ ] Security review, dependency scanning and incident response
- [ ] CI green on the exact release commit

Until applicable gates pass, describe ShodhSetu as a research prototype/beta, not a fully private paid SaaS.
