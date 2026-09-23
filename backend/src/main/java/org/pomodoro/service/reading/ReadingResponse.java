package org.pomodoro.service.reading;

import java.time.Instant;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Where a reading session stands, returned by every reading call so the page never has to work
 * anything out for itself.
 *
 * The rules travel with the state - how long the post needs, how far to scroll, how often to send
 * a heartbeat - so they are configured in one place, application.yml, and the browser is told.
 *
 * @author EN - Sep 10, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ReadingResponse {

    private Long id;
    private Long postId;

    private Long activeSeconds;
    private Long secondsRequiredToComplete;
    private Integer maxScrollPercent;
    private Integer completionScrollPercent;
    private Boolean completed;
    private Instant completedAt;

    /** An engagement check went unanswered past its deadline, so no time is being credited. */
    private Boolean timerPaused;

    private Integer heartbeatIntervalSeconds;

    /** Present only while a check is waiting for an answer. */
    private EngagementCheck engagementCheck;

    private Integer engagementChecksPassed;
    private Integer engagementChecksMissed;

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class EngagementCheck {

        private String token;

        /** Relative rather than a deadline instant, so a skewed browser clock cannot misread it. */
        private Long secondsRemaining;
        private Integer timeoutSeconds;
    }
}
