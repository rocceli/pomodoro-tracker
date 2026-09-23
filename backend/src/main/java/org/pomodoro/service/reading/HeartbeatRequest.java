package org.pomodoro.service.reading;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Note what is absent: any duration. The page says it is still showing the post and how far down
 * it the reader has got; the server decides how much time that was worth.
 *
 * @author EN - Sep 10, 2026
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class HeartbeatRequest {

    @Min( value = 0, message = "Scroll is a percentage, 0 to 100." )
    @Max( value = 100, message = "Scroll is a percentage, 0 to 100." )
    private Integer scrollPercent;
}
