package org.pomodoro.service.auth.register;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * What register and login both return: a bearer token and just enough about the account to render
 * a header without a second round trip.
 *
 * Registering logs you straight in. There is no email activation step in this application - a
 * tracker with nothing to lose does not need one, and the demo is over in ten minutes.
 *
 * @author EN - Sep 8, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AuthResponse {

    private String token;
    private Long expiresInSeconds;
    private Long userId;
    private String email;
    private String displayName;
}
