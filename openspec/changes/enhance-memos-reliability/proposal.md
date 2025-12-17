# Change: Enhance MemOS reliability and persona fidelity

## Why
MemOS calls have occasionally failed (e.g., scene_data empty, 404) and role/persona context can still drift. We need clearer resilience and metadata guarantees to keep chat/worldline stable when MemOS jitters.

## What Changes
- Add retry/backoff and timeout/4xx handling for MemOS add/search calls.
- Carry role/user metadata consistently (doc_path and metadata) when writing memories, and scope searches by role.
- Improve fallbacks and observability for MemOS failures.

## Impact
- Affected specs: memory/memos_integration
- Affected code: backend/engines/memos_client.py, backend/engines/llm_engine.py
