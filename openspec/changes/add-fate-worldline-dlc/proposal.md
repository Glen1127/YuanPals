# Change: DLC-ize fate/worldline via chat pipeline

## Why
Fate and worldline currently participate implicitly in chat, blurring pure vs. gameplay modes and raising cost/complexity. We need them as DLC-style, flag-gated modules without rewriting existing engines.

## What Changes
- Add a thin chat pipeline to orchestrate pre/core/post hooks.
- Gate fate/worldline via feature flags (off by default in pure mode).
- Integrate fate as a pre-hook “tone/atmosphere” prompt block; integrate worldline as pre-intent + post-commit.
- Keep existing engines unchanged; preserve current behavior when DLC flags are on.

## Impact
- Affected specs: backend (chat pipeline, feature flags)
- Affected code: backend/config/feature_flags.py, backend/engines/chat_pipeline.py, backend/engines/llm_engine.py (wiring only)
