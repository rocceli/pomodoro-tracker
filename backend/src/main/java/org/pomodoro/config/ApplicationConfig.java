package org.pomodoro.config;

import java.time.Clock;
import java.util.List;

import org.pomodoro.repository.user.UserRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import lombok.RequiredArgsConstructor;

/**
 * @author EN - Sep 8, 2026
 */
@Configuration
@RequiredArgsConstructor
public class ApplicationConfig {

    private final UserRepository userRepository;

    /**
     * Every account has the same single authority. Authorisation in this application is about
     * ownership - can you touch *this* session - not about roles, and that check lives in the
     * service where the row is loaded.
     */
    @Bean
    public UserDetailsService userDetailsService() {

        return email -> userRepository.findByEmail( email )
                .map( user -> ( org.springframework.security.core.userdetails.UserDetails )
                        org.springframework.security.core.userdetails.User
                                .withUsername( user.getEmail() )
                                .password( user.getPasswordHash() )
                                .authorities( List.of() )
                                .build() )
                .orElseThrow( () -> new UsernameNotFoundException(
                        "No account for that email" ) );
    }


    /**
     * No AuthenticationProvider bean on purpose. Spring Security assembles a
     * DaoAuthenticationProvider from the UserDetailsService and PasswordEncoder beans above;
     * declaring one as well would take that wiring over and only duplicate it.
     */
    @Bean
    public AuthenticationManager authenticationManager( AuthenticationConfiguration configuration )
            throws Exception {

        return configuration.getAuthenticationManager();
    }


    @Bean
    public PasswordEncoder passwordEncoder() {

        return new BCryptPasswordEncoder();
    }


    /**
     * Injected rather than used statically so that a test can freeze it. Everything that stamps a
     * session takes this bean, which is what makes "the server owns the timestamps" testable
     * instead of merely intended.
     */
    @Bean
    public Clock clock() {

        return Clock.systemUTC();
    }
}
