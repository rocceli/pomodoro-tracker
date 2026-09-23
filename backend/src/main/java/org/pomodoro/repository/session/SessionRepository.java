package org.pomodoro.repository.session;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.pomodoro.domain.session.PomodoroSession;
import org.pomodoro.domain.session.SessionStatus;
import org.pomodoro.domain.session.SessionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * @author EN - Sep 8, 2026
 */
public interface SessionRepository extends JpaRepository<PomodoroSession, Long> {

    Page<PomodoroSession> findByUserIdOrderByStartedAtDesc( Long userId, Pageable pageable );


    /**
     * The one session the user is currently holding, running or paused.
     *
     * A single Optional rather than a list because the partial unique index in V2__pause.sql makes
     * two of them impossible - if this ever returns more than one row, the schema is broken.
     */
    Optional<PomodoroSession> findByUserIdAndStatusIn(
            Long userId, Collection<SessionStatus> statuses );


    long countByUserIdAndTypeAndStatus( Long userId, SessionType type, SessionStatus status );

    /**
     * Focus time per calendar day, for the streak and the daily chart.
     *
     * Time spent paused is subtracted here as well as in the entity, because this query never
     * loads a PomodoroSession - it is the database's own answer to the same question, and the two
     * have to agree or the dashboard will contradict the history list.
     *
     * The grouping is done in Postgres rather than in Java because "which day was this session
     * on" is a question about the user's wall clock, not the server's: `started_at AT TIME ZONE
     * :zoneId` converts the stored instant into local time in the zone the browser reported, and
     * the cast to date is then the day the user would say it happened on. Doing this in the
     * database also means a year of history is one round trip rather than a year of rows.
     *
     * Native rather than JPQL because JPQL has no AT TIME ZONE.
     */
    @Query( value = """
            SELECT ( s.started_at AT TIME ZONE :zoneId )::date                            AS day,
                   COALESCE( SUM( GREATEST(
                       EXTRACT( EPOCH FROM ( s.ended_at - s.started_at ) )
                           - s.accumulated_paused_seconds, 0 ) ), 0 )::bigint
                                                                                          AS focusSeconds,
                   COUNT( * )                                                             AS completedSessions
            FROM pomodoro_session s
            WHERE s.user_id = :userId
              AND s.type    = 'WORK'
              AND s.status  = 'COMPLETED'
              AND s.started_at >= :from
            GROUP BY day
            ORDER BY day
            """, nativeQuery = true )
    List<DailyFocusProjection> findDailyFocus(
            @Param( "userId" ) Long userId,
            @Param( "zoneId" ) String zoneId,
            @Param( "from" ) Instant from );
}
