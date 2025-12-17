## ADDED Requirements
### Requirement: Emotion weather aggregation
The backend SHALL extract emotions from chat messages, persist them, and expose an aggregated “emotion weather” view.

#### Scenario: Emotions captured from chat
- **WHEN** a chat message is received
- **THEN** the system runs emotion analysis, stores standardized tags/summary into `VaultMemory`, and associates them with the user.

#### Scenario: JSON output contract
- **WHEN** emotion analysis runs
- **THEN** it requests/returns a JSON object with `tags` and `summary` keys so downstream storage and aggregation succeed.

#### Scenario: Aggregated distribution
- **WHEN** the frontend requests `/api/user/emotions`
- **THEN** the API returns an aggregation of emotion tags (counts/percentages) and recent summaries suitable for visualization.

#### Scenario: Graceful handling
- **WHEN** emotion analysis fails or returns empty
- **THEN** the system skips storage and returns a safe empty distribution without errors.
