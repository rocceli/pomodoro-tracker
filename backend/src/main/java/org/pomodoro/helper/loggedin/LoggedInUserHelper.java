package org.pomodoro.helper.loggedin;

import org.pomodoro.domain.user.User;

/**
 * @author EN - Sep 8, 2026
 */
public interface LoggedInUserHelper {

    /**
     * The account behind the bearer token on the current request.
     */
    User getLoggedInUser();
}
