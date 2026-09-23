package org.pomodoro.repository.blog;

import java.time.Instant;

/**
 * One post the reader has spent time on, built by an HQL constructor expression in
 * ReadingSessionRepository#findRecentReading.
 *
 * @author EN - Sep 10, 2026
 */
public record ReadingHistoryRow(
        Long postId,
        String slug,
        String title,
        Long activeMillis,
        Boolean completed,
        Instant lastReadAt ) {
}
