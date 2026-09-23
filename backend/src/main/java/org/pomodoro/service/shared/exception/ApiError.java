package org.pomodoro.service.shared.exception;

import java.time.Instant;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * The single shape every failed request comes back in, so the frontend has one thing to parse.
 *
 * `message` is safe to show a user. It never carries a stack trace, a SQL fragment or an exception
 * class name - the details go to the log, keyed by nothing more than the path, and the caller gets
 * a sentence.
 *
 * @author EN - Sep 8, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ApiError {

    private Instant timestamp;
    private Integer status;
    private String error;
    private String message;
    private String path;

    /**
     * Populated only for a 400 or 422, one entry per rejected field.
     */
    private List<FieldError> fieldErrors;

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class FieldError {

        private String field;
        private String message;
    }
}
