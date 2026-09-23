package org.pomodoro.domain.blog;

import java.time.Instant;

import org.pomodoro.domain.Domain;
import org.pomodoro.repository.blog.PostEngagementRow;

import jakarta.persistence.Column;
import jakarta.persistence.ColumnResult;
import jakarta.persistence.ConstructorResult;
import jakarta.persistence.Entity;
import jakarta.persistence.NamedNativeQuery;
import jakarta.persistence.SqlResultSetMapping;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;
import lombok.experimental.SuperBuilder;

/**
 * A post on the blog. Posts are editorial content, seeded by V4__seed_blog_posts.sql, so there is
 * no author account behind one - only the name printed under the title.
 *
 * The named native query below is the engagement report: per post, how many people read it, how
 * many finished, and the median time they spent. It is native SQL because it leans on PostgreSQL
 * aggregates HQL does not have - PERCENTILE_CONT ... WITHIN GROUP for the median - and it is a
 * report, a flat row per post straight into a DTO, where what runs should be exactly what is
 * written. The @SqlResultSetMapping maps each row onto PostEngagementRow through its constructor,
 * the JPA way of reading native results into something other than an entity. The CASTs pin every
 * column to the type the constructor takes: SUM over a bigint is a numeric in PostgreSQL, and
 * PERCENTILE_CONT is a double precision.
 *
 * @author EN - Sep 10, 2026
 */
@Entity
@Table( name = "blog_post" )
@NamedNativeQuery(
        name = BlogPost.MOST_READ_QUERY,
        resultSetMapping = BlogPost.POST_ENGAGEMENT_MAPPING,
        query = """
                SELECT p.id                                                 AS post_id,
                       p.slug                                               AS slug,
                       p.title                                              AS title,
                       COUNT( r.id )                                        AS readers,
                       COUNT( r.id ) FILTER ( WHERE r.completed )           AS finished_readers,
                       CAST( SUM( r.active_millis ) / 1000 AS bigint )      AS total_active_seconds,
                       CAST( PERCENTILE_CONT( 0.5 ) WITHIN GROUP ( ORDER BY r.active_millis )
                             / 1000.0 AS double precision )                 AS median_active_seconds
                FROM blog_post p
                JOIN reading_session r ON r.post_id = p.id AND r.active_millis > 0
                GROUP BY p.id, p.slug, p.title
                ORDER BY median_active_seconds DESC, readers DESC, p.id
                LIMIT :limit
                """ )
@SqlResultSetMapping(
        name = BlogPost.POST_ENGAGEMENT_MAPPING,
        classes = @ConstructorResult(
                targetClass = PostEngagementRow.class,
                columns = {
                        @ColumnResult( name = "post_id", type = Long.class ),
                        @ColumnResult( name = "slug", type = String.class ),
                        @ColumnResult( name = "title", type = String.class ),
                        @ColumnResult( name = "readers", type = Long.class ),
                        @ColumnResult( name = "finished_readers", type = Long.class ),
                        @ColumnResult( name = "total_active_seconds", type = Long.class ),
                        @ColumnResult( name = "median_active_seconds", type = Double.class ) } ) )
@SuperBuilder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode( callSuper = true, onlyExplicitlyIncluded = true )
@ToString( onlyExplicitlyIncluded = true )
public class BlogPost extends Domain {

    public static final String MOST_READ_QUERY = "BlogPost.mostRead";
    public static final String POST_ENGAGEMENT_MAPPING = "BlogPost.postEngagement";

    @ToString.Include
    @Column( name = "slug", nullable = false, unique = true, length = 128 )
    private String slug;

    @ToString.Include
    @Column( name = "title", nullable = false, length = 200 )
    private String title;

    @Column( name = "summary", nullable = false, length = 500 )
    private String summary;

    @Column( name = "body", nullable = false, columnDefinition = "text" )
    private String body;

    @Column( name = "author_name", nullable = false, length = 64 )
    private String authorName;

    @Column( name = "word_count", nullable = false )
    private Integer wordCount;

    @Column( name = "published_at", nullable = false )
    private Instant publishedAt;
}
