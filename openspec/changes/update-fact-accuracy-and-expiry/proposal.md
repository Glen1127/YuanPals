# Change: Improve fact accuracy and expiry

## Why
User facts are permanent once stored, so outdated or incorrect items linger (e.g., a finished interview). We need lifecycle rules to keep facts current and trustworthy.

## What Changes
- Boost confidence for repeated/consistent facts and reduce/remove facts when the user negates them.
- Auto-expire time-bound facts whose `trigger_at` is in the past to avoid stale reminders.
- Keep fact ingestion aligned with scheduling: only active, confident facts should create or sustain scheduled events.

## Impact
- Affected specs: backend (fact lifecycle)
- Affected code: `backend/engines/llm_engine.py` (extraction with confidence/negation), `backend/routes/chat.py` (store/update/dedupe), `backend/engines/scheduler_engine.py` (expiry/cleanup pass).
