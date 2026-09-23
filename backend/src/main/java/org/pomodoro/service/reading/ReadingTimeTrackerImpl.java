package org.pomodoro.service.reading;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import org.pomodoro.domain.blog.ReadingSession;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

/**
 * Reading time follows the project's central rule: the server owns the clock.
 *
 * A heartbeat carries no duration. The server credits the wall clock time between two heartbeats,
 * so sending them faster earns nothing, and a gap longer than one interval plus grace - a sleeping
 * laptop, a throttled tab, a dropped network - is credited as one interval plus grace at most.
 *
 * A visible page is not proof of a reader, so after a configured amount of credited reading the
 * next heartbeat issues an engagement check: a random token the reader hands back by pressing a
 * button. The clock keeps running while the button is on screen. If the deadline passes first,
 * crediting stops at the deadline and the check counts as missed; pressing the button late starts
 * the clock again without crediting the time it was stopped.
 *
 * @author EN - Sep 10, 2026
 */
@Component
@RequiredArgsConstructor
public class ReadingTimeTrackerImpl implements ReadingTimeTracker {

    private final ReadingRules rules;

    @Override
    public void resume( ReadingSession session, Instant now ) {

        countMissedEngagementCheck( session, now );
        session.setLastHeartbeatAt( now );
    }


    @Override
    public void recordHeartbeat( ReadingSession session, Integer scrollPercent, Instant now ) {

        creditReadingTime( session, now );

        if ( scrollPercent != null ) {

            int scroll = Math.clamp( scrollPercent, 0, 100 );
            session.setMaxScrollPercent( Math.max( session.getMaxScrollPercent(), scroll ) );
        }

        markCompletedOnceRead( session, now );
        issueEngagementCheckWhenDue( session, now );
    }


    @Override
    public boolean confirmEngagement( ReadingSession session, String token, Instant now ) {

        if ( !session.hasPendingEngagementCheck()
                || !session.getEngagementCheckToken().equals( token ) ) {

            return false;
        }

        boolean answeredInTime = !now.isAfter( engagementCheckDeadline( session ) );

        // Credits the reading up to the answer - or only up to the deadline, when the answer came
        // late - before the check is cleared and the clock runs freely again.
        creditReadingTime( session, now );

        if ( answeredInTime ) {

            session.setEngagementChecksPassed( session.getEngagementChecksPassed() + 1 );
        }

        session.setEngagementCheckToken( null );
        session.setEngagementCheckIssuedAt( null );
        session.setMillisSinceEngagementCheck( 0L );

        markCompletedOnceRead( session, now );
        return true;
    }


    @Override
    public boolean isPaused( ReadingSession session, Instant now ) {

        return session.hasPendingEngagementCheck()
                && now.isAfter( engagementCheckDeadline( session ) );
    }


    @Override
    public long engagementCheckSecondsRemaining( ReadingSession session, Instant now ) {

        if ( !session.hasPendingEngagementCheck() ) {

            return 0;
        }

        long millis = Duration.between( now, engagementCheckDeadline( session ) ).toMillis();

        // Rounded up, so the countdown shows 1 rather than 0 while there is still time.
        return Math.max( 0, ( millis + 999 ) / 1000 );
    }


    private void creditReadingTime( ReadingSession session, Instant now ) {

        countMissedEngagementCheck( session, now );

        // Nothing is credited past the deadline of an unanswered check: that is the moment the
        // reader stopped proving they were there.
        Instant creditUntil = isPaused( session, now ) ? engagementCheckDeadline( session ) : now;

        long millis = Duration.between( session.getLastHeartbeatAt(), creditUntil ).toMillis();
        millis = Math.clamp( millis, 0L, rules.maximumCreditPerHeartbeatMillis() );

        session.setActiveMillis( session.getActiveMillis() + millis );
        session.setMillisSinceEngagementCheck( session.getMillisSinceEngagementCheck() + millis );
        session.setLastHeartbeatAt( now );
    }


    /**
     * A check whose deadline passed since the last heartbeat counts as missed - once only, because
     * afterwards the last heartbeat is itself past the deadline.
     */
    private void countMissedEngagementCheck( ReadingSession session, Instant now ) {

        if ( !session.hasPendingEngagementCheck() ) {

            return;
        }

        Instant deadline = engagementCheckDeadline( session );

        if ( now.isAfter( deadline ) && !session.getLastHeartbeatAt().isAfter( deadline ) ) {

            session.setEngagementChecksMissed( session.getEngagementChecksMissed() + 1 );
        }
    }


    private void issueEngagementCheckWhenDue( ReadingSession session, Instant now ) {

        long dueAfterMillis = rules.engagementCheckIntervalSeconds() * 1000L;

        if ( !session.hasPendingEngagementCheck()
                && session.getMillisSinceEngagementCheck() >= dueAfterMillis ) {

            session.setEngagementCheckToken( UUID.randomUUID().toString() );
            session.setEngagementCheckIssuedAt( now );
        }
    }


    /**
     * Read means both: enough time on the page for the length of the post, and scrolled to the end
     * of it. Time alone would count a reader who left the first paragraph open; scrolling alone
     * would count one who flicked to the bottom. Once read, it stays read.
     */
    private void markCompletedOnceRead( ReadingSession session, Instant now ) {

        if ( Boolean.TRUE.equals( session.getCompleted() ) ) {

            return;
        }

        long requiredMillis =
                rules.secondsRequiredToComplete( session.getPost().getWordCount() ) * 1000;

        if ( session.getActiveMillis() >= requiredMillis
                && session.getMaxScrollPercent() >= rules.completionScrollPercent() ) {

            session.setCompleted( true );
            session.setCompletedAt( now );
        }
    }


    private Instant engagementCheckDeadline( ReadingSession session ) {

        return session.getEngagementCheckIssuedAt()
                .plusSeconds( rules.engagementCheckTimeoutSeconds() );
    }
}
