package org.pomodoro.config;

import java.io.IOException;
import java.time.Instant;

import org.pomodoro.service.shared.exception.ApiError;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

/**
 * Answers an unauthenticated request to a protected endpoint.
 *
 * Without this Spring Security returns an empty 401 with a WWW-Authenticate header, which a
 * fetch based client cannot tell apart from a network failure. Returning the same ApiError body
 * the controllers use means the frontend has exactly one error shape to handle.
 *
 * @author EN - Sep 8, 2026
 */
@Component
@RequiredArgsConstructor
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException authException ) throws IOException {

        ApiError body =
                ApiError.builder()
                        .timestamp( Instant.now() )
                        .status( HttpStatus.UNAUTHORIZED.value() )
                        .error( HttpStatus.UNAUTHORIZED.getReasonPhrase() )
                        .message( "Authentication is required." )
                        .path( request.getRequestURI() )
                        .build();

        response.setStatus( HttpStatus.UNAUTHORIZED.value() );
        response.setContentType( MediaType.APPLICATION_JSON_VALUE );
        objectMapper.writeValue( response.getOutputStream(), body );
    }
}
