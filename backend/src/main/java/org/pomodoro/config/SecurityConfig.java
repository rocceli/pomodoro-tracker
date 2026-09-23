package org.pomodoro.config;

import java.util.Arrays;
import java.util.List;

import org.pomodoro.filter.JwtAuthenticationFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import lombok.RequiredArgsConstructor;

/**
 * Stateless bearer token security.
 *
 * The permitAll list is explicit and everything else requires authentication, so a new endpoint is
 * protected by default: forgetting to add it here fails closed, not open.
 *
 * CSRF is disabled because there is no cookie and no session - the credential is a header the
 * browser never attaches on its own, which is what a CSRF token would otherwise be defending.
 *
 * @author EN - Sep 8, 2026
 */
@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final RestAuthenticationEntryPoint restAuthenticationEntryPoint;

    @Value( "${cors.allowed-origins}" )
    private String[] allowedOrigins;

    @Bean
    SecurityFilterChain securityFilterChain( HttpSecurity http ) throws Exception {

        http
                .csrf( csrf -> csrf.disable() )

                .cors( cors -> cors.configurationSource( corsConfigurationSource() ) )

                .authorizeHttpRequests(
                        authorize -> authorize
                                .requestMatchers( HttpMethod.OPTIONS, "/**" ).permitAll()
                                .requestMatchers(
                                        "/api/v1/auth/register",
                                        "/api/v1/auth/login",
                                        "/actuator/health",
                                        "/v3/api-docs/**",
                                        "/swagger-ui/**",
                                        "/swagger-ui.html",
                                        "/error" )
                                .permitAll()
                                .anyRequest().authenticated() )

                .sessionManagement(
                        session -> session
                                .sessionCreationPolicy( SessionCreationPolicy.STATELESS ) )

                .exceptionHandling(
                        exceptions -> exceptions
                                .authenticationEntryPoint( restAuthenticationEntryPoint ) )

                .addFilterBefore(
                        jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class );

        return http.build();
    }


    @Bean
    CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins( Arrays.asList( allowedOrigins ) );
        configuration.setAllowedMethods( List.of( "GET", "POST", "PUT", "PATCH", "DELETE",
                "OPTIONS" ) );
        configuration.setAllowedHeaders( List.of( "Authorization", "Content-Type" ) );
        configuration.setMaxAge( 3600L );

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration( "/api/**", configuration );
        return source;
    }
}
