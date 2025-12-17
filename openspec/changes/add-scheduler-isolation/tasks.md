## 1. Scheduler Configuration
- [ ] 1.1 Configure APScheduler with an AsyncIO or dedicated thread executor for high-latency work; set `job_defaults` (coalesce, misfire_grace_time, max_instances).
- [ ] 1.2 Ensure scheduler uses UTC consistently; normalize `triggerAt` comparisons to timezone-aware UTC datetimes.

## 2. Runtime Isolation
- [ ] 2.1 Offload LLM/DB-heavy portions to the dedicated executor or a bounded thread pool to avoid blocking the main loop.
- [ ] 2.2 Add instrumentation (duration logging) to detect slow jobs and tune intervals accordingly.

## 3. Validation
- [ ] 3.1 Simulate pending events with slow LLM calls and verify no missed runs (coalesced or executed by executor).
- [ ] 3.2 Run `openspec validate add-scheduler-isolation --strict` and fix issues.
