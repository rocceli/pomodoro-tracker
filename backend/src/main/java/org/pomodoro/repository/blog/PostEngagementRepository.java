package org.pomodoro.repository.blog;

import java.util.List;

/**
 * A Spring Data fragment for the native engagement report. See BlogPost for the SQL.
 *
 * @author EN - Sep 10, 2026
 */
public interface PostEngagementRepository {

    /**
     * The posts that hold readers longest, by median reading time, across every reader.
     */
    List<PostEngagementRow> findMostRead( int limit );
}
