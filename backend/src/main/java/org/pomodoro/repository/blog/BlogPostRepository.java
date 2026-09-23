package org.pomodoro.repository.blog;

import java.util.Optional;

import org.pomodoro.domain.blog.BlogPost;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Posts are read three ways, each chosen for what the query has to do:
 *
 * <ul>
 * <li>derived queries, like findBySlug, for a lookup Spring Data can spell out itself;</li>
 * <li>the Criteria API, in BlogPostSearchRepositoryImpl, for the search, whose WHERE clause
 * depends on which filters were filled in;</li>
 * <li>native SQL, declared on BlogPost and run by PostEngagementRepositoryImpl, for the
 * engagement report, which needs PostgreSQL aggregates HQL does not have.</li>
 * </ul>
 *
 * HQL is in ReadingSessionRepository, where the queries have a fixed shape.
 *
 * @author EN - Sep 10, 2026
 */
public interface BlogPostRepository
        extends JpaRepository<BlogPost, Long>, BlogPostSearchRepository, PostEngagementRepository {

    Optional<BlogPost> findBySlug( String slug );
}
