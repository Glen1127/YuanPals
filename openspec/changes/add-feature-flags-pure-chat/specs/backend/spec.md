## ADDED Requirements
### Requirement: Feature-flagged chat capabilities
The backend SHALL resolve feature flags per user/role to determine which capabilities run for a chat.

#### Scenario: Pure Role Chat enabled
- **WHEN** `pure_chat` is true for a user/role
- **THEN** the chat flow skips MemOS/worldline/fate/scheduler side effects and only runs persona + local LLM reply.

#### Scenario: Full chat fallback
- **WHEN** `pure_chat` is false
- **THEN** the existing chat flow (including MemOS/worldline/fate as currently implemented) executes unchanged.

### Requirement: Lite memory for pure chat
The backend SHALL provide a lightweight local memory (facts/emotions) when pure chat is enabled, without extra LLM calls.

#### Scenario: Pure chat logs lite memory
- **WHEN** a pure chat turn occurs with `enable_lite_memory` true
- **THEN** the backend logs emotion/fact candidates via rules, and injects a brief summary into the system prompt (no original quotes, capped length), without additional LLM invocations.

### Requirement: MemOS vs Lite provider switching
The backend SHALL switch between Lite memory and MemOS via feature flags and fall back to Lite on MemOS failure.

#### Scenario: MemOS enabled with fallback
- **WHEN** memos flags (enable/search/add) are on
- **THEN** each chat turn issues at most one add and one search to MemOS with configured timeout; on errors/timeouts and when fallback is enabled, the system uses Lite memory summaries instead, optionally dual-writing Lite alongside MemOS.

### Requirement: Feature-flagged scheduler/worldline
Scheduler/worldline side effects SHALL be gated by feature flags.

#### Scenario: Scheduler/worldline disabled
- **WHEN** scheduler/worldline flags are false
- **THEN** the backend skips corresponding jobs/invocations without errors; enabling them restores current behavior.

### Requirement: Admin flag console and UI behavior
The system SHALL expose feature flags via admin UI and align frontend behavior with enabled capabilities.

#### Scenario: Frontend hides disabled capabilities
- **WHEN** PURE_CHAT is enabled or worldline/fate are disabled
- **THEN** onboarding/chat UIs only ask for minimal role info (name/source/personality) and hide worldline/fate visual elements; backend accepts missing fate fields in pure mode.
