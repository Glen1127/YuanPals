# Change: Add daily fate weather alerts

## Why
Users currently only see fate data when they actively engage. A daily push that summarizes today's five-element weather keeps them returning and anchors the "destiny companion" promise.

## What Changes
- Add a backend scheduler that generates a DAILY_FATE alert per user using FateEngine.calculate_daily_fate and stores the message for retrieval.
- Expose an API to fetch the latest alert and mark it as seen so the frontend can show one toast/banner per day.
- Surface the alert on the dashboard with element/advice UI and graceful handling when no alert exists.
- Optional: record the generated text on a card or scheduled event for history/auditing.

## Impact
- Affected specs: notifications (new capability)
- Affected code: backend scheduler engine, scheduled events/card creation, new notifications route, frontend dashboard banner/toast, env-configured LLM/Prisma access.
