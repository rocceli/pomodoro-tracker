package org.pomodoro.service.session;

import java.time.Clock;
import java.util.Optional;

import org.pomodoro.domain.session.PomodoroSession;
import org.pomodoro.domain.session.SessionStatus;
import org.pomodoro.domain.user.User;
import org.pomodoro.repository.session.SessionRepository;
import org.pomodoro.service.shared.exception.ConflictException;
import org.pomodoro.service.shared.exception.NotFoundException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

/**
 * Owns the lifecycle of a session, and with it the project's central rule: the server writes every
 * timestamp.
 *
 * The browser is not a trustworthy clock. A background tab has its timers throttled, a sleeping
 * laptop stops firing them altogether, and the system clock is a thing the user can simply change.
 * So the API takes "I am starting" and "I have finished" as events and stamps them itself with
 * Clock.instant(). Elapsed time is then a difference between two numbers the server wrote, and
 * inflating your focus time means keeping the request open for real.
 *
 * Pausing works the same way and for the same reason. The API is told "I am pausing" and "I am
 * carrying on", and it stamps both; the session banks how long it was paused so that focus time
 * remains a subtraction over server written timestamps. A paused session still occupies the
 * caller's one active slot, so pausing is not a back door to running two timers at once.
 *
 * Clock is injected rather than called statically so the tests can hand it a fixed one and assert
 * on exact durations.
 *
 * @author EN - Sep 8, 2026
 */
@Service
@RequiredArgsConstructor
public class SessionServiceImpl implements SessionService {

    private final SessionRepository sessionRepository;
    private final StartSessionRequestValidator startSessionRequestValidator;
    private final Clock clock;

    @Override
    @Transactional
    public SessionResponse start( User user, StartSessionRequest request ) {

        startSessionRequestValidator.validate( request.getPlannedDurationSeconds() );

        // One timer per person, paused ones included. The partial unique index in V2__pause.sql
        // enforces this too, for the case where two requests race past this check; the check is
        // here so the ordinary path gets a 409 with a sentence rather than a constraint violation.
        sessionRepository.findByUserIdAndStatusIn( user.getId(), SessionStatus.UNFINISHED )
                .ifPresent( held -> {

                    throw new ConflictException( held.isPaused()
                            ? "A session is paused. Resume, complete or abandon it first."
                            : "A session is already running. Complete or abandon it first." );
                } );

        PomodoroSession session =
                PomodoroSession.builder()
                        .user( user )
                        .type( request.getType() )
                        .status( SessionStatus.ACTIVE )
                        .plannedDurationSeconds( request.getPlannedDurationSeconds() )
                        .startedAt( clock.instant() )
                        .build();

        return SessionResponse.from( sessionRepository.save( session ) );
    }


    @Override
    @Transactional
    public SessionResponse pause( User user, Long sessionId ) {

        PomodoroSession session = unfinishedSession( user, sessionId );

        if ( session.isPaused() ) {

            throw new ConflictException( "That session is already paused." );
        }

        session.pause( clock.instant() );

        return SessionResponse.from( sessionRepository.save( session ) );
    }


    @Override
    @Transactional
    public SessionResponse resume( User user, Long sessionId ) {

        PomodoroSession session = unfinishedSession( user, sessionId );

        if ( !session.isPaused() ) {

            throw new ConflictException( "That session is already running." );
        }

        session.resume( clock.instant() );

        return SessionResponse.from( sessionRepository.save( session ) );
    }


    @Override
    @Transactional
    public SessionResponse complete( User user, Long sessionId ) {

        return finish( user, sessionId, SessionStatus.COMPLETED );
    }


    @Override
    @Transactional
    public SessionResponse abandon( User user, Long sessionId ) {

        return finish( user, sessionId, SessionStatus.ABANDONED );
    }


    @Override
    @Transactional( readOnly = true )
    public Optional<SessionResponse> findActive( User user ) {

        return sessionRepository
                .findByUserIdAndStatusIn( user.getId(), SessionStatus.UNFINISHED )
                .map( SessionResponse::from );
    }


    @Override
    @Transactional( readOnly = true )
    public Page<SessionResponse> findHistory( User user, Pageable pageable ) {

        return sessionRepository
                .findByUserIdOrderByStartedAtDesc( user.getId(), pageable )
                .map( SessionResponse::from );
    }


    private SessionResponse finish( User user, Long sessionId, SessionStatus finishedStatus ) {

        PomodoroSession session = unfinishedSession( user, sessionId );

        session.finish( finishedStatus, clock.instant() );

        return SessionResponse.from( sessionRepository.save( session ) );
    }


    /**
     * Loads a session the caller may still act on. Every transition - pause, resume, complete,
     * abandon - starts here, so "you cannot touch a session that is over" is stated once.
     */
    private PomodoroSession unfinishedSession( User user, Long sessionId ) {

        PomodoroSession session = ownedSession( user, sessionId );

        if ( session.getStatus().isFinished() ) {

            throw new ConflictException(
                    "That session has already been " + session.getStatus().name().toLowerCase()
                            + "." );
        }

        return session;
    }


    /**
     * Loads a session and checks it belongs to the caller.
     *
     * Somebody else's session is reported as missing rather than forbidden. A 403 would confirm
     * the id is real, and a caller who is not allowed to read the row has no business finding out
     * whether it exists.
     */
    private PomodoroSession ownedSession( User user, Long sessionId ) {

        return sessionRepository.findById( sessionId )
                .filter( session -> session.getUser().getId().equals( user.getId() ) )
                .orElseThrow( () -> new NotFoundException( "No session with that id." ) );
    }
}
