# Change: Emotion weather visualization

## Why
Emotions are extracted ad-hoc from conversations but remain hidden. Surfacing aggregated “emotion weather” gives users visible progress and deepens the bonding loop.

## What Changes
- Real-time extraction: call `llm_engine.analyze_emotion` in chat flow to capture tags/summary for each message.
- Persistence: store emotion tags in `VaultMemory` so they can be aggregated over time.
- Visualization API: add `/api/user/emotions` to return an emotion distribution (counts/percentages and recent summary) for frontend charts (radar/cloud).

## Impact
- Affected specs: backend, api (new capability)
- Affected code: `backend/engines/llm_engine.py` (analysis prompt/format), `backend/routes/chat.py` (store tags to VaultMemory), `backend/routes/user.py` (new emotions endpoint).
