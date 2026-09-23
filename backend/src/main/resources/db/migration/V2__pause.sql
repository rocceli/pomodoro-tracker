-- Pausing a session.
--
-- A pause must not break the rule the rest of the schema is built on: every timestamp is written
-- by the server, and focus time is a difference between two of them. So pausing does not stop a
-- clock - it records how long the clock was ignored.
--
--   accumulated_paused_seconds  the running total of pauses that have already ended
--   paused_at                   the start of the pause that is still open, if any
--
-- Focus time is then ( ended_at - started_at ) - accumulated_paused_seconds, which is still
-- entirely server written. A browser that lies about how long it was paused changes nothing,
-- because it never gets to say.

ALTER TABLE pomodoro_session
    ADD COLUMN accumulated_paused_seconds INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN paused_at                  TIMESTAMP WITH TIME ZONE;

-- PAUSED joins ACTIVE as a status that has not finished.
ALTER TABLE pomodoro_session
    DROP CONSTRAINT pomodoro_session_status_allowed;

ALTER TABLE pomodoro_session
    ADD CONSTRAINT pomodoro_session_status_allowed
        CHECK ( status IN ( 'ACTIVE', 'PAUSED', 'COMPLETED', 'ABANDONED' ) );

-- A paused session has not ended either, so the original rule widens rather than changes shape.
ALTER TABLE pomodoro_session
    DROP CONSTRAINT pomodoro_session_ended_at_matches_status;

ALTER TABLE pomodoro_session
    ADD CONSTRAINT pomodoro_session_ended_at_matches_status
        CHECK ( ( status IN ( 'ACTIVE', 'PAUSED' ) AND ended_at IS NULL )
             OR ( status IN ( 'COMPLETED', 'ABANDONED' ) AND ended_at IS NOT NULL ) );

-- paused_at means "a pause is open right now", so it is set exactly when the status says PAUSED.
-- A row that kept a stale paused_at would quietly subtract that time from somebody's total on the
-- next resume, which is the kind of bug nobody notices until the numbers are wrong.
ALTER TABLE pomodoro_session
    ADD CONSTRAINT pomodoro_session_paused_at_matches_status
        CHECK ( ( status = 'PAUSED' AND paused_at IS NOT NULL )
             OR ( status <> 'PAUSED' AND paused_at IS NULL ) );

ALTER TABLE pomodoro_session
    ADD CONSTRAINT pomodoro_session_paused_seconds_not_negative
        CHECK ( accumulated_paused_seconds >= 0 );

-- You cannot have been paused for longer than the session lasted. Pauses are disjoint intervals
-- inside the session and each is rounded down when it is banked, so the sum is always the smaller
-- number - and if it ever is not, the arithmetic above has a bug worth failing loudly over.
ALTER TABLE pomodoro_session
    ADD CONSTRAINT pomodoro_session_paused_within_session
        CHECK ( ended_at IS NULL
             OR accumulated_paused_seconds
                    <= EXTRACT( EPOCH FROM ( ended_at - started_at ) ) );

-- A paused session is still the one session you are holding, so it takes part in the same rule:
-- pausing must not free up a slot to start a second timer in.
DROP INDEX pomodoro_session_one_active_per_user_idx;

CREATE UNIQUE INDEX pomodoro_session_one_active_per_user_idx
    ON pomodoro_session ( user_id ) WHERE status IN ( 'ACTIVE', 'PAUSED' );
