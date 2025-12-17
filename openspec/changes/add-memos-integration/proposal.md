# Change: Integrate MemOS as memory engine

## Why
Local prompts for fact/emotion extraction and scheduling logic are brittle and costly to maintain. MemOS provides a dedicated memory service for emotions, facts/preferences, trigger_at parsing, and scheduler/worldline context so YuanPals can focus on experience and delivery.

## What Changes
- Route chat-side extraction (facts, emotions, trigger_at) to MemOS instead of bespoke prompts; standardize JSON contracts.
- Use MemOS as the source for scheduler/worldline memory queries (recalls, priorities, cooldown-aware reminders).
- Centralize memory confidence/expiry in MemOS, trimming local duplication; keep local DB as a cache/edge store only.
- Add a MemOS client module with config/env wiring and error handling.

## Impact
- Affected specs: backend (memory gateway), api (integration surface)
- Affected code: `backend/engines/llm_engine.py` (delegation), `backend/routes/chat.py` (use MemOS responses), scheduler/worldline engines (pull context from MemOS), new `memos_client` integration.
