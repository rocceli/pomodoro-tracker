package org.pomodoro.service.shared.exception;

/**
 * The request is well formed but conflicts with the state the server is already in - registering
 * an email that is taken, or starting a second timer while one is running.
 *
 * @author EN - Sep 8, 2026
 */
public class ConflictException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public ConflictException( String message ) {

        super( message );
    }
}
