## ADDED Requirements
### Requirement: MemOS persona-scoped writes
MemOS add requests SHALL include role and user context to keep memories isolated per persona.

#### Scenario: Role/user metadata included
- **WHEN** the backend sends `/product/add`
- **THEN** it attaches role id/name/source/element, user id/nickname, and a role-scoped `doc_path` so MemOS can group memories by persona.

#### Scenario: Minimal add payload per turn
- **WHEN** a chat turn finishes
- **THEN** only the latest message (plus persona system message) is sent to `/product/add` to reduce load, while LLM still uses the last 10 chat turns locally.

### Requirement: MemOS resilient calls and fallbacks
MemOS calls SHALL be resilient to transient failures and avoid blocking chat responses.

#### Scenario: Add retries with timeout
- **WHEN** `/product/add` fails with timeout or 5xx
- **THEN** the backend retries with bounded attempts and backoff; 4xx errors are not retried.

#### Scenario: Search retries and fallback
- **WHEN** `/product/search` times out or returns 5xx
- **THEN** the backend retries with backoff; on continued failure it returns the chat reply using local cached facts/emotions and persona metadata without delaying the user response.
