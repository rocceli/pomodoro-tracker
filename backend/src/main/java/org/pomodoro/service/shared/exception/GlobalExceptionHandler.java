package org.pomodoro.service.shared.exception;

import java.time.Instant;
import java.util.List;

import org.pomodoro.service.shared.exception.ApiError.FieldError;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.NoHandlerFoundException;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Turns every exception that escapes a controller into an {@link ApiError}.
 *
 * The point of collecting them here rather than catching per controller is that the status code
 * becomes a property of the failure, decided once: a missing row is 404 wherever it is thrown
 * from, and a controller never has to remember.
 *
 * Anything not listed below is a bug, so it is logged with its stack trace and answered with a
 * flat 500 that says nothing about the internals.
 *
 * @author EN - Sep 8, 2026
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger logger = LoggerFactory.getLogger( GlobalExceptionHandler.class );

    private ResponseEntity<ApiError> build(
            HttpStatus status,
            String message,
            HttpServletRequest request,
            List<FieldError> fieldErrors ) {

        ApiError body =
                ApiError.builder()
                        .timestamp( Instant.now() )
                        .status( status.value() )
                        .error( status.getReasonPhrase() )
                        .message( message )
                        .path( request.getRequestURI() )
                        .fieldErrors( fieldErrors )
                        .build();

        return ResponseEntity.status( status ).body( body );
    }


    @ExceptionHandler( NotFoundException.class )
    public ResponseEntity<ApiError> handleNotFound(
            NotFoundException exception, HttpServletRequest request ) {

        return build( HttpStatus.NOT_FOUND, exception.getMessage(), request, null );
    }


    @ExceptionHandler( ConflictException.class )
    public ResponseEntity<ApiError> handleConflict(
            ConflictException exception, HttpServletRequest request ) {

        return build( HttpStatus.CONFLICT, exception.getMessage(), request, null );
    }


    @ExceptionHandler( ValidationException.class )
    public ResponseEntity<ApiError> handleValidation(
            ValidationException exception, HttpServletRequest request ) {

        return build(
                HttpStatus.UNPROCESSABLE_ENTITY,
                exception.getMessage(),
                request,
                exception.getFieldErrors() );
    }


    /**
     * Bean Validation on a @Valid request body: a field is missing, blank or outside a structural
     * bound. The body is malformed, so 400.
     */
    @ExceptionHandler( MethodArgumentNotValidException.class )
    public ResponseEntity<ApiError> handleBeanValidation(
            MethodArgumentNotValidException exception, HttpServletRequest request ) {

        List<FieldError> fieldErrors =
                exception.getBindingResult().getFieldErrors().stream()
                        .map( error -> FieldError.builder()
                                .field( error.getField() )
                                .message( error.getDefaultMessage() )
                                .build() )
                        .toList();

        return build( HttpStatus.BAD_REQUEST, "The request body is not valid.", request,
                fieldErrors );
    }


    @ExceptionHandler( { HttpMessageNotReadableException.class,
            MethodArgumentTypeMismatchException.class } )
    public ResponseEntity<ApiError> handleUnreadable(
            Exception exception, HttpServletRequest request ) {

        return build( HttpStatus.BAD_REQUEST, "The request could not be read.", request, null );
    }


    /**
     * Only reachable from the login endpoint - every other path is rejected by the filter chain
     * before a controller is entered, and answered by RestAuthenticationEntryPoint.
     */
    @ExceptionHandler( BadCredentialsException.class )
    public ResponseEntity<ApiError> handleBadCredentials(
            BadCredentialsException exception, HttpServletRequest request ) {

        return build( HttpStatus.UNAUTHORIZED, "Incorrect email or password.", request, null );
    }


    @ExceptionHandler( NoHandlerFoundException.class )
    public ResponseEntity<ApiError> handleNoHandler(
            NoHandlerFoundException exception, HttpServletRequest request ) {

        return build( HttpStatus.NOT_FOUND, "No endpoint at that path.", request, null );
    }


    @ExceptionHandler( Exception.class )
    public ResponseEntity<ApiError> handleUnexpected(
            Exception exception, HttpServletRequest request ) {

        logger.error( "Unhandled exception at {}", request.getRequestURI(), exception );

        return build(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Something went wrong.",
                request,
                null );
    }
}
