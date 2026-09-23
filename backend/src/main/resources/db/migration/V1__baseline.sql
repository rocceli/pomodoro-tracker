-- Baseline schema for the Pomodoro Tracker.
--
-- Flyway owns the schema; Hibernate is set to `validate` so a mapping that drifts away from these
-- tables fails at startup rather than silently altering them.

CREATE TABLE app_user (
    id            BIGSERIAL PRIMARY KEY,
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    display_name  VARCHAR(64)  NOT NULL,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT app_user_email_unique UNIQUE ( email )
);

CREATE TABLE pomodoro_session (
    id                       BIGSERIAL PRIMARY KEY,
    user_id                  BIGINT      NOT NULL,
    type                     VARCHAR(16) NOT NULL,
    status                   VARCHAR(16) NOT NULL,
    planned_duration_seconds INTEGER     NOT NULL,
    started_at               TIMESTAMP WITH TIME ZONE NOT NULL,
    ended_at                 TIMESTAMP WITH TIME ZONE,
    created_at               TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at               TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT pomodoro_session_fk_user
        FOREIGN KEY ( user_id ) REFERENCES app_user ( id ) ON DELETE CASCADE,

    CONSTRAINT pomodoro_session_type_allowed
        CHECK ( type IN ( 'WORK', 'SHORT_BREAK', 'LONG_BREAK' ) ),

    CONSTRAINT pomodoro_session_status_allowed
        CHECK ( status IN ( 'ACTIVE', 'COMPLETED', 'ABANDONED' ) ),

    -- A finished session always has an end, a running one never does. The service sets both
    -- fields together, and this is what stops a bug from persisting a half finished row.
    CONSTRAINT pomodoro_session_ended_at_matches_status
        CHECK ( ( status = 'ACTIVE' AND ended_at IS NULL )
             OR ( status <> 'ACTIVE' AND ended_at IS NOT NULL ) ),

    CONSTRAINT pomodoro_session_ends_after_it_starts
        CHECK ( ended_at IS NULL OR ended_at >= started_at )
);

-- Every analytics query filters by user and groups by day, reading started_at newest first.
CREATE INDEX pomodoro_session_user_started_at_idx
    ON pomodoro_session ( user_id, started_at DESC );

-- At most one running session per user. A partial unique index expresses that without a trigger,
-- so a double click on Start can never open two timers.
CREATE UNIQUE INDEX pomodoro_session_one_active_per_user_idx
    ON pomodoro_session ( user_id ) WHERE status = 'ACTIVE';
