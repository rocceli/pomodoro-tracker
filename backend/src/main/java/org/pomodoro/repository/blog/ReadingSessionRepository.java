package org.pomodoro.repository.blog;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.pomodoro.domain.blog.ReadingSession;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

/**
 * Reading sessions are queried in HQL: every query here has a shape fixed at compile time, which
 * is where a query written out in full reads better than one assembled from Criteria calls.
 *
 * The one native statement is the upsert, because HQL has no ON CONFLICT.
 *
 * @author EN - Sep 10, 2026
 */
public interface ReadingSessionRepository extends JpaRepository<ReadingSession, Long> {

    Optional<ReadingSession> findByReaderIdAndPostId( Long readerId, Long postId );


    /**
     * SELECT ... FOR UPDATE. Two tabs on one post share a session, and without the row lock two
     * heartbeats arriving together would both read the same lastHeartbeatAt and credit the same
     * seconds twice. The lock makes the second wait for the first to commit, and then read what it
     * wrote.
     */
    @Lock( LockModeType.PESSIMISTIC_WRITE )
    @Query( "SELECT s FROM ReadingSession s WHERE s.id = :readingId" )
    Optional<ReadingSession> findByIdForUpdate( @Param( "readingId" ) Long readingId );


    @Lock( LockModeType.PESSIMISTIC_WRITE )
    @Query( "SELECT s FROM ReadingSession s WHERE s.reader.id = :readerId AND s.post.id = :postId" )
    Optional<ReadingSession> findByReaderAndPostForUpdate(
            @Param( "readerId" ) Long readerId, @Param( "postId" ) Long postId );


    /**
     * Creates the reader's session for a post unless one exists, in one statement.
     *
     * Opening a post is idempotent, and two opens can race - two tabs, or React's StrictMode
     * mounting the page twice in development. Check-then-insert would let both pass the check and
     * the second insert fail on the unique constraint, which in PostgreSQL also aborts the rest of
     * its transaction. ON CONFLICT DO NOTHING makes the losing insert a no-op instead.
     */
    @Modifying
    @Query( value = """
            INSERT INTO reading_session ( reader_id, post_id, last_heartbeat_at, created_at, updated_at )
            VALUES ( :readerId, :postId, :now, :now, :now )
            ON CONFLICT ( reader_id, post_id ) DO NOTHING
            """, nativeQuery = true )
    int insertIfAbsent(
            @Param( "readerId" ) Long readerId,
            @Param( "postId" ) Long postId,
            @Param( "now" ) Instant now );


    /**
     * The reader's progress on every post in a page of search results: one query, not one per post.
     */
    @Query( "SELECT s FROM ReadingSession s WHERE s.reader.id = :readerId AND s.post.id IN :postIds" )
    List<ReadingSession> findByReaderAndPostIds(
            @Param( "readerId" ) Long readerId, @Param( "postIds" ) Collection<Long> postIds );


    /**
     * An HQL constructor expression: rows come back as DTOs, nothing is added to the persistence
     * context, and the post body - the one large column - is never selected.
     */
    @Query( """
            SELECT new org.pomodoro.repository.blog.ReadingHistoryRow(
                p.id, p.slug, p.title, s.activeMillis, s.completed, s.lastHeartbeatAt )
            FROM ReadingSession s
            JOIN s.post p
            WHERE s.reader.id = :readerId
              AND s.activeMillis > 0
            ORDER BY s.lastHeartbeatAt DESC
            """ )
    List<ReadingHistoryRow> findRecentReading( @Param( "readerId" ) Long readerId, Limit limit );


    /**
     * Every total in one pass. `count(s) filter (where ...)` is HQL, not JPQL - Hibernate 6 added
     * the SQL standard FILTER clause to its aggregates, and renders it natively on PostgreSQL - so
     * finished posts are counted alongside started ones without a second query or a CASE.
     */
    @Query( """
            SELECT new org.pomodoro.repository.blog.ReaderTotals(
                count( s ),
                count( s ) FILTER ( WHERE s.completed = true ),
                coalesce( sum( s.activeMillis ), 0L ),
                coalesce( sum( s.engagementChecksPassed ), 0L ),
                coalesce( sum( s.engagementChecksMissed ), 0L ) )
            FROM ReadingSession s
            WHERE s.reader.id = :readerId
              AND s.activeMillis > 0
            """ )
    ReaderTotals findTotals( @Param( "readerId" ) Long readerId );
}
