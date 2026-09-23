package org.pomodoro.helper.streak;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.List;
import java.util.TreeSet;

import org.springframework.stereotype.Component;

/**
 * Turns a set of active days into a current and a longest streak.
 *
 * Pure: dates in, two numbers out, no clock and no database. That is deliberate - "what counts as
 * still being on a streak" is the fiddliest rule in the application and the one most worth having
 * exhaustive unit tests for, and none of those tests should need Postgres to run.
 *
 * The rule that is easy to get wrong: a streak whose last active day was *yesterday* is still
 * running, because the day is not over yet. Only a gap of two days or more breaks it. Counting
 * from today alone would tell everyone their streak was zero every morning until they sat down.
 *
 * @author EN - Sep 8, 2026
 */
@Component
public class StreakCalculatorImpl implements StreakCalculator {

    @Override
    public Streaks calculate( Collection<LocalDate> activeDays, LocalDate today ) {

        if ( activeDays == null || activeDays.isEmpty() ) {

            return Streaks.none();
        }

        // Sorted and de-duplicated: two sessions on one day are one day of streak.
        List<LocalDate> days = List.copyOf( new TreeSet<>( activeDays ) );

        int longest = 1;
        int run = 1;

        for ( int i = 1; i < days.size(); i++ ) {

            boolean consecutive =
                    ChronoUnit.DAYS.between( days.get( i - 1 ), days.get( i ) ) == 1;

            run = consecutive ? run + 1 : 1;
            longest = Math.max( longest, run );
        }

        LocalDate lastActiveDay = days.get( days.size() - 1 );
        long daysSinceLastActive = ChronoUnit.DAYS.between( lastActiveDay, today );

        // The trailing run only counts as *current* if it reaches today or yesterday. A day in the
        // future - a clock skew, or a zone the client sent that is ahead of the data - is treated
        // as current rather than as a broken streak.
        int current = daysSinceLastActive <= 1 ? run : 0;

        return new Streaks( current, longest );
    }
}
