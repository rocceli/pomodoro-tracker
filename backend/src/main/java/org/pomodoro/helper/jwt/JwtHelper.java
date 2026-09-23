package org.pomodoro.helper.jwt;

import org.pomodoro.domain.user.User;

/**
 * @author EN - Sep 8, 2026
 */
public interface JwtHelper {

    String generateToken( User user );


    /**
     * The subject claim - the user's email - or null if the token is missing, expired, tampered
     * with or not a JWT at all. Callers get one answer for "no usable token" rather than a choice
     * of exceptions to catch.
     */
    String extractEmail( String token );


    long getLifeInMilliseconds();
}
