## 1. Extraction
- [ ] 1.1 Call `llm_engine.analyze_emotion` in the chat interceptor and handle empty/invalid outputs safely.

## 2. Persistence
- [ ] 2.1 Save emotion tags/summary into `VaultMemory` per message (include userId, summary, tags).
- [ ] 2.2 Avoid duplicate spam: coalesce identical tag sets within a short window if needed.

## 3. API
- [ ] 3.1 Add `/api/user/emotions` to aggregate emotion counts/percentages from `VaultMemory` and return recent summaries.
- [ ] 3.2 Add simple caching or ordering to avoid heavy scans.

## 4. Validation
- [ ] 4.1 Manual/automated check: send messages with distinct emotions → tags saved → distribution API returns expected counts.
- [ ] 4.2 Run `openspec validate add-emotion-weather-visualization --strict` and fix issues.
