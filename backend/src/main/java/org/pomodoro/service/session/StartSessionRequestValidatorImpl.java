package org.pomodoro.service.session;

import org.pomodoro.service.shared.exception.ValidationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import lombok.Getter;

/**
 * The session duration bounds.
 *
 * These are configuration, not constants - a demo instance wants to allow a 60 second pomodoro and
 * a real one does not - so they cannot live in a @Min annotation. Pulling the check into its own
 * class keeps it unit testable with the bounds set directly, which is where the interesting cases
 * are: exactly on the boundary, one either side, and null.
 *
 * @author EN - Sep 8, 2026
 */
@Component
@Getter
public class StartSessionRequestValidatorImpl implements StartSessionRequestValidator {

    @Value( "${session.validation.minimum-duration-seconds}" )
    private Integer minimumDurationSeconds;

    @Value( "${session.validation.maximum-duration-seconds}" )
    private Integer maximumDurationSeconds;

    @Override
    public void validate( Integer plannedDurationSeconds ) {

        if ( plannedDurationSeconds == null ) {

            throw ValidationException.of(
                    "plannedDurationSeconds", "A planned duration is required." );
        }

        if ( plannedDurationSeconds < minimumDurationSeconds ) {

            throw ValidationException.of(
                    "plannedDurationSeconds",
                    "A session must be at least " + minimumDurationSeconds + " seconds long." );
        }

        if ( plannedDurationSeconds > maximumDurationSeconds ) {

            throw ValidationException.of(
                    "plannedDurationSeconds",
                    "A session must be at most " + maximumDurationSeconds + " seconds long." );
        }
    }
}
