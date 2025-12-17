## ADDED Requirements
### Requirement: Scheduler isolation and timing
The scheduler SHALL run time-sensitive jobs in a dedicated executor with consistent UTC timing to avoid blocking and misfires.

#### Scenario: Dedicated executor for high-latency tasks
- **WHEN** proactive reminder jobs run
- **THEN** they execute in a dedicated AsyncIO/thread executor (not the main event loop) with coalescing and misfire grace configured to prevent missed runs.

#### Scenario: UTC-normalized scheduling
- **WHEN** comparing or scheduling `triggerAt` times
- **THEN** the system uses timezone-aware UTC datetimes so cooldowns and misfire calculations are correct.

#### Scenario: Bounded workload to avoid overruns
- **WHEN** processing pending events each tick
- **THEN** the scheduler batches work (limited take per run) and applies timeouts to long-running calls so the job finishes within its interval without triggering misfires; batch size may be reduced and interval increased to keep within time budget.
