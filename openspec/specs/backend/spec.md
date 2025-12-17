# Backend

## Purpose
Document backend behavior for scheduled pushes, cooldown/backoff, and emotion/weather functionality.

## Requirements
### Requirement: Scheduled Event Pushes
The backend SHALL push proactive messages based on `ScheduledEvent` records and mark them processed to avoid duplicates.

#### Scenario: Due event triggers proactive message
- **WHEN** the scheduler finds a `PENDING` `ScheduledEvent` whose `triggerAt` is in the past or now
- **THEN** it generates an in-character support message using the event `context`, saves it as an AI message, marks the event `PROCESSED`, and emits a SSE `new_message` to the user.

#### Scenario: No qualifying events
- **WHEN** no `ScheduledEvent` meets the pending-and-due criteria during a scan
- **THEN** the scheduler performs no writes or pushes.

### Requirement: Cooldown and backoff
The scheduler SHALL enforce a per-user proactive push cooldown to avoid spamming, with a default window of 4 hours and support for backoff.

#### Scenario: Cooldown blocks repeated pushes
- **WHEN** the last `PRECISION_CARE` was processed within the past 4 hours
- **THEN** the scheduler defers or skips new proactive pushes for that user during this window.

#### Scenario: Backoff honored
- **WHEN** multiple events compete during the cooldown window
- **THEN** the system applies the hardcoded 4-hour cooldown (or configured backoff) before attempting the next push.

### Requirement: Story gating for chat
The system SHALL block new chat messages while a story event is pending user choice to keep narrative and dialogue serialized.

#### Scenario: Story pending blocks chat
- **WHEN** a story event is sent and awaiting user selection
- **THEN** subsequent chat send attempts are rejected until a choice is made and the pending state is cleared.
