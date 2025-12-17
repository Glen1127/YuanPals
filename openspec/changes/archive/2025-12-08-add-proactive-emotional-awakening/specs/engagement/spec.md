## ADDED Requirements
### Requirement: Proactive Emotional Awakening
The system SHALL proactively send supportive messages for upcoming user life events recorded in ScheduledEvent.

#### Scenario: Event detected and messaged
- **WHEN** a scheduled job finds a `PENDING` ScheduledEvent within the next 24 hours
- **THEN** it generates a personalized, in-character support line using role context and user facts, saves it as an AI message, marks the event as processed, and pushes it to the frontend via SSE.

#### Scenario: No upcoming events
- **WHEN** no qualifying events are found during a poll
- **THEN** the job performs no pushes and leaves event statuses unchanged.

#### Scenario: Duplicate prevention
- **WHEN** an event has already been marked processed or was sent previously
- **THEN** the scheduler SHALL NOT send another message for the same event.
