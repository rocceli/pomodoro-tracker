package org.pomodoro.service.auth.register;

import java.util.Locale;

import org.pomodoro.domain.user.User;
import org.pomodoro.helper.jwt.JwtHelper;
import org.pomodoro.repository.user.UserRepository;
import org.pomodoro.service.shared.exception.ConflictException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

/**
 * @author EN - Sep 8, 2026
 */
@Service
@RequiredArgsConstructor
public class RegisterServiceImpl implements RegisterService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtHelper jwtHelper;
    private final RegisterRequestValidator registerRequestValidator;

    @Override
    @Transactional
    public AuthResponse register( RegisterRequest request ) {

        String email = normaliseEmail( request.getEmail() );
        String displayName = request.getDisplayName() == null
                ? null
                : request.getDisplayName().trim();

        registerRequestValidator.validate( email, request.getPassword(), displayName );

        if ( userRepository.existsByEmail( email ) ) {

            throw new ConflictException( "That email address is already registered." );
        }

        User user =
                User.builder()
                        .email( email )
                        .displayName( displayName )
                        .passwordHash( passwordEncoder.encode( request.getPassword() ) )
                        .build();

        User savedUser = userRepository.save( user );

        return AuthResponse.builder()
                .token( jwtHelper.generateToken( savedUser ) )
                .expiresInSeconds( jwtHelper.getLifeInMilliseconds() / 1000 )
                .userId( savedUser.getId() )
                .email( savedUser.getEmail() )
                .displayName( savedUser.getDisplayName() )
                .build();
    }


    /**
     * Email is the login identity, so it is stored in one canonical form. Without this the unique
     * constraint would happily hold "A@b.com" and "a@b.com" as two accounts, and the second one
     * could never log in reliably.
     */
    private String normaliseEmail( String email ) {

        return email == null ? null : email.trim().toLowerCase( Locale.ROOT );
    }
}
