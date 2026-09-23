package org.pomodoro.service.blog;

import org.pomodoro.domain.user.User;
import org.pomodoro.repository.blog.ReadingProgressFilter;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * @author EN - Sep 10, 2026
 */
public interface BlogService {

    /**
     * Every filter is optional. maxReadingMinutes is in the reader's terms and is turned into a
     * word count here, where the reading speed is known.
     */
    Page<PostResponse> search(
            User reader,
            String keyword,
            Integer maxReadingMinutes,
            ReadingProgressFilter progress,
            Pageable pageable );


    PostResponse findBySlug( User reader, String slug );
}
