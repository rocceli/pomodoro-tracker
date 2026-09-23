package org.pomodoro.service.reading;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * The answer to an engagement check: the token the server issued with it. A token rather than a
 * bare "yes" so that only the check currently on screen can be answered, once.
 *
 * @author EN - Sep 10, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class EngagementRequest {

    @NotBlank( message = "The engagement check token is required." )
    private String token;
}
