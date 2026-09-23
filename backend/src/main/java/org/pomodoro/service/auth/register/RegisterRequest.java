package org.pomodoro.service.auth.register;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * @author EN - Sep 8, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class RegisterRequest {

    @NotBlank( message = "An email address is required." )
    @Email( message = "That is not a valid email address." )
    private String email;

    @NotBlank( message = "A password is required." )
    private String password;

    @NotBlank( message = "A display name is required." )
    private String displayName;
}
