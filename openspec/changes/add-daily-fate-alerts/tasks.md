## 1. Backend
- [ ] 1.1 Add a scheduled job that computes the daily fate weather once per day and enqueues a DAILY_FATE event per user.
- [ ] 1.2 Persist the generated element/advice on ScheduledEvent (or a dedicated card) with a seen/read flag to prevent duplicate pushes.
- [ ] 1.3 Add an API endpoint to fetch the latest alert and mark it as seen; include safe empty-state responses.

## 2. Frontend
- [ ] 2.1 Fetch and display the latest daily fate alert on the dashboard (banner or toast) with element/advice visuals.
- [ ] 2.2 Handle seen-state UX (don't spam toasts) and fallback UI when no alert is available.

## 3. Validation
- [ ] 3.1 Add coverage or a manual checklist for scheduler, API, and UI flows (includes rate/duplicate guardrails).
- [ ] 3.2 Run `openspec validate add-daily-fate-alerts --strict` and resolve any issues.
