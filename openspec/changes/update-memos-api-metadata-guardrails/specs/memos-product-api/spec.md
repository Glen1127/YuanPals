## ADDED Requirements

### Requirement: Add API must carry role/worldline metadata
The system SHALL require `/product/add` requests to include metadata with `role_id`, `role_name`, `role_source`, `worldline_id`, and `doc_path` (body `doc_path` or `metadata.doc_path`), and persist these fields into stored memories (vector payload and graph metadata). Requests missing required metadata MUST return 4xx.

#### Scenario: Reject when metadata missing
- **WHEN** client calls `/product/add` without one of `role_id`, `role_name`, `role_source`, `worldline_id`, or without `doc_path`
- **THEN** the API responds with 4xx and an error message indicating missing metadata.

#### Scenario: Persist metadata on add
- **WHEN** client calls `/product/add` with required metadata
- **THEN** stored memories include the provided role/worldline/doc_path metadata in vector payload and graph node properties.

### Requirement: Search filter by role/worldline/doc
The system SHALL allow `/product/search` to accept optional filters `role_id`, `worldline_id`, `doc_path`; after vector recall results MUST be filtered/re-ranked by these fields and returned results MUST include doc_path/metadata.

#### Scenario: Filter search results
- **WHEN** client searches with `role_id` and `worldline_id`
- **THEN** only memories whose metadata match both fields are returned, and each result includes its metadata/doc_path.

### Requirement: Inspect stored memory
The system SHALL expose an inspect/debug endpoint that, given `mem_id` (and optional `user_id`/`mem_cube_id`), returns stored payload/metadata/vector for sampling verification.

#### Scenario: Inspect existing memory
- **WHEN** client calls `/product/inspect` with a valid mem_id
- **THEN** the API returns payload/metadata/vector for that memory; otherwise returns 4xx if not found.
