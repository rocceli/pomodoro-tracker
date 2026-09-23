package org.pomodoro.service.auth.register;

import java.util.ArrayList;
import java.util.List;

import org.pomodoro.service.shared.exception.ApiError.FieldError;
import org.pomodoro.service.shared.exception.ValidationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * The rules that are configured rather than structural.
 *
 * Extracted from the service on purpose: the limits come from application.yml, so this is the part
 * most likely to be tuned, and keeping it in its own class means it can be unit tested by setting
 * the fields directly - no Spring context, no database, no encoder.
 *
 * Shape and presence of the fields is Bean Validation's job (see the annotations on
 * RegisterRequest, answered with 400); this answers 422.
 *
 * @author EN - Sep 8, 2026
 */
@Component
public class RegisterRequestValidatorImpl implements RegisterRequestValidator {

    @Value( "${password.validation.minimum-length}" )
    private Integer passwordMinimumLength;

    @Value( "${password.validation.maximum-length}" )
    private Integer passwordMaximumLength;

    @Value( "${display-name.validation.minimum-length}" )
    private Integer displayNameMinimumLength;

    @Value( "${display-name.validation.maximum-length}" )
    private Integer displayNameMaximumLength;

    @Override
    public void validate( String email, String password, String displayName ) {

        List<FieldError> fieldErrors = new ArrayList<>();

        if ( password == null || password.length() < passwordMinimumLength ) {

            fieldErrors.add( fieldError( "password",
                    "The password must be at least " + passwordMinimumLength
                            + " characters long." ) );
        }
        // BCrypt silently truncates anything past 72 bytes, so a longer password is not the extra
        // security the user thinks it is. Rejecting it is more honest than ignoring the tail.
        else if ( password.length() > passwordMaximumLength ) {

            fieldErrors.add( fieldError( "password",
                    "The password must be at most " + passwordMaximumLength
                            + " characters long." ) );
        }

        if ( displayName == null || displayName.length() < displayNameMinimumLength ) {

            fieldErrors.add( fieldError( "displayName",
                    "The display name must be at least " + displayNameMinimumLength
                            + " characters long." ) );
        }
        else if ( displayName.length() > displayNameMaximumLength ) {

            fieldErrors.add( fieldError( "displayName",
                    "The display name must be at most " + displayNameMaximumLength
                            + " characters long." ) );
        }

        if ( !fieldErrors.isEmpty() ) {

            throw new ValidationException( "The details supplied are not valid.", fieldErrors );
        }
    }


    private FieldError fieldError( String field, String message ) {

        return FieldError.builder().field( field ).message( message ).build();
    }
}
