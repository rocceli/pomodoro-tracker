package org.pomodoro.repository.blog;

import lombok.Builder;

/**
 * The filters the blog list can be narrowed by. Every one of them is optional, which is what makes
 * this query a job for the Criteria API - see BlogPostSearchRepositoryImpl.
 *
 * maximumWordCount rather than a reading time: how many words a minute buys is a reading rule,
 * decided in the service, and the repository only knows about columns.
 *
 * @author EN - Sep 10, 2026
 */
@Builder
public record BlogPostSearchCriteria(
        String keyword,
        Integer maximumWordCount,
        Long readerId,
        ReadingProgressFilter progress ) {
}
