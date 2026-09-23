package org.pomodoro.repository.blog;

import java.util.List;

import org.pomodoro.domain.blog.BlogPost;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

/**
 * Runs the named native query declared on BlogPost.
 *
 * Through the EntityManager rather than a Spring Data @Query, to show the whole path: the SQL and
 * its @SqlResultSetMapping live on the entity, the persistence unit registers both at startup - a
 * typo in the mapping fails the boot, not the first request - and this looks the query up by name.
 *
 * @author EN - Sep 10, 2026
 */
public class PostEngagementRepositoryImpl implements PostEngagementRepository {

    @PersistenceContext
    private EntityManager entityManager;

    /**
     * JPA's Query is untyped for a native query mapped through a result set mapping; the
     * @ConstructorResult on BlogPost is what guarantees every element is a PostEngagementRow.
     */
    @Override
    @SuppressWarnings( "unchecked" )
    public List<PostEngagementRow> findMostRead( int limit ) {

        return entityManager.createNamedQuery( BlogPost.MOST_READ_QUERY )
                .setParameter( "limit", limit )
                .getResultList();
    }
}
