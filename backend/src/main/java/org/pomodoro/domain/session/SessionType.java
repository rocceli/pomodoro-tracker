package org.pomodoro.domain.session;

/**
 * The kind of interval a session records.
 *
 * Only WORK counts as focus time: the analytics totals, the streak and the completion rate all
 * ignore breaks, because a break is not an achievement.
 *
 * @author EN - Sep 8, 2026
 */
public enum SessionType {

    WORK,
    SHORT_BREAK,
    LONG_BREAK;

    public boolean isFocus() {

        return this == WORK;
    }
}
