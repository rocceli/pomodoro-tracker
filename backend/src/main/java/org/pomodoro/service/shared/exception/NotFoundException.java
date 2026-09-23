package org.pomodoro.service.shared.exception;

/**
 * Nothing the caller is allowed to see lives at that identifier.
 *
 * Deliberately also thrown when the row exists but belongs to somebody else: answering 403 there
 * would confirm that the id is real, and a caller who may not read a session has no business
 * learning whether it exists. Ownership is still checked explicitly in the service - see
 * SessionServiceImpl#ownedSession.
 *
 * @author EN - Sep 8, 2026
 */
public class NotFoundException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public NotFoundException( String message ) {

        super( message );
    }
}
