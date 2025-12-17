# Change: Create scheduled events from conversational facts

## Why
UserFact extraction today only stores static facts. When users mention future times (e.g., “明天早上面試”), the system should convert those intents into actionable reminders rather than leaving them inert.

## What Changes
- Extend `llm_engine.extract_facts` to parse future time expressions and return a `trigger_at` field when applicable.
- Add backend interception in `chat.py` so messages with `trigger_at` automatically create `ScheduledEvent` records in `PENDING` state with event context.
- Ensure dedupe/guardrails so repeated mentions of the same time do not flood the scheduler.

## Impact
- Affected specs: backend (new requirement for fact-derived scheduling)
- Affected code: `backend/engines/llm_engine.py`, `backend/routes/chat.py`, Prisma `ScheduledEvent` usage.
