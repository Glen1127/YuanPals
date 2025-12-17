# Change: Scheduler isolation and performance stability

## Why
APScheduler jobs are missing run times because long-running tasks (e.g., LLM calls) block the main event loop. Proactive reminders must fire on time to maintain trust and reduce spamming retry cycles.

## What Changes
- Configure APScheduler with a dedicated executor for high-latency tasks (e.g., AsyncIOExecutor or a separate thread pool) instead of sharing the main loop.
- Enforce a consistent timezone (UTC) across all scheduler jobs and date parsing to avoid drift and misfire calculations.
- Add coalescing/misfire grace defaults and per-user locks to prevent overlapping runs and duplicate pushes.

## Impact
- Affected specs: backend (scheduler runtime behavior)
- Affected code: `backend/engines/scheduler_engine.py` (executor config, timezone), environment/scheduler configuration if needed.
