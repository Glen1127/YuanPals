## 1. Reliability improvements
- [x] 1.1 Add retry/backoff for MemOS add/search with 4xx short-circuit and sane timeouts.
- [x] 1.2 Ensure role/user metadata + doc_path are always attached to add calls; scope search queries by role.

## 2. Fallbacks and observability
- [x] 2.1 Keep add asynchronous and non-blocking; ensure search failures fall back to local cache without delaying reply.
- [x] 2.2 Add lightweight logging/metrics hooks for MemOS errors (status, body) to aid diagnosis.

## 3. Validation
- [x] 3.1 Update spec delta under memory/memos_integration and sanity-check formatting.
