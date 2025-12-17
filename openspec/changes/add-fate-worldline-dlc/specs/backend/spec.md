## ADDED Requirements
### Requirement: DLC-gated fate/worldline
The chat flow SHALL gate fate and worldline modules via feature flags, defaulting to off in pure mode.

#### Scenario: Pure chat without DLC
- **WHEN** fate/worldline DLC flags are false
- **THEN** chat skips fate/worldline pre/post hooks and behaves like current pure chat.

#### Scenario: Full DLC on
- **WHEN** fate/worldline DLC flags are true
- **THEN** the chat flow executes fate/worldline hooks so behavior matches current full mode.

### Requirement: Chat pipeline orchestration
The backend SHALL orchestrate chat via a pipeline with pre/core/post hooks, without rewriting fate/worldline engines.

#### Scenario: Fate hook adds tone
- **WHEN** fate DLC is enabled
- **THEN** the pipeline pre-hook adds a fate-derived tone block to the system prompt without replacing persona/OOC content.

#### Scenario: Worldline pre/post hooks
- **WHEN** worldline DLC is enabled
- **THEN** the pipeline pre-hook decides whether to progress worldline, and the post-hook commits progression/events; when disabled, no worldline calls occur.

### Requirement: Admin flag console and UI behavior
The system SHALL expose feature flags (pure, lite memory, memos, fate/worldline DLC) via admin UI, and frontend SHALL hide or skip disabled DLC behaviors.

#### Scenario: UI adapts to disabled DLC
- **WHEN** fate/worldline DLC flags are false
- **THEN** frontend onboarding/chat does not require fate inputs or show worldline UI elements; enabling flags restores current full behavior.
