package org.pomodoro.repository.blog;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;

import org.pomodoro.domain.blog.BlogPost;
import org.pomodoro.domain.blog.ReadingSession;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.criteria.AbstractQuery;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;

/**
 * The blog search, built with the JPA Criteria API.
 *
 * Criteria earns its verbosity when the shape of the query is not known until runtime. Every filter
 * here is optional, so there are sixteen possible WHERE clauses; as HQL that is either sixteen
 * queries or string concatenation, while here each filter adds a Predicate only when it is set.
 * Values are always bound as parameters, so a keyword can never be injected into the SQL.
 *
 * The progress filter is the interesting one. "Posts I have finished" is not a column on
 * blog_post - it is a question about reading_session - so it becomes a correlated EXISTS subquery
 * rather than a join. A join would multiply rows and need a DISTINCT; EXISTS asks the question
 * once per post and stops at the first match.
 *
 * Attribute names are the constants below rather than a generated static metamodel, to keep the
 * build free of an annotation processor for the sake of one class.
 *
 * @author EN - Sep 10, 2026
 */
public class BlogPostSearchRepositoryImpl implements BlogPostSearchRepository {

    private static final String ID = "id";
    private static final String TITLE = "title";
    private static final String SUMMARY = "summary";
    private static final String BODY = "body";
    private static final String WORD_COUNT = "wordCount";
    private static final String PUBLISHED_AT = "publishedAt";
    private static final String POST = "post";
    private static final String READER = "reader";
    private static final String ACTIVE_MILLIS = "activeMillis";
    private static final String COMPLETED = "completed";

    private static final char LIKE_ESCAPE = '\\';

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public Page<BlogPost> search( BlogPostSearchCriteria criteria, Pageable pageable ) {

        CriteriaBuilder cb = entityManager.getCriteriaBuilder();

        CriteriaQuery<BlogPost> query = cb.createQuery( BlogPost.class );
        Root<BlogPost> post = query.from( BlogPost.class );

        query.select( post )
                .where( matching( cb, query, post, criteria ) )
                .orderBy( cb.desc( post.get( PUBLISHED_AT ) ), cb.desc( post.get( ID ) ) );

        List<BlogPost> posts = entityManager.createQuery( query )
                .setFirstResult( ( int ) pageable.getOffset() )
                .setMaxResults( pageable.getPageSize() )
                .getResultList();

        // The total needs a query of its own, built from a fresh root with the same predicates -
        // including fresh subqueries, because a subquery belongs to the query that created it.
        CriteriaQuery<Long> countQuery = cb.createQuery( Long.class );
        Root<BlogPost> countRoot = countQuery.from( BlogPost.class );
        countQuery.select( cb.count( countRoot ) )
                .where( matching( cb, countQuery, countRoot, criteria ) );

        long total = entityManager.createQuery( countQuery ).getSingleResult();

        return new PageImpl<>( posts, pageable, total );
    }


    private Predicate[] matching(
            CriteriaBuilder cb,
            AbstractQuery<?> query,
            Root<BlogPost> post,
            BlogPostSearchCriteria criteria ) {

        List<Predicate> predicates = new ArrayList<>();

        String keyword = criteria.keyword();

        if ( keyword != null && !keyword.isBlank() ) {

            String pattern = "%" + escapeLike( keyword.strip().toLowerCase() ) + "%";

            predicates.add( cb.or(
                    cb.like( cb.lower( post.get( TITLE ) ), pattern, LIKE_ESCAPE ),
                    cb.like( cb.lower( post.get( SUMMARY ) ), pattern, LIKE_ESCAPE ),
                    cb.like( cb.lower( post.get( BODY ) ), pattern, LIKE_ESCAPE ) ) );
        }

        if ( criteria.maximumWordCount() != null ) {

            predicates.add( cb.le( post.get( WORD_COUNT ), criteria.maximumWordCount() ) );
        }

        ReadingProgressFilter progress = criteria.progress();

        if ( progress != null && progress != ReadingProgressFilter.ALL
                && criteria.readerId() != null ) {

            predicates.add( switch ( progress ) {

                case UNREAD -> cb.not( cb.exists( sessionsOf( cb, query, post, criteria.readerId(),
                        session -> cb.gt( session.get( ACTIVE_MILLIS ), 0L ) ) ) );

                case IN_PROGRESS -> cb.exists( sessionsOf( cb, query, post, criteria.readerId(),
                        session -> cb.and(
                                cb.gt( session.get( ACTIVE_MILLIS ), 0L ),
                                cb.isFalse( session.get( COMPLETED ) ) ) ) );

                case FINISHED -> cb.exists( sessionsOf( cb, query, post, criteria.readerId(),
                        session -> cb.isTrue( session.get( COMPLETED ) ) ) );

                case ALL -> throw new IllegalStateException( "Handled above" );
            } );
        }

        return predicates.toArray( new Predicate[0] );
    }


    /**
     * SELECT s.id FROM reading_session s WHERE s.post_id = [the outer post] AND s.reader_id = ?
     * AND [condition] - correlated to the outer query through the `post` root.
     */
    private Subquery<Long> sessionsOf(
            CriteriaBuilder cb,
            AbstractQuery<?> query,
            Root<BlogPost> post,
            Long readerId,
            Function<Root<ReadingSession>, Predicate> condition ) {

        Subquery<Long> subquery = query.subquery( Long.class );
        Root<ReadingSession> session = subquery.from( ReadingSession.class );

        return subquery
                .select( session.get( ID ) )
                .where(
                        cb.equal( session.get( POST ), post ),
                        cb.equal( session.get( READER ).get( ID ), readerId ),
                        condition.apply( session ) );
    }


    /**
     * Somebody searching for "100%" means the characters, not "100 followed by anything".
     */
    private String escapeLike( String value ) {

        return value
                .replace( "\\", "\\\\" )
                .replace( "%", "\\%" )
                .replace( "_", "\\_" );
    }
}
