## 1. Data model (optional)
- [ ] 1.1 If needed, extend `ScheduledEvent` with `priority` (int) and/or `cooldownKey` to track recent sends; add migration.

## 2. Scheduler logic
- [ ] 2.1 In `scheduler_engine.py`, enforce per-user cool-down: skip `PRECISION_CARE` if a send happened within the last 4 hours.
- [ ] 2.2 Sort pending events by priority (derived from UserFact confidence or stored `priority`), process highest first.
- [ ] 2.3 Detect near-simultaneous events (e.g., same 30–60 minute window) and merge into one combined LLM prompt/output.

## 3. Delivery behavior
- [ ] 3.1 Ensure merged messages are clearly phrased and reference all merged contexts.
- [ ] 3.2 Mark all involved events processed after sending one merged push.

## 4. Validation
- [ ] 4.1 Add tests/manual checks: cool-down suppresses duplicate sends; higher-priority events win; simultaneous events merge into one message; all merged events marked processed.
- [ ] 4.2 Run `openspec validate add-scheduled-event-priority-management --strict` and fix issues.
