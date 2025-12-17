## ADDED Requirements
### Requirement: Fact lifecycle and accuracy
The system SHALL manage user facts with confidence, negation handling, and expiry for time-bound items.

#### Scenario: Confidence accrual
- **WHEN** a newly extracted fact matches an existing fact (same user and normalized content)
- **THEN** the system increments its confidence score instead of duplicating it, and keeps a single up-to-date record.

#### Scenario: Negation reduces confidence
- **WHEN** the user explicitly negates or contradicts a stored fact
- **THEN** the system decrements the confidence and removes or archives the fact if confidence falls below a minimum threshold.

#### Scenario: Time-bound fact expiry
- **WHEN** a fact with `trigger_at` passes its time window
- **THEN** the system marks it expired (and any linked scheduled events are cancelled or ignored), preventing further proactive reminders from it.
