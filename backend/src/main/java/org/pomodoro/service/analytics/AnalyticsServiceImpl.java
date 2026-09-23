package org.pomodoro.service.analytics;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.pomodoro.domain.session.SessionStatus;
import org.pomodoro.domain.session.SessionType;
import org.pomodoro.domain.user.User;
import org.pomodoro.helper.streak.StreakCalculator;
import org.pomodoro.helper.streak.Streaks;
import org.pomodoro.repository.session.DailyFocusProjection;
import org.pomodoro.repository.session.SessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

/**
 * Aggregates completed focus sessions into the numbers the dashboard shows.
 *
 * Every total here is bucketed by the user's calendar day, not by the server's. The instant a
 * session happened is absolute; the day it belongs to is not, and someone in Nairobi finishing at
 * 01:00 has worked today, while UTC still thinks it is yesterday. So the zone travels in from the
 * browser and the grouping is done in Postgres with AT TIME ZONE - see SessionRepository.
 *
 * @author EN - Sep 8, 2026
 */
@Service
@RequiredArgsConstructor
public class AnalyticsServiceImpl implements AnalyticsService {

    private final SessionRepository sessionRepository;
    private final StreakCalculator streakCalculator;
    private final Clock clock;

    @Override
    @Transactional( readOnly = true )
    public AnalyticsResponse summarise( User user, ZoneId zoneId, int days ) {

        LocalDate today = LocalDate.ofInstant( clock.instant(), zoneId );

        // The window the chart covers. Streaks are calculated from the same window, so a streak
        // longer than the window is reported as the window - which is why the frontend asks for a
        // year's worth and only charts the tail of it.
        LocalDate windowStart = today.minusDays( days - 1L );
        Instant from = windowStart.atStartOfDay( zoneId ).toInstant();

        List<DailyFocusProjection> rows =
                sessionRepository.findDailyFocus( user.getId(), zoneId.getId(), from );

        Map<LocalDate, DailyFocusProjection> byDay =
                rows.stream().collect( Collectors.toMap(
                        DailyFocusProjection::getDay,
                        row -> row,
                        ( first, second ) -> first,
                        LinkedHashMap::new ) );

        List<DailyTotal> daily = fillGaps( byDay, windowStart, today );

        long completedSessions = sessionRepository.countByUserIdAndTypeAndStatus(
                user.getId(), SessionType.WORK, SessionStatus.COMPLETED );

        long abandonedSessions = sessionRepository.countByUserIdAndTypeAndStatus(
                user.getId(), SessionType.WORK, SessionStatus.ABANDONED );

        Streaks streaks = streakCalculator.calculate( byDay.keySet(), today );

        return AnalyticsResponse.builder()
                .zoneId( zoneId.getId() )
                .todayFocusSeconds( focusOn( byDay, today ) )
                .weekFocusSeconds( sumFrom( daily, startOfWeek( today ) ) )
                .totalFocusSeconds( daily.stream().mapToLong( DailyTotal::getFocusSeconds ).sum() )
                .currentStreakDays( streaks.currentDays() )
                .longestStreakDays( streaks.longestDays() )
                .completedSessions( completedSessions )
                .abandonedSessions( abandonedSessions )
                .completionRate( completionRate( completedSessions, abandonedSessions ) )
                .daily( daily )
                .weekly( toWeekly( daily ) )
                .build();
    }


    /**
     * Postgres returns rows only for days that had a session. The chart needs one point per day,
     * so the quiet days are filled in with zeroes here rather than in the frontend - a gap in a
     * bar chart reads as missing data, and a zero reads as a day off.
     */
    private List<DailyTotal> fillGaps(
            Map<LocalDate, DailyFocusProjection> byDay, LocalDate from, LocalDate to ) {

        List<DailyTotal> daily = new ArrayList<>();

        for ( LocalDate day = from; !day.isAfter( to ); day = day.plusDays( 1 ) ) {

            DailyFocusProjection row = byDay.get( day );

            daily.add( DailyTotal.builder()
                    .date( day )
                    .focusSeconds( row == null ? 0L : row.getFocusSeconds() )
                    .completedSessions( row == null ? 0L : row.getCompletedSessions() )
                    .build() );
        }

        return daily;
    }


    private List<WeeklyTotal> toWeekly( List<DailyTotal> daily ) {

        Map<LocalDate, WeeklyTotal> weeks = new LinkedHashMap<>();

        for ( DailyTotal day : daily ) {

            WeeklyTotal week = weeks.computeIfAbsent(
                    startOfWeek( day.getDate() ),
                    weekStart -> WeeklyTotal.builder()
                            .weekStart( weekStart )
                            .focusSeconds( 0L )
                            .completedSessions( 0L )
                            .build() );

            week.setFocusSeconds( week.getFocusSeconds() + day.getFocusSeconds() );
            week.setCompletedSessions(
                    week.getCompletedSessions() + day.getCompletedSessions() );
        }

        return List.copyOf( weeks.values() );
    }


    private LocalDate startOfWeek( LocalDate date ) {

        return date.with( DayOfWeek.MONDAY );
    }


    private long focusOn( Map<LocalDate, DailyFocusProjection> byDay, LocalDate day ) {

        DailyFocusProjection row = byDay.get( day );
        return row == null ? 0L : row.getFocusSeconds();
    }


    private long sumFrom( List<DailyTotal> daily, LocalDate from ) {

        return daily.stream()
                .filter( day -> !day.getDate().isBefore( from ) )
                .mapToLong( DailyTotal::getFocusSeconds )
                .sum();
    }


    /**
     * Null rather than zero when nothing has finished yet: "0% completed" and "no sessions to
     * judge" are different facts, and the dashboard shows a dash for the second one.
     */
    private Double completionRate( long completed, long abandoned ) {

        long finished = completed + abandoned;

        return finished == 0 ? null : ( double ) completed / finished;
    }
}
