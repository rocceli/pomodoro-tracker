package org.pomodoro.helper.loggedin;

import org.pomodoro.domain.user.User;
import org.pomodoro.repository.user.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

/**
 * The one place SecurityContextHolder is read.
 *
 * Controllers call this and pass the User down; services take it as a parameter and never reach
 * for the context themselves. That keeps every service a plain object that can be unit tested by
 * handing it a User, with no security context to stand up first.
 *
 * @author EN - Sep 8, 2026
 */
@Component
@RequiredArgsConstructor
public class LoggedInUserHelperImpl implements LoggedInUserHelper {

    private final UserRepository userRepository;

    @Override
    public User getLoggedInUser() {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if ( authentication == null || !authentication.isAuthenticated() ) {

            throw new IllegalStateException(
                    "No authenticated user - this endpoint should be behind the filter chain" );
        }

        String email = authentication.getName();

        return userRepository.findByEmail( email ).orElseThrow(
                () -> new IllegalStateException(
                        "Authenticated as an account that no longer exists" ) );
    }
}
