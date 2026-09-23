package org.pomodoro.repository.user;

import java.util.Optional;

import org.pomodoro.domain.user.User;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * @author EN - Sep 8, 2026
 */
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail( String email );


    boolean existsByEmail( String email );
}
