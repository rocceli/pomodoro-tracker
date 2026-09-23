package org.pomodoro.repository.blog;

/**
 * One row of the native engagement report, BlogPost.MOST_READ_QUERY. Built by Hibernate through
 * the @ConstructorResult on BlogPost, so the component order here is the column order there.
 *
 * @author EN - Sep 10, 2026
 */
public record PostEngagementRow(
        Long postId,
        String slug,
        String title,
        Long readers,
        Long finishedReaders,
        Long totalActiveSeconds,
        Double medianActiveSeconds ) {
}
