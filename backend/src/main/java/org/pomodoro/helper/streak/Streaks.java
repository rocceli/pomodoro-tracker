package org.pomodoro.helper.streak;

/**
 * The result of {@link StreakCalculator#calculate}.
 *
 * @author EN - Sep 8, 2026
 */
public record Streaks( int currentDays, int longestDays ) {

    public static Streaks none() {

        return new Streaks( 0, 0 );
    }
}
