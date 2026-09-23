package org.pomodoro.controller.session;

import org.pomodoro.helper.loggedin.LoggedInUserHelper;
import org.pomodoro.service.session.SessionResponse;
import org.pomodoro.service.session.SessionService;
import org.pomodoro.service.session.StartSessionRequest;
import org.pomodoro.service.shared.PageResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Sessions belong to the caller, always. There is no user id anywhere in these paths: the account
 * comes from the bearer token, so there is no id for a caller to swap for somebody else's.
 *
 * @author EN - Sep 8, 2026
 */
@RestController
@RequestMapping( "/api/v1/sessions" )
@RequiredArgsConstructor
@Tag( name = "Sessions", description = "Start, finish and list pomodoro sessions." )
public class SessionController {

    private static final int MAXIMUM_PAGE_SIZE = 100;

    private final SessionService sessionService;
    private final LoggedInUserHelper loggedInUserHelper;

    @Operation(
            summary = "Start a session",
            description = "The server sets startedAt. 409 if one is already running, "
                    + "422 if the duration is outside the configured bounds." )
    @PostMapping
    public ResponseEntity<SessionResponse> start(
            @Valid @RequestBody StartSessionRequest request ) {

        SessionResponse response =
                sessionService.start( loggedInUserHelper.getLoggedInUser(), request );

        return ResponseEntity.status( HttpStatus.CREATED ).body( response );
    }


    @Operation(
            summary = "Pause a session",
            description = "The server stamps when the pause began. The session keeps the caller's "
                    + "one active slot while it is paused. 409 if it is already paused or has "
                    + "finished." )
    @PostMapping( "/{sessionId}/pause" )
    public ResponseEntity<SessionResponse> pause( @PathVariable Long sessionId ) {

        return ResponseEntity.ok(
                sessionService.pause( loggedInUserHelper.getLoggedInUser(), sessionId ) );
    }


    @Operation(
            summary = "Resume a paused session",
            description = "Banks the pause that just ended, so the time spent paused never counts "
                    + "as focus. 409 if the session is not paused." )
    @PostMapping( "/{sessionId}/resume" )
    public ResponseEntity<SessionResponse> resume( @PathVariable Long sessionId ) {

        return ResponseEntity.ok(
                sessionService.resume( loggedInUserHelper.getLoggedInUser(), sessionId ) );
    }


    @Operation(
            summary = "Complete a session",
            description = "The server sets endedAt. 409 if it has already finished." )
    @PostMapping( "/{sessionId}/complete" )
    public ResponseEntity<SessionResponse> complete( @PathVariable Long sessionId ) {

        return ResponseEntity.ok(
                sessionService.complete( loggedInUserHelper.getLoggedInUser(), sessionId ) );
    }


    @Operation(
            summary = "Abandon a session",
            description = "Records that the interval was given up on. Counts against the "
                    + "completion rate but not against the streak." )
    @PostMapping( "/{sessionId}/abandon" )
    public ResponseEntity<SessionResponse> abandon( @PathVariable Long sessionId ) {

        return ResponseEntity.ok(
                sessionService.abandon( loggedInUserHelper.getLoggedInUser(), sessionId ) );
    }


    @Operation(
            summary = "The session currently held",
            description = "200 with the running or paused session, or 204 when there is none. "
                    + "This is what lets a reloaded tab pick a running timer back up." )
    @GetMapping( "/active" )
    public ResponseEntity<SessionResponse> active() {

        return sessionService.findActive( loggedInUserHelper.getLoggedInUser() )
                .map( ResponseEntity::ok )
                .orElseGet( () -> ResponseEntity.noContent().build() );
    }


    @Operation( summary = "Session history, newest first" )
    @GetMapping
    public ResponseEntity<PageResponse<SessionResponse>> history(
            @RequestParam( defaultValue = "0" ) int page,
            @RequestParam( defaultValue = "20" ) int size ) {

        int requestedSize = Math.clamp( size, 1, MAXIMUM_PAGE_SIZE );

        return ResponseEntity.ok( PageResponse.from( sessionService.findHistory(
                loggedInUserHelper.getLoggedInUser(),
                PageRequest.of( Math.max( page, 0 ), requestedSize ) ) ) );
    }
}
