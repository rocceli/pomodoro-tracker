package org.pomodoro.service.reading;

import java.time.Clock;
import java.time.Instant;

import org.pomodoro.domain.blog.ReadingSession;
import org.pomodoro.domain.user.User;
import org.pomodoro.repository.blog.BlogPostRepository;
import org.pomodoro.repository.blog.PostEngagementRow;
import org.pomodoro.repository.blog.ReaderTotals;
import org.pomodoro.repository.blog.ReadingHistoryRow;
import org.pomodoro.repository.blog.ReadingSessionRepository;
import org.pomodoro.service.reading.ReadingSummaryResponse.MostRead;
import org.pomodoro.service.reading.ReadingSummaryResponse.RecentReading;
import org.pomodoro.service.shared.exception.ConflictException;
import org.pomodoro.service.shared.exception.NotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

/**
 * Loads and saves reading sessions around the rules in ReadingTimeTracker, and stamps every change
 * with the injected Clock - the same Clock the pomodoro sessions use, for the same reason.
 *
 * @author EN - Sep 10, 2026
 */
@Service
@RequiredArgsConstructor
public class ReadingServiceImpl implements ReadingService {

    private final BlogPostRepository blogPostRepository;
    private final ReadingSessionRepository readingSessionRepository;
    private final ReadingTimeTracker readingTimeTracker;
    private final ReadingRules readingRules;
    private final Clock clock;

    @Value( "${blog.summary.recent-reading-limit}" )
    private Integer recentReadingLimit;

    @Value( "${blog.summary.most-read-limit}" )
    private Integer mostReadLimit;

    @Override
    @Transactional
    public ReadingResponse open( User reader, Long postId ) {

        if ( !blogPostRepository.existsById( postId ) ) {

            throw new NotFoundException( "No post with that id." );
        }

        Instant now = clock.instant();

        readingSessionRepository.insertIfAbsent( reader.getId(), postId, now );

        // Locked, like a heartbeat: resuming writes lastHeartbeatAt, and a heartbeat from another
        // tab must not be credited against the value this is about to replace.
        ReadingSession session =
                readingSessionRepository.findByReaderAndPostForUpdate( reader.getId(), postId )
                        .orElseThrow( () -> new IllegalStateException(
                                "The reading session was upserted but cannot be read back" ) );

        readingTimeTracker.resume( session, now );

        return responseFor( readingSessionRepository.save( session ), now );
    }


    @Override
    @Transactional
    public ReadingResponse heartbeat( User reader, Long readingId, HeartbeatRequest request ) {

        ReadingSession session = lockOwnedSession( reader, readingId );

        // Read after the lock is held, so heartbeats for one session are credited in the order
        // they were serialised.
        Instant now = clock.instant();

        readingTimeTracker.recordHeartbeat( session, request.getScrollPercent(), now );

        return responseFor( readingSessionRepository.save( session ), now );
    }


    @Override
    @Transactional
    public ReadingResponse confirmEngagement(
            User reader, Long readingId, EngagementRequest request ) {

        ReadingSession session = lockOwnedSession( reader, readingId );
        Instant now = clock.instant();

        if ( !readingTimeTracker.confirmEngagement( session, request.getToken(), now ) ) {

            // Most often a second tab answering a check the first already answered.
            throw new ConflictException(
                    "That check has already been answered, or a newer one has replaced it." );
        }

        return responseFor( readingSessionRepository.save( session ), now );
    }


    /**
     * Three queries in the three styles, each where it fits: the totals and the recent list are
     * HQL with a fixed shape, and the community report is native SQL for its median.
     */
    @Override
    @Transactional( readOnly = true )
    public ReadingSummaryResponse summary( User reader ) {

        ReaderTotals totals = readingSessionRepository.findTotals( reader.getId() );

        long checksPassed = totals.engagementChecksPassed();
        long checksMissed = totals.engagementChecksMissed();
        long checksIssued = checksPassed + checksMissed;

        return ReadingSummaryResponse.builder()
                .postsStarted( totals.postsStarted() )
                .postsFinished( totals.postsFinished() )
                .totalActiveSeconds( totals.activeMillis() / 1000 )
                .engagementChecksPassed( checksPassed )
                .engagementChecksMissed( checksMissed )
                .engagementRate( checksIssued == 0 ? null : ( double ) checksPassed / checksIssued )
                .recent( readingSessionRepository
                        .findRecentReading( reader.getId(), Limit.of( recentReadingLimit ) )
                        .stream()
                        .map( this::toRecentReading )
                        .toList() )
                .mostRead( blogPostRepository.findMostRead( mostReadLimit ).stream()
                        .map( this::toMostRead )
                        .toList() )
                .build();
    }


    /**
     * Somebody else's session is reported as missing rather than forbidden, as everywhere else in
     * this API: the id is in the URL, and a 403 would confirm it is real.
     */
    private ReadingSession lockOwnedSession( User reader, Long readingId ) {

        return readingSessionRepository.findByIdForUpdate( readingId )
                .filter( session -> session.getReader().getId().equals( reader.getId() ) )
                .orElseThrow( () -> new NotFoundException( "No reading session with that id." ) );
    }


    private ReadingResponse responseFor( ReadingSession session, Instant now ) {

        ReadingResponse.EngagementCheck engagementCheck = session.hasPendingEngagementCheck()
                ? ReadingResponse.EngagementCheck.builder()
                        .token( session.getEngagementCheckToken() )
                        .secondsRemaining(
                                readingTimeTracker.engagementCheckSecondsRemaining( session, now ) )
                        .timeoutSeconds( readingRules.engagementCheckTimeoutSeconds() )
                        .build()
                : null;

        return ReadingResponse.builder()
                .id( session.getId() )
                .postId( session.getPost().getId() )
                .activeSeconds( session.getActiveMillis() / 1000 )
                .secondsRequiredToComplete(
                        readingRules.secondsRequiredToComplete( session.getPost().getWordCount() ) )
                .maxScrollPercent( session.getMaxScrollPercent() )
                .completionScrollPercent( readingRules.completionScrollPercent() )
                .completed( session.getCompleted() )
                .completedAt( session.getCompletedAt() )
                .timerPaused( readingTimeTracker.isPaused( session, now ) )
                .heartbeatIntervalSeconds( readingRules.heartbeatIntervalSeconds() )
                .engagementCheck( engagementCheck )
                .engagementChecksPassed( session.getEngagementChecksPassed() )
                .engagementChecksMissed( session.getEngagementChecksMissed() )
                .build();
    }


    private RecentReading toRecentReading( ReadingHistoryRow row ) {

        return RecentReading.builder()
                .postId( row.postId() )
                .slug( row.slug() )
                .title( row.title() )
                .activeSeconds( row.activeMillis() / 1000 )
                .completed( row.completed() )
                .lastReadAt( row.lastReadAt() )
                .build();
    }


    private MostRead toMostRead( PostEngagementRow row ) {

        return MostRead.builder()
                .postId( row.postId() )
                .slug( row.slug() )
                .title( row.title() )
                .readers( row.readers() )
                .finishedReaders( row.finishedReaders() )
                .totalActiveSeconds( row.totalActiveSeconds() )
                .medianActiveSeconds( Math.round( row.medianActiveSeconds() ) )
                .build();
    }
}
