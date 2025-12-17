## 1. Models
- [x] 1.1 Add Plan/UserPlan/CapabilityOverride models with unique scopeType+scopeId+capabilityKey.

## 2. Resolver
- [x] 2.1 Update capability resolver to merge overrides by priority (GLOBAL<PLAN<USER<ROLE) with dependencies.

## 3. Admin API/UI
- [x] 3.1 Add admin routes for defs/overrides/resolve and plan binding (token-protected).
- [x] 3.2 Add admin frontend page to view/edit overrides and resolved capability set.

## 4. Docs/Validation
- [x] 4.1 Add admin capabilities doc; update OpenSpec; run prisma migrate/generate.
