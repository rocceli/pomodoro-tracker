package org.pomodoro.service.auth.register;

/**
 * @author EN - Sep 8, 2026
 */
public interface RegisterRequestValidator {

    /**
     * Throws {@link org.pomodoro.service.shared.exception.ValidationException} if the request
     * breaks a configured bound.
     */
    void validate( String email, String password, String displayName );
}
