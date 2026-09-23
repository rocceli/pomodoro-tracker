package org.pomodoro.service.reading;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The reading rules, bound from blog.reading in application.yml.
 *
 * A record bound through its constructor rather than a set of @Value fields: the tracker's unit
 * test builds one with exactly the numbers it wants, no reflection and no Spring context.
 *
 * @param wordsPerMinute                 average silent reading speed; drives every estimate
 * @param completionRatio                share of the estimated time a reader must spend on a post
 * @param completionScrollPercent        and how far down it they must have scrolled
 * @param minimumSecondsToComplete       the floor under the time rule, for very short posts
 * @param heartbeatIntervalSeconds       how often the page reports in while visible
 * @param heartbeatGraceSeconds          slack on top of the interval before a gap stops counting
 * @param engagementCheckIntervalSeconds credited reading between two "still reading?" checks
 * @param engagementCheckTimeoutSeconds  how long the reader has to answer one
 *
 * @author EN - Sep 10, 2026
 */
@ConfigurationProperties( prefix = "blog.reading" )
public record ReadingRules(
        int wordsPerMinute,
        double completionRatio,
        int completionScrollPercent,
        int minimumSecondsToComplete,
        int heartbeatIntervalSeconds,
        int heartbeatGraceSeconds,
        int engagementCheckIntervalSeconds,
        int engagementCheckTimeoutSeconds ) {

    /** Rounded up, and never "0 min read". */
    public int estimatedReadingMinutes( int wordCount ) {

        return ( int ) Math.max( 1, ( estimatedReadingSeconds( wordCount ) + 59 ) / 60 );
    }


    public long secondsRequiredToComplete( int wordCount ) {

        return Math.max( minimumSecondsToComplete,
                Math.round( estimatedReadingSeconds( wordCount ) * completionRatio ) );
    }


    /**
     * The inverse of estimatedReadingMinutes: a post estimated at no more than `minutes` minutes
     * has at most this many words. It is what turns the "max reading time" filter into a column
     * comparison the database can do.
     */
    public int maximumWordCountFor( int minutes ) {

        return minutes * wordsPerMinute;
    }


    /**
     * The most one gap between heartbeats can ever be worth. A longer gap - a sleeping laptop, a
     * frozen tab, a dropped connection - is credited as this much and no more.
     */
    public long maximumCreditPerHeartbeatMillis() {

        return ( heartbeatIntervalSeconds + heartbeatGraceSeconds ) * 1000L;
    }


    private long estimatedReadingSeconds( int wordCount ) {

        return ( ( long ) wordCount * 60 + wordsPerMinute - 1 ) / wordsPerMinute;
    }
}
