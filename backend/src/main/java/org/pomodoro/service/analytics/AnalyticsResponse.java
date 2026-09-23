package org.pomodoro.service.analytics;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Everything the dashboard draws, in one response.
 *
 * One request rather than five: the numbers have to agree with each other, and five endpoints
 * answered at five slightly different moments - possibly either side of midnight - do not.
 *
 * @author EN - Sep 8, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AnalyticsResponse {

    /** The zone the days were bucketed in, echoed back so the client can see what it got. */
    private String zoneId;

    private Long todayFocusSeconds;
    private Long weekFocusSeconds;
    private Long totalFocusSeconds;

    private Integer currentStreakDays;
    private Integer longestStreakDays;

    private Long completedSessions;
    private Long abandonedSessions;

    /** Completed / (completed + abandoned) for focus sessions, 0.0 - 1.0, or null if neither. */
    private Double completionRate;

    private List<DailyTotal> daily;
    private List<WeeklyTotal> weekly;
}
