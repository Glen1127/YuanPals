## ADDED Requirements
### Requirement: Capability overrides with scoped priority
The backend SHALL store capability overrides with scopes GLOBAL, PLAN, USER, ROLE and resolve them with priority GLOBAL < PLAN < USER < ROLE.

#### Scenario: Resolve capability set
- **WHEN** capability overrides exist at multiple scopes
- **THEN** the resolver applies them in order, enabled adds the capability, disabled removes it, and dependencies are enforced (e.g., `memory.memos` implies `memory.lite`, `worldline.hard` implies `worldline.soft`).

### Requirement: Admin capability APIs
Admin APIs SHALL expose capability definitions, overrides CRUD, plan binding, and resolved capability view with token protection.

#### Scenario: Token-protected admin endpoints
- **WHEN** requests lack or have an invalid `X-Admin-Token`
- **THEN** admin capability endpoints return 401.

### Requirement: Admin UI for capabilities
The frontend SHALL provide an admin page to view capability defs, edit overrides by scope (GLOBAL/PLAN/USER/ROLE), and display resolved capabilities for user/role scopes.

#### Scenario: Edit overrides via UI
- **WHEN** an admin selects a scope and toggles capabilities
- **THEN** overrides are upserted, persisted, and subsequent resolves reflect the changes without restarting services.
