package org.pomodoro.helper.jwt;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import javax.crypto.SecretKey;

import org.pomodoro.domain.user.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

/**
 * Signs and reads the bearer tokens.
 *
 * The token carries the user's email as the subject and their id and display name as claims. It
 * carries no authority list: this application has one kind of user, and putting a permission in a
 * token that lives for twelve hours means a permission that cannot be taken away for twelve hours.
 *
 * @author EN - Sep 8, 2026
 */
@Component
public class JwtHelperImpl implements JwtHelper {

    private static final Logger logger = LoggerFactory.getLogger( JwtHelperImpl.class );

    private final SecretKey signingKey;
    private final long lifeInMilliseconds;

    public JwtHelperImpl(
            @Value( "${jwt.secret}" ) String secret,
            @Value( "${jwt.life-in-milliseconds}" ) long lifeInMilliseconds ) {

        // Keys.hmacShaKeyFor throws if the key is under 256 bits, which is the point: a short
        // JWT_SECRET fails at startup rather than silently signing forgeable tokens.
        this.signingKey = Keys.hmacShaKeyFor( secret.getBytes( StandardCharsets.UTF_8 ) );
        this.lifeInMilliseconds = lifeInMilliseconds;
    }


    @Override
    public String generateToken( User user ) {

        long issuedAt = System.currentTimeMillis();

        return Jwts.builder()
                .subject( user.getEmail() )
                .claim( "userId", user.getId() )
                .claim( "displayName", user.getDisplayName() )
                .issuedAt( new Date( issuedAt ) )
                .expiration( new Date( issuedAt + lifeInMilliseconds ) )
                .signWith( signingKey )
                .compact();
    }


    @Override
    public String extractEmail( String token ) {

        try {
            Claims claims =
                    Jwts.parser()
                            .verifyWith( signingKey )
                            .build()
                            .parseSignedClaims( token )
                            .getPayload();

            return claims.getSubject();
        }
        catch ( ExpiredJwtException e ) {

            // Expected: sessions end. The filter turns this into an ordinary 401.
            return null;
        }
        catch ( JwtException | IllegalArgumentException e ) {

            // Truncated, tampered with, or not a JWT. Nobody to authenticate, so the request
            // carries on unauthenticated and is answered exactly like a request with no token -
            // letting the exception out of the filter would turn garbage input into a 500.
            logger.warn( "Rejected an unusable JWT: {}", e.getMessage() );
            return null;
        }
    }


    @Override
    public long getLifeInMilliseconds() {

        return lifeInMilliseconds;
    }
}
