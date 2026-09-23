package org.pomodoro.service.analytics;

import java.time.LocalDate;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Focus time for one ISO week, keyed by the Monday it starts on.
 *
 * @author EN - Sep 8, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class WeeklyTotal {

    private LocalDate weekStart;
    private Long focusSeconds;
    private Long completedSessions;
}
