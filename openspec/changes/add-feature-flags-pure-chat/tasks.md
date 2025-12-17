## 1. Feature flags
- [x] 1.1 Add centralized feature flag resolver (default pure_chat on, others off).

## 2. LLM/chat path
- [x] 2.1 Add Pure Role Chat path that skips MemOS/worldline/fate; default to pure when flag on.
- [x] 2.2 Keep existing path when pure_chat is off; no behavior change.

## 3. Scheduler/worldline
- [x] 3.1 Gate scheduler/worldline invocations behind flags; skip when disabled.

## 4. Specs/validation
- [x] 4.1 Add spec delta for feature flags + pure chat; run openspec validate.

## 5. Lite→MemOS provider
- [x] 5.1 Add memory provider abstraction with Lite/MemOS switching, fallback, dual-write.
