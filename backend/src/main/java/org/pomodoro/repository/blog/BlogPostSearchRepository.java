package org.pomodoro.repository.blog;

import org.pomodoro.domain.blog.BlogPost;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * A Spring Data fragment: BlogPostRepository extends this, and Spring wires in
 * BlogPostSearchRepositoryImpl by its name.
 *
 * @author EN - Sep 10, 2026
 */
public interface BlogPostSearchRepository {

    Page<BlogPost> search( BlogPostSearchCriteria criteria, Pageable pageable );
}
