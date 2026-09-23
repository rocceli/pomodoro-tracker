package org.pomodoro.controller.auth;

import org.pomodoro.service.auth.login.LoginRequest;
import org.pomodoro.service.auth.login.LoginService;
import org.pomodoro.service.auth.register.AuthResponse;
import org.pomodoro.service.auth.register.RegisterRequest;
import org.pomodoro.service.auth.register.RegisterService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * @author EN - Sep 8, 2026
 */
@RestController
@RequestMapping( "/api/v1/auth" )
@RequiredArgsConstructor
@Tag( name = "Auth", description = "Registration and login." )
@SecurityRequirements // these two are the only endpoints that take no bearer token
public class AuthController {

    private final RegisterService registerService;
    private final LoginService loginService;

    @Operation(
            summary = "Register and log in",
            description = "201 with a bearer token, 409 if the email is taken, "
                    + "422 if the password or display name breaks a configured bound." )
    @PostMapping( "/register" )
    public ResponseEntity<AuthResponse> register( @Valid @RequestBody RegisterRequest request ) {

        return ResponseEntity.status( HttpStatus.CREATED ).body( registerService.register(
                request ) );
    }


    @Operation(
            summary = "Log in",
            description = "200 with a bearer token, 401 if the email or password is wrong." )
    @PostMapping( "/login" )
    public ResponseEntity<AuthResponse> login( @Valid @RequestBody LoginRequest request ) {

        return ResponseEntity.ok( loginService.authenticate( request ) );
    }
}
