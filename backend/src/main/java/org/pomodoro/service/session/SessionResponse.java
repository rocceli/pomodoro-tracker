package org.pomodoro.service.session;

import java.time.Instant;

import org.pomodoro.domain.session.PomodoroSession;
import org.pomodoro.domain.session.SessionStatus;
import org.pomodoro.domain.session.SessionType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * A session as the API describes it. Separate from the entity so that a column rename is not an
 * API change, and so the owning User never accidentally serialises out with a password hash on it.
 *
 * elapsedSeconds is computed, not stored: it is always endedAt - startedAt less the time spent
 * paused, so it cannot drift out of step with the timestamps the way a denormalised column would.
 *
 * accumulatedPausedSeconds and pausedAt are exposed because the browser has to reconstruct a
 * running countdown from them - the same subtraction this class does for a finished one.
 *
 * @author EN - Sep 8, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class SessionResponse {

    private Long id;
    private SessionType type;
    private SessionStatus status;
    private Integer plannedDurationSeconds;
    private Instant startedAt;
    private Instant endedAt;
    private Long elapsedSeconds;
    private Integer accumulatedPausedSeconds;
    private Instant pausedAt;

    public static SessionResponse from( PomodoroSession session ) {

        return SessionResponse.builder()
                .id( session.getId() )
                .type( session.getType() )
                .status( session.getStatus() )
                .plannedDurationSeconds( session.getPlannedDurationSeconds() )
                .startedAt( session.getStartedAt() )
                .endedAt( session.getEndedAt() )
                .elapsedSeconds( session.getElapsedSeconds() )
                .accumulatedPausedSeconds( session.getAccumulatedPausedSeconds() )
                .pausedAt( session.getPausedAt() )
                .build();
    }
}
