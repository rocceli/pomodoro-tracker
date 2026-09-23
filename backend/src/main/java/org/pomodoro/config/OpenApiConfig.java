package org.pomodoro.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;

/**
 * Publishes the API description at /v3/api-docs, rendered by Swagger UI at /swagger-ui.html.
 *
 * Declaring the bearer scheme here is what puts the Authorize button in Swagger UI, so the whole
 * API can be exercised from the browser without a separate REST client.
 *
 * @author EN - Sep 8, 2026
 */
@Configuration
public class OpenApiConfig {

    private static final String BEARER_SCHEME = "bearerAuth";

    @Bean
    OpenAPI pomodoroOpenApi() {

        return new OpenAPI()
                .info( new Info()
                        .title( "Pomodoro Tracker API" )
                        .version( "v1" )
                        .description(
                                """
                                Sessions and focus analytics.

                                Every endpoint below /api/v1/sessions and /api/v1/analytics needs \
                                the token returned by /api/v1/auth/login, sent as \
                                `Authorization: Bearer <token>`.

                                Session timestamps are set by the server, not by the client.
                                """ ) )
                .components( new Components().addSecuritySchemes(
                        BEARER_SCHEME,
                        new SecurityScheme()
                                .type( SecurityScheme.Type.HTTP )
                                .scheme( "bearer" )
                                .bearerFormat( "JWT" ) ) )
                .addSecurityItem( new SecurityRequirement().addList( BEARER_SCHEME ) );
    }
}
