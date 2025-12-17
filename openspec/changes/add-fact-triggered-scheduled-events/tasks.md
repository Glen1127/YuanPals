## 1. Fact Parsing
- [ ] 1.1 Update `llm_engine.extract_facts` output schema to include optional `trigger_at` (ISO timestamp) when a future time is detected.
- [ ] 1.2 Add unit/manual prompts to validate time parsing for phrases like “明天早上九點”, “下週三下午”, “今晚八點”.

## 2. Chat Interceptor
- [ ] 2.1 In `chat.py`, capture extracted facts and, when `trigger_at` exists, create a `ScheduledEvent` (`PENDING`) with `triggerAt` and `context` sourced from the user message.
- [ ] 2.2 Add dedupe guard: avoid creating duplicate events for the same user + triggerAt + context within a short window.

## 3. Validation
- [ ] 3.1 Run `openspec validate add-fact-triggered-scheduled-events --strict` and fix issues.
- [ ] 3.2 Sanity-check scheduler consumption path to ensure newly created events flow into the proactive reminder job.
