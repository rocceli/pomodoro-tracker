package org.pomodoro.domain.user;

import org.pomodoro.domain.Domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;
import lombok.experimental.SuperBuilder;

/**
 * An account. Email is the login identity and is stored trimmed and lower cased, so the unique
 * constraint on it is what makes "A@b.com" and "a@b.com" the same person.
 *
 * There is deliberately no role model: every user of this application can do exactly one thing,
 * which is manage their own sessions.
 *
 * @author EN - Sep 8, 2026
 */
@Entity
@Table( name = "app_user" )
@SuperBuilder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode( callSuper = true, onlyExplicitlyIncluded = true )
@ToString( onlyExplicitlyIncluded = true )
public class User extends Domain {

    @ToString.Include
    @Column( name = "email", nullable = false, unique = true, length = 255 )
    private String email;

    // Never logged and never returned by any DTO.
    @Column( name = "password_hash", nullable = false, length = 255 )
    private String passwordHash;

    @ToString.Include
    @Column( name = "display_name", nullable = false, length = 64 )
    private String displayName;
}
