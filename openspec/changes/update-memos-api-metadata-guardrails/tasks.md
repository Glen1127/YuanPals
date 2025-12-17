## 1. Implementation
- [ ] Extend request models to carry metadata/scene_data and search filters.
- [ ] Enforce metadata validation in /product/add; persist doc_path/metadata to memories.
- [ ] Add filtered search over role_id/worldline_id/doc_path; return metadata/doc_path.
- [ ] Ensure metadata persists to vector payload and graph; add inspect endpoint to fetch payload by mem_id.

## 2. Verification
- [ ] curl /product/add with missing metadata gets 4xx; with metadata returns 200.
- [ ] curl /product/search with filters returns only matching metadata and includes doc_path.
- [ ] /product/inspect returns payload/vector for a known mem_id.
- [ ] Smoke test add/search end-to-end after restart.
