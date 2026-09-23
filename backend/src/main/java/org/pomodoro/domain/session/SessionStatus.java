package org.pomodoro.domain.session;

import java.util.EnumSet;
import java.util.Set;

/**
 * Where a session got to.
 *
 * ACTIVE and PAUSED are the two statuses without an end timestamp, and a user may hold at most one
 * session in either of them at a time - both rules are enforced in the database as well as in the
 * service. Pausing does not release that slot: a paused timer is still the timer you are holding.
 *
 * @author EN - Sep 8, 2026
 */
public enum SessionStatus {

    ACTIVE,
    PAUSED,
    COMPLETED,
    ABANDONED;

    /**
     * The statuses a session can be in while it is still yours to finish.
     */
    public static final Set<SessionStatus> UNFINISHED = EnumSet.of( ACTIVE, PAUSED );

    /**
     * Spelled out rather than written as "not ACTIVE": PAUSED is unfinished too, and getting that
     * backwards would let a paused session be completed twice.
     */
    public boolean isFinished() {

        return this == COMPLETED || this == ABANDONED;
    }


    public boolean isUnfinished() {

        return !isFinished();
    }
}
