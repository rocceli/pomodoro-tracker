package org.pomodoro.service.session;

import org.pomodoro.domain.session.SessionType;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Note what is absent: no start time. The client says what kind of interval it is starting and how
 * long it intends it to be; the server decides when it started.
 *
 * @author EN - Sep 8, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class StartSessionRequest {

    @NotNull( message = "A session type is required." )
    private SessionType type;

    @NotNull( message = "A planned duration is required." )
    private Integer plannedDurationSeconds;
}
