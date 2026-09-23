package org.pomodoro.service.reading;

import java.time.Instant;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * The caller's reading in total, their recent posts, and the posts that hold readers longest across
 * everybody. Three queries in three styles behind one response - see ReadingServiceImpl#summary.
 *
 * @author EN - Sep 10, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ReadingSummaryResponse {

    private Long postsStarted;
    private Long postsFinished;
    private Long totalActiveSeconds;
    private Long engagementChecksPassed;
    private Long engagementChecksMissed;

    /** Passed / (passed + missed), 0.0 - 1.0, or null when no check has been issued yet. */
    private Double engagementRate;

    private List<RecentReading> recent;
    private List<MostRead> mostRead;

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class RecentReading {

        private Long postId;
        private String slug;
        private String title;
        private Long activeSeconds;
        private Boolean completed;
        private Instant lastReadAt;
    }

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class MostRead {

        private Long postId;
        private String slug;
        private String title;
        private Long readers;
        private Long finishedReaders;
        private Long totalActiveSeconds;
        private Long medianActiveSeconds;
    }
}
