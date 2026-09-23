package org.pomodoro.service.analytics;

import java.time.LocalDate;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * One bar of the daily chart. Days with no focus time are included with zeroes so the chart has no
 * gaps and the x axis is evenly spaced.
 *
 * @author EN - Sep 8, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class DailyTotal {

    private LocalDate date;
    private Long focusSeconds;
    private Long completedSessions;
}
