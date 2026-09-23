package org.pomodoro.service.reading;

import java.time.Instant;

import org.pomodoro.domain.blog.ReadingSession;

/**
 * The rules that turn heartbeats into reading time. Every method takes `now` rather than reading
 * a clock, so the unit test drives each rule with exact instants.
 *
 * @author EN - Sep 10, 2026
 */
public interface ReadingTimeTracker {

    /**
     * The reader has (re)opened the post. Time spent away is never credited: the clock simply
     * starts again from now.
     */
    void resume( ReadingSession session, Instant now );


    /**
     * Credits the time since the last heartbeat, records how far down the post the reader has
     * scrolled, marks the post read once both rules are met, and issues an engagement check when
     * one is due.
     */
    void recordHeartbeat( ReadingSession session, Integer scrollPercent, Instant now );


    /**
     * The reader pressed the button. Returns false when no check with that token is waiting - it
     * was already answered, or replaced - in which case nothing changes.
     */
    boolean confirmEngagement( ReadingSession session, String token, Instant now );


    /**
     * True while an engagement check sits unanswered past its deadline: the clock is stopped.
     */
    boolean isPaused( ReadingSession session, Instant now );


    long engagementCheckSecondsRemaining( ReadingSession session, Instant now );
}
