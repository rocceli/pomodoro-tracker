package org.pomodoro.service.blog;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.pomodoro.domain.blog.BlogPost;
import org.pomodoro.domain.blog.ReadingSession;
import org.pomodoro.domain.user.User;
import org.pomodoro.repository.blog.BlogPostRepository;
import org.pomodoro.repository.blog.BlogPostSearchCriteria;
import org.pomodoro.repository.blog.ReadingProgressFilter;
import org.pomodoro.repository.blog.ReadingSessionRepository;
import org.pomodoro.service.reading.ReadingRules;
import org.pomodoro.service.shared.exception.NotFoundException;
import org.pomodoro.service.shared.exception.ValidationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

/**
 * @author EN - Sep 10, 2026
 */
@Service
@RequiredArgsConstructor
public class BlogServiceImpl implements BlogService {

    private final BlogPostRepository blogPostRepository;
    private final ReadingSessionRepository readingSessionRepository;
    private final ReadingRules readingRules;

    @Override
    @Transactional( readOnly = true )
    public Page<PostResponse> search(
            User reader,
            String keyword,
            Integer maxReadingMinutes,
            ReadingProgressFilter progress,
            Pageable pageable ) {

        if ( maxReadingMinutes != null && maxReadingMinutes < 1 ) {

            throw ValidationException.of(
                    "maxReadingMinutes", "The reading time filter must be at least 1 minute." );
        }

        BlogPostSearchCriteria criteria =
                BlogPostSearchCriteria.builder()
                        .keyword( keyword )
                        .maximumWordCount( maxReadingMinutes == null
                                ? null
                                : readingRules.maximumWordCountFor( maxReadingMinutes ) )
                        .readerId( reader.getId() )
                        .progress( progress == null ? ReadingProgressFilter.ALL : progress )
                        .build();

        Page<BlogPost> posts = blogPostRepository.search( criteria, pageable );

        Map<Long, ReadingSession> sessionsByPostId = sessionsByPostId( reader, posts.getContent() );

        return posts.map( post -> toResponse( post, sessionsByPostId.get( post.getId() ), false ) );
    }


    @Override
    @Transactional( readOnly = true )
    public PostResponse findBySlug( User reader, String slug ) {

        BlogPost post = blogPostRepository.findBySlug( slug )
                .orElseThrow( () -> new NotFoundException( "No post at that address." ) );

        ReadingSession session =
                readingSessionRepository.findByReaderIdAndPostId( reader.getId(), post.getId() )
                        .orElse( null );

        return toResponse( post, session, true );
    }


    private Map<Long, ReadingSession> sessionsByPostId( User reader, List<BlogPost> posts ) {

        if ( posts.isEmpty() ) {

            return Map.of();
        }

        List<Long> postIds = posts.stream().map( BlogPost::getId ).toList();

        // Reading the id off the lazy post does not load it: Hibernate keeps the id on the proxy.
        return readingSessionRepository.findByReaderAndPostIds( reader.getId(), postIds ).stream()
                .collect( Collectors.toMap(
                        session -> session.getPost().getId(), Function.identity() ) );
    }


    private PostResponse toResponse( BlogPost post, ReadingSession session, boolean withBody ) {

        long activeSeconds = session == null ? 0L : session.getActiveMillis() / 1000;

        return PostResponse.builder()
                .id( post.getId() )
                .slug( post.getSlug() )
                .title( post.getTitle() )
                .summary( post.getSummary() )
                .body( withBody ? post.getBody() : null )
                .authorName( post.getAuthorName() )
                .publishedAt( post.getPublishedAt() )
                .wordCount( post.getWordCount() )
                .estimatedReadingMinutes(
                        readingRules.estimatedReadingMinutes( post.getWordCount() ) )
                .myActiveSeconds( activeSeconds )
                .myProgress( progressOf( session ) )
                .build();
    }


    /**
     * The same three states the Criteria search filters on, decided the same way: no credited time
     * is unread, however many times the post was opened.
     */
    private ReadingProgress progressOf( ReadingSession session ) {

        if ( session == null || session.getActiveMillis() == 0 ) {

            return ReadingProgress.UNREAD;
        }

        return Boolean.TRUE.equals( session.getCompleted() )
                ? ReadingProgress.FINISHED
                : ReadingProgress.IN_PROGRESS;
    }
}
