package org.pomodoro.controller.blog;

import org.pomodoro.helper.loggedin.LoggedInUserHelper;
import org.pomodoro.repository.blog.ReadingProgressFilter;
import org.pomodoro.service.blog.BlogService;
import org.pomodoro.service.blog.PostResponse;
import org.pomodoro.service.shared.PageResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

/**
 * @author EN - Sep 10, 2026
 */
@RestController
@RequestMapping( "/api/v1/blog/posts" )
@RequiredArgsConstructor
@Tag( name = "Blog", description = "Search and read posts, with the caller's progress on each." )
public class BlogController {

    private final BlogService blogService;
    private final LoggedInUserHelper loggedInUserHelper;

    @Value( "${blog.search.maximum-page-size}" )
    private Integer maximumPageSize;

    @Operation(
            summary = "Search posts, newest first",
            description = "Every filter is optional. `keyword` matches the title, summary or body; "
                    + "`maxReadingMinutes` keeps posts estimated at no more than that; `progress` "
                    + "is ALL, UNREAD, IN_PROGRESS or FINISHED, relative to the caller." )
    @GetMapping
    public ResponseEntity<PageResponse<PostResponse>> search(
            @RequestParam( required = false ) String keyword,
            @RequestParam( required = false ) Integer maxReadingMinutes,
            @RequestParam( required = false ) ReadingProgressFilter progress,
            @RequestParam( defaultValue = "0" ) int page,
            @RequestParam( defaultValue = "10" ) int size ) {

        return ResponseEntity.ok( PageResponse.from( blogService.search(
                loggedInUserHelper.getLoggedInUser(),
                keyword,
                maxReadingMinutes,
                progress,
                PageRequest.of( Math.max( page, 0 ), Math.clamp( size, 1, maximumPageSize ) ) ) ) );
    }


    @Operation( summary = "One post, with its body" )
    @GetMapping( "/{slug}" )
    public ResponseEntity<PostResponse> findBySlug( @PathVariable String slug ) {

        return ResponseEntity.ok(
                blogService.findBySlug( loggedInUserHelper.getLoggedInUser(), slug ) );
    }
}
