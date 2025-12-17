# Archive: Scheduler v2 Conflict Management

- Summary: Added per-user cooldown (4h) and in-memory locking to prevent duplicate proactive pushes; pending events are ordered and processed with role checks.
- Status: Completed and archived.
- Notes: Cooldown is hardcoded to 4 hours; consider redis-backed locks for multi-instance deployments.
