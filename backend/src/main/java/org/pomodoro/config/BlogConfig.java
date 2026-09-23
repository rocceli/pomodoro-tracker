package org.pomodoro.config;

import org.pomodoro.service.reading.ReadingRules;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Registers the reading rules as a bean. A missing blog.reading property fails the boot, rather
 * than surfacing as a zero in the middle of a division on the first heartbeat.
 *
 * @author EN - Sep 10, 2026
 */
@Configuration
@EnableConfigurationProperties( ReadingRules.class )
public class BlogConfig {
}
