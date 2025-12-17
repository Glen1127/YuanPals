## 1. Feature flags
- [x] 1.1 Add DLC flags (fate/worldline) and mode selector in resolver.

## 2. Pipeline
- [x] 2.1 Add thin chat_pipeline with pre/core/post hooks and context blocks.
- [x] 2.2 Keep fate/worldline engines unchanged; only wire via pipeline.

## 3. LLM engine wiring
- [x] 3.1 Wrap pure-chat flow with pipeline, default DLC off; behavior unchanged when DLC off.
- [ ] 3.2 Ensure DLC-on behavior matches current (full) mode.

## 4. Specs/validation
- [x] 4.1 Add spec delta for DLC flags/pipeline; validate.
