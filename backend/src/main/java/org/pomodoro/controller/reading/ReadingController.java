package org.pomodoro.controller.reading;

import org.pomodoro.helper.loggedin.LoggedInUserHelper;
import org.pomodoro.service.reading.EngagementRequest;
import org.pomodoro.service.reading.HeartbeatRequest;
import org.pomodoro.service.reading.OpenReadingRequest;
import org.pomodoro.service.reading.ReadingResponse;
import org.pomodoro.service.reading.ReadingService;
import org.pomodoro.service.reading.ReadingSummaryResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Reading time, measured by the server. The page opens a reading session, sends heartbeats while
 * the post is visible, and answers the engagement checks the heartbeats hand back.
 *
 * @author EN - Sep 10, 2026
 */
@RestController
@RequestMapping( "/api/v1/reading" )
@RequiredArgsConstructor
@Tag( name = "Reading", description = "Server measured reading time and engagement checks." )
public class ReadingController {

    private final ReadingService readingService;
    private final LoggedInUserHelper loggedInUserHelper;

    @Operation(
            summary = "Open or resume reading a post",
            description = "Idempotent: every visit resumes the caller's one session for the post. "
                    + "Time since the last visit is never credited. 404 for an unknown post." )
    @PostMapping
    public ResponseEntity<ReadingResponse> open( @Valid @RequestBody OpenReadingRequest request ) {

        return ResponseEntity.ok(
                readingService.open( loggedInUserHelper.getLoggedInUser(), request.getPostId() ) );
    }


    @Operation(
            summary = "The post is still on screen",
            description = "Carries only the scroll position. The server credits the time since the "
                    + "previous heartbeat, capped at one interval plus grace, and may issue an "
                    + "engagement check in the response." )
    @PostMapping( "/{readingId}/heartbeat" )
    public ResponseEntity<ReadingResponse> heartbeat(
            @PathVariable Long readingId, @Valid @RequestBody HeartbeatRequest request ) {

        return ResponseEntity.ok( readingService.heartbeat(
                loggedInUserHelper.getLoggedInUser(), readingId, request ) );
    }


    @Operation(
            summary = "Answer an engagement check",
            description = "Hands back the token from the check. 409 if that check was already "
                    + "answered or replaced." )
    @PostMapping( "/{readingId}/engagement" )
    public ResponseEntity<ReadingResponse> confirmEngagement(
            @PathVariable Long readingId, @Valid @RequestBody EngagementRequest request ) {

        return ResponseEntity.ok( readingService.confirmEngagement(
                loggedInUserHelper.getLoggedInUser(), readingId, request ) );
    }


    @Operation(
            summary = "Reading summary",
            description = "The caller's totals and recent posts, and the posts that hold readers "
                    + "longest across everybody." )
    @GetMapping( "/summary" )
    public ResponseEntity<ReadingSummaryResponse> summary() {

        return ResponseEntity.ok( readingService.summary( loggedInUserHelper.getLoggedInUser() ) );
    }
}
