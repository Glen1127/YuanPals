# API

## Purpose
Define API endpoints for chat streaming and user-facing emotion distribution data used by the frontend.

## Requirements
### Requirement: Chat Event Stream
The system SHALL provide a SSE endpoint `/api/chat/events` that streams new chat-related events to the client.

#### Scenario: Scheduler-triggered message
- **WHEN** a backend scheduler job produces a proactive AI message
- **THEN** the SSE stream sends an event with `type: "new_message"` containing the message payload so the chat UI can render it in real time.

#### Scenario: Story or drift updates
- **WHEN** story progression or drift updates occur
- **THEN** the SSE stream sends `type: "story_event"` or `type: "drift_update"` payloads for the client to handle.

### Requirement: Emotion distribution API
The system SHALL expose `/api/user/emotions` for frontend emotion charts.

#### Scenario: Emotion aggregation
- **WHEN** the client requests `/api/user/emotions`
- **THEN** the API returns a JSON object with emotion counts/percentages and recent summaries sourced from `VaultMemory`.
