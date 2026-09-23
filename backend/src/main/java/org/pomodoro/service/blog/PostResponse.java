package org.pomodoro.service.blog;

import java.time.Instant;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * A post as the API describes it, with the caller's own progress on it.
 *
 * body is only filled in when one post is asked for. The list leaves it null, and the API omits
 * null fields, so a page of twenty posts does not carry twenty bodies nobody is looking at.
 *
 * @author EN - Sep 10, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PostResponse {

    private Long id;
    private String slug;
    private String title;
    private String summary;
    private String body;
    private String authorName;
    private Instant publishedAt;
    private Integer wordCount;
    private Integer estimatedReadingMinutes;

    /** Reading time the server has credited to the caller on this post. */
    private Long myActiveSeconds;
    private ReadingProgress myProgress;
}
