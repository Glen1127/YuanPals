# Change: Add feature flags and Pure Role Chat mode

## Why
We need a minimal “pure role chat” path that excludes MemOS/worldline/fate/scheduler, and a feature flag resolver to toggle these capabilities without invasive rewrites.

## What Changes
- Introduce centralized feature flag resolver (per user/role).
- Add Pure Role Chat path in LLM engine that skips external memory/worldline/fate.
- Gate scheduler/worldline/MemOS calls behind flags.

## Impact
- Affected specs: memory/memos_integration, scheduler
- Affected code: backend/config/feature_flags.py, backend/engines/llm_engine.py, backend/engines/scheduler_engine.py, backend/routes/chat.py
