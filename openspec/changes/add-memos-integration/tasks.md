## 1. Client & Config
- [ ] 1.1 Add a MemOS client module with base URL/keys from env; include retries and timeouts.
- [ ] 1.2 Define request/response schemas for emotions, facts (with confidence/trigger_at), and recalls.

## 2. Chat Flow Integration
- [ ] 2.1 Replace local fact/emotion extraction with MemOS calls; map responses to local storage as needed.
- [ ] 2.2 Ensure trigger_at events from MemOS create/refresh ScheduledEvent with dedupe.

## 3. Scheduler & Worldline
- [ ] 3.1 Use MemOS memory/recall endpoints to drive scheduler reminders and worldline branching.
- [ ] 3.2 Keep cooldown/merge logic locally but source content/context from MemOS.

## 4. Validation
- [ ] 4.1 Manual/auto tests: chat triggers MemOS extraction; scheduler/worldline fetch MemOS context; fallbacks on MemOS failure.
- [ ] 4.2 Run `openspec validate add-memos-integration --strict` and fix issues.
