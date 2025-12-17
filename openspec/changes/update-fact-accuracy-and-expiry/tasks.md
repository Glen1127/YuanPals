## 1. LLM Extraction
- [ ] 1.1 Extend `extract_facts` to emit `trigger_at`, `confidence`, and a `negated` flag for user statements that revoke a fact.
- [ ] 1.2 Add parsing cases for time-bound intents so expired items can be marked later.

## 2. Chat Persistence
- [ ] 2.1 On ingest, upsert facts: increment confidence when content matches existing; decrement or delete when negated.
- [ ] 2.2 When `trigger_at` exists, create/refresh `ScheduledEvent` only if confidence is above a threshold and the time is future.

## 3. Scheduler Hygiene
- [ ] 3.1 Add a cleanup job to mark time-bound facts as expired when `trigger_at` has passed and optionally clear related scheduled events.
- [ ] 3.2 Ensure processed/expired facts do not re-seed new events.

## 4. Validation
- [ ] 4.1 Run `openspec validate update-fact-accuracy-and-expiry --strict` and resolve issues.
- [ ] 4.2 Manual checks: repeated fact boosts confidence; negation lowers/removes; past-due facts stop triggering reminders.
