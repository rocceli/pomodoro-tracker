package org.pomodoro.repository.blog;

/**
 * One reader's totals across every post, built by an HQL constructor expression in
 * ReadingSessionRepository#findTotals.
 *
 * @author EN - Sep 10, 2026
 */
public record ReaderTotals(
        Long postsStarted,
        Long postsFinished,
        Long activeMillis,
        Long engagementChecksPassed,
        Long engagementChecksMissed ) {
}
