package org.pomodoro.service.auth.login;

import org.pomodoro.service.auth.register.AuthResponse;

/**
 * @author EN - Sep 8, 2026
 */
public interface LoginService {

    AuthResponse authenticate( LoginRequest request );
}
