package org.pomodoro.service.analytics;

import java.time.ZoneId;

import org.pomodoro.domain.user.User;

/**
 * @author EN - Sep 8, 2026
 */
public interface AnalyticsService {

    AnalyticsResponse summarise( User user, ZoneId zoneId, int days );
}
