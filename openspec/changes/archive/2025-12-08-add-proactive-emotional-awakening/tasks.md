## 1. Scheduler & Data
- [ ] 1.1 Add a scheduled job to poll `ScheduledEvent` for upcoming items (e.g., within next 24h) that are still `PENDING`.
- [ ] 1.2 Mark events as `PROCESSED` after sending to prevent duplicate pushes; handle timezones safely.

## 2. Message Generation & Delivery
- [ ] 2.1 Build a DeepSeek prompt that weaves Role context, UserFact snippets, and event type into a short supportive line.
- [ ] 2.2 Persist the AI message to `Message` with a trace to the triggering event.
- [ ] 2.3 Push the message via SSE `broadcast_to_user` so the frontend receives it in real time.

## 3. Validation
- [ ] 3.1 Add manual/auto checks for: no upcoming events → no push; processed events not re-sent; message contains event context.
- [ ] 3.2 Run `openspec validate add-proactive-emotional-awakening --strict` and fix issues.
