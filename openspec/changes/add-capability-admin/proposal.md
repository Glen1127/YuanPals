# Change: Admin-configurable capability matrix

## Why
Capabilities (pure chat, memory, fate, worldline) are currently wired in code/resolvers. We need DB-backed overrides and an admin UI to configure per scope (global/plan/user/role) for commercial plans and ops control.

## What Changes
- Add plan/user-plan models and capability overrides table.
- Update capability resolver to read overrides with priority.
- Expose admin APIs for defs/overrides/resolve and a frontend page to edit.

## Impact
- Affected specs: backend capability/config
- Affected code: schema.prisma, capability_resolver, admin APIs, frontend admin page.
