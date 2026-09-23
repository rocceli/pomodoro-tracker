package org.pomodoro.service.session;

import java.util.Optional;

import org.pomodoro.domain.user.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * @author EN - Sep 8, 2026
 */
public interface SessionService {

    SessionResponse start( User user, StartSessionRequest request );


    SessionResponse pause( User user, Long sessionId );


    SessionResponse resume( User user, Long sessionId );


    SessionResponse complete( User user, Long sessionId );


    SessionResponse abandon( User user, Long sessionId );


    Optional<SessionResponse> findActive( User user );


    Page<SessionResponse> findHistory( User user, Pageable pageable );
}
