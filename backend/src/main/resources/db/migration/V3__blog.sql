-- The blog, and the time people spend reading it.
--
-- Reading time follows the same rule as focus time: the server owns the clock. The browser never
-- says "I read for 40 seconds". It sends heartbeats while the post is on screen, and the server
-- credits the wall clock time between two of them - capped, so a laptop that slept between two
-- heartbeats earns one interval, not the night.
--
-- Every so often the server also issues an engagement check: a random token the reader has to hand
-- back by pressing a button before a deadline. While a check goes unanswered past its deadline the
-- clock stops, so a tab left open on a post does not count as reading it.

CREATE TABLE blog_post (
    id           BIGSERIAL PRIMARY KEY,
    slug         VARCHAR(128) NOT NULL,
    title        VARCHAR(200) NOT NULL,
    summary      VARCHAR(500) NOT NULL,
    body         TEXT         NOT NULL,
    author_name  VARCHAR(64)  NOT NULL,
    -- Stored rather than counted per request: the search filters on it and the reading rules
    -- derive the time a post takes to read from it.
    word_count   INTEGER      NOT NULL,
    published_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at   TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT blog_post_slug_unique UNIQUE ( slug ),
    CONSTRAINT blog_post_word_count_positive CHECK ( word_count > 0 )
);

-- The list is newest first.
CREATE INDEX blog_post_published_at_idx ON blog_post ( published_at DESC, id DESC );

CREATE TABLE reading_session (
    id                              BIGSERIAL PRIMARY KEY,
    reader_id                       BIGINT  NOT NULL,
    post_id                         BIGINT  NOT NULL,

    -- Milliseconds, so the fractions of a second between heartbeats are not thrown away.
    active_millis                   BIGINT  NOT NULL DEFAULT 0,
    max_scroll_percent              INTEGER NOT NULL DEFAULT 0,
    completed                       BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at                    TIMESTAMP WITH TIME ZONE,

    -- The clock that credits time runs from here to the next heartbeat.
    last_heartbeat_at               TIMESTAMP WITH TIME ZONE NOT NULL,

    -- Credited time since the reader last proved they were there.
    millis_since_engagement_check   BIGINT  NOT NULL DEFAULT 0,

    -- Both null unless a check is waiting for an answer.
    engagement_check_token          VARCHAR(36),
    engagement_check_issued_at      TIMESTAMP WITH TIME ZONE,

    engagement_checks_passed        INTEGER NOT NULL DEFAULT 0,
    engagement_checks_missed        INTEGER NOT NULL DEFAULT 0,

    created_at                      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at                      TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT reading_session_fk_reader
        FOREIGN KEY ( reader_id ) REFERENCES app_user ( id ) ON DELETE CASCADE,

    CONSTRAINT reading_session_fk_post
        FOREIGN KEY ( post_id ) REFERENCES blog_post ( id ) ON DELETE CASCADE,

    -- One row per reader per post. Every visit resumes it, so time adds up across visits and two
    -- tabs on the same post share one clock instead of counting double.
    CONSTRAINT reading_session_reader_post_unique UNIQUE ( reader_id, post_id ),

    CONSTRAINT reading_session_active_millis_not_negative CHECK ( active_millis >= 0 ),

    CONSTRAINT reading_session_scroll_is_a_percentage
        CHECK ( max_scroll_percent BETWEEN 0 AND 100 ),

    -- Finished means finished at a known moment.
    CONSTRAINT reading_session_completed_at_matches_completed
        CHECK ( ( completed AND completed_at IS NOT NULL )
             OR ( NOT completed AND completed_at IS NULL ) ),

    -- A token without an issue time would have no deadline, and a deadline without a token could
    -- never be answered.
    CONSTRAINT reading_session_engagement_check_is_whole
        CHECK ( ( engagement_check_token IS NULL AND engagement_check_issued_at IS NULL )
             OR ( engagement_check_token IS NOT NULL AND engagement_check_issued_at IS NOT NULL ) )
);

-- The engagement report groups by post; the reader's own history filters by reader, which the
-- unique constraint's index already serves.
CREATE INDEX reading_session_post_idx ON reading_session ( post_id );
