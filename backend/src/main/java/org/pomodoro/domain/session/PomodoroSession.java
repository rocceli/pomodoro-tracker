package org.pomodoro.domain.session;

import java.time.Duration;
import java.time.Instant;

import org.pomodoro.domain.Domain;
import org.pomodoro.domain.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;
import lombok.experimental.SuperBuilder;

/**
 * One timer interval.
 *
 * startedAt and endedAt are both written by the server, never by the browser. The client tells the
 * API *that* an interval started or finished; the API decides *when*. A tab that was throttled in
 * the background, a laptop that slept, or a clock the user moved forward therefore cannot inflate
 * anybody's focus time - see the design decisions section of the README.
 *
 * Pausing follows the same rule. It does not stop a clock, because there is no clock here to stop;
 * it banks how long the session was ignored. accumulatedPausedSeconds is the total of the pauses
 * that have ended and pausedAt marks the one still open, so focus time stays a subtraction between
 * numbers the server wrote:
 *
 *     focus = ( endedAt - startedAt ) - accumulatedPausedSeconds
 *
 * plannedDurationSeconds is what the user asked for and is kept for comparison.
 *
 * @author EN - Sep 8, 2026
 */
@Entity
@Table( name = "pomodoro_session" )
@SuperBuilder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode( callSuper = true, onlyExplicitlyIncluded = true )
@ToString( onlyExplicitlyIncluded = true )
public class PomodoroSession extends Domain {

    @ToString.Exclude
    @ManyToOne( fetch = FetchType.LAZY, optional = false )
    @JoinColumn( name = "user_id", nullable = false,
            foreignKey = @ForeignKey( name = "pomodoro_session_fk_user" ) )
    private User user;

    @ToString.Include
    @Enumerated( EnumType.STRING )
    @Column( name = "type", nullable = false, length = 16 )
    private SessionType type;

    @ToString.Include
    @Enumerated( EnumType.STRING )
    @Column( name = "status", nullable = false, length = 16 )
    private SessionStatus status;

    @Column( name = "planned_duration_seconds", nullable = false )
    private Integer plannedDurationSeconds;

    @ToString.Include
    @Column( name = "started_at", nullable = false )
    private Instant startedAt;

    @Column( name = "ended_at" )
    private Instant endedAt;

    /**
     * The total of every pause that has already ended. Defaulted rather than left null so a
     * session built without mentioning pauses still satisfies the NOT NULL column.
     */
    @Builder.Default
    @Column( name = "accumulated_paused_seconds", nullable = false )
    private Integer accumulatedPausedSeconds = 0;

    /**
     * When the pause currently in progress began, or null when the session is not paused. The
     * database enforces that this agrees with the status.
     */
    @Column( name = "paused_at" )
    private Instant pausedAt;

    /**
     * How much focus time the interval actually holds, or null while it is still running.
     *
     * Never negative: pauses are disjoint intervals inside the session, so the subtraction cannot
     * legitimately go below zero, and clamping means a bug elsewhere shows up as a zero rather
     * than as a negative total that poisons an average.
     */
    public Long getElapsedSeconds() {

        if ( endedAt == null ) {

            return null;
        }

        return Math.max( 0L, Duration.between( startedAt, endedAt ).toSeconds() - pausedSeconds() );
    }


    public boolean isPaused() {

        return status == SessionStatus.PAUSED;
    }


    /**
     * Opens a pause. The elapsed time is not written down here - it stays derivable from the
     * timestamps, which is the point.
     */
    public void pause( Instant at ) {

        this.status = SessionStatus.PAUSED;
        this.pausedAt = at;
    }


    /**
     * Closes the open pause and banks it.
     */
    public void resume( Instant at ) {

        bankOpenPause( at );
        this.status = SessionStatus.ACTIVE;
    }


    /**
     * Closes the session. Status and endedAt are set together because the database rejects a row
     * where only one of them says the session is over.
     *
     * Finishing straight from a pause banks that pause first, so time spent paused is never
     * counted as focus just because the user pressed Complete instead of Resume.
     */
    public void finish( SessionStatus finishedStatus, Instant at ) {

        bankOpenPause( at );

        this.status = finishedStatus;
        this.endedAt = at;
    }


    private void bankOpenPause( Instant at ) {

        if ( pausedAt == null ) {

            return;
        }

        long banked = Math.max( 0L, Duration.between( pausedAt, at ).toSeconds() );

        this.accumulatedPausedSeconds = Math.toIntExact( pausedSeconds() + banked );
        this.pausedAt = null;
    }


    private long pausedSeconds() {

        return accumulatedPausedSeconds == null ? 0L : accumulatedPausedSeconds;
    }
}
