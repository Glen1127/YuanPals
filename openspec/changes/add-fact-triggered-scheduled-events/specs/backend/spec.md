## ADDED Requirements
### Requirement: Fact-derived scheduled reminders
The backend SHALL convert detected future time expressions in chat facts into `ScheduledEvent` entries.

#### Scenario: Structured JSON extraction
- **WHEN** fact extraction runs
- **THEN** it uses a JSON response contract that includes `trigger_at` (ISO string), `content`, `category`, and `confidence` so scheduling can parse safely.

#### Scenario: Future time detected in chat
- **WHEN** fact extraction returns a fact with a `trigger_at` timestamp in the future
- **THEN** the chat backend creates a `ScheduledEvent` for that user with `triggerAt` set to the parsed time, `context` describing the user’s intent, and status `PENDING`.

#### Scenario: Duplicate prevention
- **WHEN** an identical user + `triggerAt` + `context` event already exists in a pending state
- **THEN** the system SHALL NOT create a duplicate entry.

#### Scenario: No time detected
- **WHEN** facts contain no `trigger_at`
- **THEN** no scheduled event is created.
