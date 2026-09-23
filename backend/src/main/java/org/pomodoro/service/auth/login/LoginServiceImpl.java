package org.pomodoro.service.auth.login;

import java.util.Locale;

import org.pomodoro.domain.user.User;
import org.pomodoro.helper.jwt.JwtHelper;
import org.pomodoro.repository.user.UserRepository;
import org.pomodoro.service.auth.register.AuthResponse;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

/**
 * @author EN - Sep 8, 2026
 */
@Service
@RequiredArgsConstructor
public class LoginServiceImpl implements LoginService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final JwtHelper jwtHelper;

    @Override
    @Transactional( readOnly = true )
    public AuthResponse authenticate( LoginRequest request ) {

        String email = request.getEmail() == null
                ? null
                : request.getEmail().trim().toLowerCase( Locale.ROOT );

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken( email, request.getPassword() ) );
        }
        catch ( AuthenticationException e ) {

            // One message for "no such account" and for "wrong password". Telling them apart
            // turns the login form into a way to find out who has an account here.
            throw new BadCredentialsException( "Incorrect email or password." );
        }

        User user = userRepository.findByEmail( email ).orElseThrow(
                () -> new BadCredentialsException( "Incorrect email or password." ) );

        return AuthResponse.builder()
                .token( jwtHelper.generateToken( user ) )
                .expiresInSeconds( jwtHelper.getLifeInMilliseconds() / 1000 )
                .userId( user.getId() )
                .email( user.getEmail() )
                .displayName( user.getDisplayName() )
                .build();
    }
}
