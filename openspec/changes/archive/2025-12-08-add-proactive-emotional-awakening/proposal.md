# Change: Proactive Emotional Awakening System

## Why
The AI only replies reactively today. We need it to notice upcoming user life events (e.g., interviews, exams) stored in UserFact/ScheduledEvent, reach out first, and deliver supportive, in-character nudges that increase retention and perceived care.

## What Changes
- Scan ScheduledEvent entries for soon-to-trigger items (e.g., within the next 24h) tied to user facts like interviews/exams.
- Generate a personalized support line via DeepSeek using role context and event details.
- Push the message to the frontend via SSE (`broadcast_to_user`) and persist it as an AI message with processed status to avoid duplicates.
- Add guardrails: once-per-event delivery, timezone-safe trigger windows, and graceful handling when no events exist.

## Impact
- Affected specs: engagement (new capability)
- Affected code: `backend/engines/scheduler_engine.py` (new job + processing logic), LLM prompt wiring, SSE push path in `routes/chat.py`, ScheduledEvent usage.
