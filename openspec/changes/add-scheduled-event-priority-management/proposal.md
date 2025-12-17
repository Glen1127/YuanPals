# Change: ScheduledEvent conflict handling and dynamic priorities

## Why
As fact extraction auto-creates ScheduledEvents, users can trigger multiple reminders in short windows. Without conflict handling, the system may spam proactive messages and fail to respect urgency or confidence.

## What Changes
- Add a cool-down so each user triggers at most one `PRECISION_CARE` reminder within a rolling 4-hour window.
- Introduce priority weighting based on UserFact confidence; higher-confidence events outrank lower-confidence ones when scheduling.
- Merge simultaneous events: when multiple events share a similar `triggerAt`, generate a combined LLM message instead of multiple pushes.

## Impact
- Affected specs: backend (scheduler/priorities)
- Affected code: `backend/engines/scheduler_engine.py` (filtering, aggregation, priority sort), `backend/prisma/schema.prisma` (optional new fields, e.g., priority/cooldown markers), LLM prompt for merged messages.
