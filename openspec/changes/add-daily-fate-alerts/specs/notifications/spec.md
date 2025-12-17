## ADDED Requirements
### Requirement: Daily Fate Weather Alert
The system SHALL deliver one fate weather alert per user each day based on the current five-element calculation.

#### Scenario: Alert generated and stored
- **WHEN** the daily scheduler runs after local midnight
- **THEN** the backend generates the day's element and advice and saves it as a retrievable alert tied to the user.

#### Scenario: User views latest alert
- **WHEN** the user opens the app for the day
- **THEN** the client fetches the most recent daily fate alert, displays the element and advice, and marks it as seen so it is not re-shown in the same day.

#### Scenario: Empty state
- **WHEN** the user has no daily fate alert yet
- **THEN** the API returns an empty payload and the UI shows a non-intrusive placeholder without errors.
