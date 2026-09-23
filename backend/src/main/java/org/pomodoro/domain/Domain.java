package org.pomodoro.domain;

import java.time.Instant;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

/**
 * Identity and audit columns shared by every entity.
 *
 * Timestamps are Instant rather than LocalDateTime on purpose: the column is TIMESTAMPTZ and an
 * Instant is a single unambiguous point on the timeline, so the value does not change meaning when
 * the server, the database and the browser sit in different time zones.
 *
 * @author EN - Sep 8, 2026
 */
@MappedSuperclass
@SuperBuilder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode( onlyExplicitlyIncluded = true )
public class Domain {

    @Id
    @GeneratedValue( strategy = GenerationType.IDENTITY )
    @EqualsAndHashCode.Include
    private Long id;

    @CreationTimestamp
    @Column( name = "created_at", updatable = false, nullable = false )
    private Instant createdAt;

    @UpdateTimestamp
    @Column( name = "updated_at", nullable = false )
    private Instant updatedAt;
}
