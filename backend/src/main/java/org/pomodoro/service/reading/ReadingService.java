package org.pomodoro.service.reading;

import org.pomodoro.domain.user.User;

/**
 * @author EN - Sep 10, 2026
 */
public interface ReadingService {

    /**
     * Starts or resumes the caller's reading of a post. Idempotent: opening a post twice resumes
     * the one session rather than starting a second clock.
     */
    ReadingResponse open( User reader, Long postId );


    ReadingResponse heartbeat( User reader, Long readingId, HeartbeatRequest request );


    ReadingResponse confirmEngagement( User reader, Long readingId, EngagementRequest request );


    ReadingSummaryResponse summary( User reader );
}
