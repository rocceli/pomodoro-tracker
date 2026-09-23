package org.pomodoro.service.session;

/**
 * @author EN - Sep 8, 2026
 */
public interface StartSessionRequestValidator {

    /**
     * Throws {@link org.pomodoro.service.shared.exception.ValidationException} if the requested
     * duration falls outside the bounds configured in application.yml.
     */
    void validate( Integer plannedDurationSeconds );
}
