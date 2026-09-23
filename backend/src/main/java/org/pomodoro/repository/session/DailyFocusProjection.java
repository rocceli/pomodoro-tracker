package org.pomodoro.repository.session;

import java.time.LocalDate;

/**
 * One row of {@link SessionRepository#findDailyFocus}: a calendar day in the user's zone with the
 * focus time completed on it.
 *
 * @author EN - Sep 8, 2026
 */
public interface DailyFocusProjection {

    LocalDate getDay();


    Long getFocusSeconds();


    Long getCompletedSessions();
}
