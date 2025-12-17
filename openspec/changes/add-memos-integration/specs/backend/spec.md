## ADDED Requirements
### Requirement: MemOS-backed memory gateway
The backend SHALL delegate memory extraction and recall (emotions, facts/preferences, trigger_at events) to MemOS and use its structured responses.

#### Scenario: Chat extraction via MemOS
- **WHEN** a chat message arrives
- **THEN** the backend calls MemOS to extract emotions, facts (with confidence and optional `trigger_at`), stores results locally as needed, and uses MemOS output to create any scheduled events.

#### Scenario: Scheduler/worldline context from MemOS
- **WHEN** scheduler reminders or worldline branching need user memory
- **THEN** the backend fetches recall/context from MemOS instead of re-deriving from local messages, and applies local cooldown/merge rules on top.

## MODIFIED Requirements
### Requirement: Degradation handling
The backend SHALL tolerate MemOS outages/errors and still return in-character replies.

#### Scenario: MemOS fails on chat add/search
- **WHEN** MemOS add/search returns errors or times out
- **THEN** the backend still returns the chat reply, and builds the system prompt with cached local facts/emotion snapshots plus role metadata (name, source work, personality, speech style) to reduce OOC, and logs the MemOS failure.

#### Scenario: MemOS fails on extraction/scheduler
- **WHEN** MemOS is unavailable during extraction or scheduler recall
- **THEN** the backend skips the extraction/reminder for that turn, logs the failure for retry/monitoring, and does not block other chat interactions.

## ADDED Requirements
### Requirement: Non-blocking MemOS integration
MemOS calls (add/search) SHALL NOT block the main chat response pipeline.

#### Scenario: Async write path
- **WHEN** a chat turn is processed
- **THEN** MemOS `/product/add` executes asynchronously with bounded timeout/retry, and chat replies are sent even if the write fails.

#### Scenario: Non-blocking recall
- **WHEN** the system builds a prompt with memories
- **THEN** MemOS `/product/search` is attempted with a short timeout; on failure or timeout, local cached facts/emotions and role metadata are used instead, without delaying the reply.

### Requirement: MemOS feature toggle
The backend SHALL provide a runtime-configurable switch to disable MemOS gracefully.

#### Scenario: MemOS disabled
- **WHEN** the MemOS feature flag is off (via env/config)
- **THEN** the backend skips MemOS add/search calls, uses local cached facts/emotions and role metadata for prompts, and scheduler/worldline jobs skip MemOS recall without errors.

#### Scenario: Admin updates MemOS toggle without restart
- **WHEN** an authorized admin updates the MemOS feature flag via backend API/UI
- **THEN** the new value is persisted (DB or equivalent), takes effect at runtime without service restart, and subsequent chat/scheduler logic reflects the updated state.
