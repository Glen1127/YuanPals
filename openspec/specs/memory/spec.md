## Purpose
Describe how memory confidence/decay and time-bound expiry govern fact lifecycle to avoid stale or incorrect behavior.

## Requirements
### Requirement: Memory confidence decay
The system SHALL manage user facts with confidence scoring that decays or is reduced when contradicted, preventing stale or incorrect memories from driving behavior.

#### Scenario: Reaffirmed fact strengthens
- **WHEN** a newly extracted fact matches an existing fact for the user
- **THEN** the system increments its confidence score (up to a defined ceiling) instead of creating duplicates.

#### Scenario: Contradiction weakens or replaces
- **WHEN** the user explicitly negates or contradicts a stored fact
- **THEN** the system reduces confidence and, if below a minimum threshold, archives or replaces the fact to reflect the latest stance.

#### Scenario: Time-bound decay
- **WHEN** a fact linked to a past `trigger_at` is reached or passes
- **THEN** the system marks it expired/ignored so it no longer seeds proactive reminders or scheduled events.
