package org.pomodoro.service.shared.exception;

import java.util.List;

import org.pomodoro.service.shared.exception.ApiError.FieldError;

import lombok.Getter;

/**
 * A field broke a rule that is configured rather than structural - the session duration bounds in
 * application.yml, for instance.
 *
 * Bean Validation handles the structural rules and answers 400; these answer 422, because the
 * request was understood and syntactically fine, it just asked for something the configuration
 * does not allow.
 *
 * @author EN - Sep 8, 2026
 */
@Getter
public class ValidationException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    private final transient List<FieldError> fieldErrors;

    public ValidationException( String message, List<FieldError> fieldErrors ) {

        super( message );
        this.fieldErrors = fieldErrors;
    }


    public static ValidationException of( String field, String message ) {

        return new ValidationException(
                message,
                List.of( FieldError.builder().field( field ).message( message ).build() ) );
    }
}
