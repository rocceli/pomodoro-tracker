package org.pomodoro.domain.blog;

import java.time.Instant;

import org.pomodoro.domain.Domain;
import org.pomodoro.domain.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;
import lombok.experimental.SuperBuilder;

/**
 * How long one reader has spent reading one post.
 *
 * One row per reader per post, resumed on every visit. The fields are bookkeeping for the rules in
 * ReadingTimeTracker, which is where they change; the entity itself only holds them. That split is
 * the opposite of PomodoroSession, which carries its own pause logic - but the reading rules depend
 * on configured intervals, and a component with the configuration injected is easier to test than
 * an entity that has to be handed it on every call.
 *
 * @author EN - Sep 10, 2026
 */
@Entity
@Table( name = "reading_session",
        uniqueConstraints = @UniqueConstraint( name = "reading_session_reader_post_unique",
                columnNames = { "reader_id", "post_id" } ) )
@SuperBuilder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode( callSuper = true, onlyExplicitlyIncluded = true )
@ToString( onlyExplicitlyIncluded = true )
public class ReadingSession extends Domain {

    @ManyToOne( fetch = FetchType.LAZY, optional = false )
    @JoinColumn( name = "reader_id", nullable = false,
            foreignKey = @ForeignKey( name = "reading_session_fk_reader" ) )
    private User reader;

    @ManyToOne( fetch = FetchType.LAZY, optional = false )
    @JoinColumn( name = "post_id", nullable = false,
            foreignKey = @ForeignKey( name = "reading_session_fk_post" ) )
    private BlogPost post;

    @ToString.Include
    @Builder.Default
    @Column( name = "active_millis", nullable = false )
    private Long activeMillis = 0L;

    @Builder.Default
    @Column( name = "max_scroll_percent", nullable = false )
    private Integer maxScrollPercent = 0;

    @ToString.Include
    @Builder.Default
    @Column( name = "completed", nullable = false )
    private Boolean completed = false;

    @Column( name = "completed_at" )
    private Instant completedAt;

    @Column( name = "last_heartbeat_at", nullable = false )
    private Instant lastHeartbeatAt;

    @Builder.Default
    @Column( name = "millis_since_engagement_check", nullable = false )
    private Long millisSinceEngagementCheck = 0L;

    @Column( name = "engagement_check_token", length = 36 )
    private String engagementCheckToken;

    @Column( name = "engagement_check_issued_at" )
    private Instant engagementCheckIssuedAt;

    @Builder.Default
    @Column( name = "engagement_checks_passed", nullable = false )
    private Integer engagementChecksPassed = 0;

    @Builder.Default
    @Column( name = "engagement_checks_missed", nullable = false )
    private Integer engagementChecksMissed = 0;

    public boolean hasPendingEngagementCheck() {

        return engagementCheckToken != null;
    }
}
