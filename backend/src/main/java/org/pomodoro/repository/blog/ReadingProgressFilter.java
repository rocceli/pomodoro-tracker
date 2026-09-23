package org.pomodoro.repository.blog;

/**
 * Narrows the post list to where the caller stands with each post.
 *
 * @author EN - Sep 10, 2026
 */
public enum ReadingProgressFilter {

    ALL,

    /** Never opened, or opened without a second of reading credited. */
    UNREAD,

    /** Some reading credited, not finished. */
    IN_PROGRESS,

    FINISHED
}
