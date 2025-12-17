## ADDED Requirements
### Requirement: ScheduledEvent conflict and priority handling
The scheduler SHALL avoid spamming and resolve simultaneous ScheduledEvents using cool-downs, priorities, and merging.

#### Scenario: Per-user cool-down
- **WHEN** a user has received a `PRECISION_CARE` message within the last 4 hours
- **THEN** subsequent pending events in that window are deferred or skipped to avoid spamming.

#### Scenario: Priority-based processing
- **WHEN** multiple pending events exist for a user
- **THEN** the scheduler processes higher-priority items first (priority derived from fact confidence or stored priority field) before lower ones.

#### Scenario: Merge simultaneous events
- **WHEN** multiple events share a similar trigger window (e.g., within 30–60 minutes)
- **THEN** the scheduler merges them into a single combined message and marks all merged events as processed after delivery.
