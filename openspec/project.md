# Project Context

## Purpose
YuanPals is an AI destiny companion that blends BaZi/five-element analysis, roleplay chat, and interactive storylines. It delivers daily fate insights, generates narrative cards (gacha/story), and deepens bonds through LLM-driven conversations and long-term memory.

## Tech Stack
- Frontend: Next.js 16 (App Router) with React 19, TypeScript, Tailwind CSS v4, motion animations, lucide-react icons, next-intl for i18n, next-themes, sonner toasts.
- Backend: Python Quart (async) served by Hypercorn, Prisma Python client to PostgreSQL, AsyncOpenAI LLM calls (configurable model/base URL), edge-tts for voice synthesis, quart-cors for open API access.
- Data: PostgreSQL schema managed via Prisma (users, roles, worldline progress, messages, vault memories, cards, user facts, scheduled events).
- Tooling/ops: ESLint (Next core web vitals), docker-compose for local services, deploy scripts for remote hosts.

## Project Conventions

### Code Style
- TypeScript + ESLint defaults from Next; prefer functional React components, Tailwind utility classes, and motion-based micro-interactions.
- Python services use async/await with type hints, Quart blueprints per domain, and engine classes (fate, worldline, gacha, llm, voice) to isolate business logic from routes.
- Prisma models are the single source of truth for DB structure; keep field names camelCase to match generated clients.

### Architecture Patterns
- API-first layering: `routes/*` handle transport and delegate to `engines/*`; engines encapsulate domain logic and data access via Prisma.
- LLM integration centralized in `engines/llm_engine.py` (system prompts, fact extraction, emotion analysis); voice synthesis centralized in `voice_engine.py` writing to `/static`.
- Frontend uses the Next.js App Router with colocated UI under `src/app`, shared UI primitives under `src/components/ui`, and theme/i18n wrappers in layout.

### Testing Strategy
- No automated tests are present; rely on manual QA and targeted verification. Add unit/integration coverage for new engines, schedulers, and API routes when implementing features.

### Git Workflow
- Not formally documented; default to feature branches with PRs tied to OpenSpec change proposals. Do not begin implementation work until the proposal is approved.

## Domain Context
- Core pillars: BaZi/five-element fate calculation, worldline progression events, gacha-style narrative cards, and LLM-powered bonding chat with long/short-term memory.
- FateEngine computes eight characters and daily fate weather; WorldlineEngine advances story routes and creates story cards; GachaEngine consumes spirit stones to mint narrative shards; LLMEngine crafts in-character replies and extracts user facts/emotions; VoiceEngine generates Edge-TTS audio.
- User economy uses spirit stones, elements, and bond scores; content often mixes Mandarin/English copy.

## Important Constraints
- OpenSpec governs all new features/breaking changes—draft and validate proposals before coding.
- Backend requires env vars (`DATABASE_URL`, `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `LLM_MODEL_NAME`); `/static` must exist for generated assets.
- CORS is wide open for now; harden before production exposure.

## External Dependencies
- OpenAI/DeepSeek-compatible chat completions API via AsyncOpenAI.
- Edge TTS cloud voices (no API key required).
- PostgreSQL (via Prisma) for persistence.
- Next-intl locale messages and themes for frontend rendering.
