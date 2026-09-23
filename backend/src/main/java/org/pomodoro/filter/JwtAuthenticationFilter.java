package org.pomodoro.filter;

import java.io.IOException;

import org.pomodoro.helper.jwt.JwtHelper;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

/**
 * Reads the Authorization header and, when it holds a valid token, puts the user in the security
 * context for the rest of the request.
 *
 * It never rejects anything itself. A request with no token, a stale token or a forged one simply
 * stays anonymous, and the filter chain answers it the same way either side of this filter -
 * RestAuthenticationEntryPoint returns the 401.
 *
 * @author EN - Sep 8, 2026
 */
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtHelper jwtHelper;
    private final UserDetailsService userDetailsService;

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain ) throws ServletException, IOException {

        String authorizationHeader = request.getHeader( "Authorization" );

        if ( authorizationHeader == null || !authorizationHeader.startsWith( BEARER_PREFIX ) ) {

            filterChain.doFilter( request, response );
            return;
        }

        String token = authorizationHeader.substring( BEARER_PREFIX.length() );
        String email = jwtHelper.extractEmail( token );

        if ( email != null && SecurityContextHolder.getContext().getAuthentication() == null ) {

            try {
                UserDetails userDetails = userDetailsService.loadUserByUsername( email );

                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(
                                userDetails,
                                null,
                                userDetails.getAuthorities() );

                authentication.setDetails(
                        new WebAuthenticationDetailsSource().buildDetails( request ) );

                SecurityContextHolder.getContext().setAuthentication( authentication );
            }
            catch ( UsernameNotFoundException e ) {

                // A token signed for an account that has since been deleted. Stay anonymous.
                logger.warn( "Token presented for an unknown account" );
            }
        }

        filterChain.doFilter( request, response );
    }
}
