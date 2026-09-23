package org.pomodoro.controller.analytics;

import java.time.DateTimeException;
import java.time.ZoneId;

import org.pomodoro.helper.loggedin.LoggedInUserHelper;
import org.pomodoro.service.analytics.AnalyticsResponse;
import org.pomodoro.service.analytics.AnalyticsService;
import org.pomodoro.service.shared.exception.ValidationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

/**
 * @author EN - Sep 8, 2026
 */
@RestController
@RequestMapping( "/api/v1/analytics" )
@RequiredArgsConstructor
@Tag( name = "Analytics", description = "Daily and weekly focus totals, streaks and completion." )
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final LoggedInUserHelper loggedInUserHelper;

    @Value( "${analytics.default-days}" )
    private Integer defaultDays;

    @Value( "${analytics.maximum-days}" )
    private Integer maximumDays;

    @Operation(
            summary = "Focus summary",
            description = "`zoneId` is an IANA zone such as Africa/Nairobi and decides which "
                    + "calendar day each session is counted on. It defaults to UTC, which is "
                    + "almost never what the user means - send Intl.DateTimeFormat()"
                    + ".resolvedOptions().timeZone." )
    @GetMapping
    public ResponseEntity<AnalyticsResponse> summary(
            @RequestParam( required = false ) Integer days,
            @RequestParam( required = false ) String zoneId ) {

        return ResponseEntity.ok( analyticsService.summarise(
                loggedInUserHelper.getLoggedInUser(),
                parseZone( zoneId ),
                clampDays( days ) ) );
    }


    private ZoneId parseZone( String zoneId ) {

        if ( zoneId == null || zoneId.isBlank() ) {

            return ZoneId.of( "UTC" );
        }

        try {
            return ZoneId.of( zoneId );
        }
        catch ( DateTimeException e ) {

            throw ValidationException.of( "zoneId", "That is not a known time zone." );
        }
    }


    private int clampDays( Integer days ) {

        if ( days == null ) {

            return defaultDays;
        }

        return Math.clamp( days.longValue(), 1, maximumDays );
    }
}
