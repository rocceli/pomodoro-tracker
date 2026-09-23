package org.pomodoro.helper.streak;

import java.time.LocalDate;
import java.util.Collection;

/**
 * @author EN - Sep 8, 2026
 */
public interface StreakCalculator {

    /**
     * @param activeDays days on which the user completed at least one focus session, in their own
     *                   time zone. Order and duplicates do not matter.
     * @param today      today in the same time zone.
     */
    Streaks calculate( Collection<LocalDate> activeDays, LocalDate today );
}
