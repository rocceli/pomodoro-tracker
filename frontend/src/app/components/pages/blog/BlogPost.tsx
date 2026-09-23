import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useBlogPost } from '../../../queries/useBlog';
import { messageOf } from '../../../services/apiError';
import { timeHelper } from '../../../helpers/time/timeHelper';
import { cn } from '../../../helpers/styles/cn';
import { Errors } from '../../reusable/Errors';
import { Loading } from '../../reusable/Loading';
import { Badge } from '../../ui/Badge';
import { Card, Footnote } from '../../ui/Card';
import { Progress } from '../../ui/Progress';
import { EngagementPrompt } from './EngagementPrompt';
import { useReadingTracker } from './useReadingTracker';

const BackLink = () => (
  <Link
    to="/blog"
    className="mb-4 inline-flex items-center gap-1.5 text-sm no-underline hover:underline"
  >
    <ArrowLeft className="size-4" aria-hidden />
    All posts
  </Link>
);

export const BlogPost = () => {
  const { slug = '' } = useParams();
  const post = useBlogPost(slug);
  const tracker = useReadingTracker(post.data?.id);

  if (post.isLoading) {
    return <Loading />;
  }

  if (post.isError || !post.data) {
    return (
      <Card>
        <BackLink />
        <Errors message={messageOf(post.error, 'That post could not be loaded.')} />
      </Card>
    );
  }

  const { reading } = tracker;
  const article = post.data;

  const timeProgress = reading
    ? Math.min(1, tracker.displayedActiveSeconds / Math.max(1, reading.secondsRequiredToComplete))
    : 0;

  return (
    <Card>
      <BackLink />

      {/* Sticky so the clock stays in view however far down the post the reader has got. */}
      <div
        className="sticky top-2 z-10 mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-card/90 px-4 py-2.5 text-sm shadow-sm backdrop-blur"
        data-testid="reading-bar"
      >
        <span>
          Reading time{' '}
          <strong
            className={cn(
              'font-mono text-lg tabular-nums',
              !tracker.isCounting && 'text-muted-foreground',
            )}
            data-testid="reading-clock"
          >
            {timeHelper.formatClock(tracker.displayedActiveSeconds)}
          </strong>
        </span>

        <Progress
          value={timeProgress}
          className="min-w-40 flex-1"
          aria-label="Reading time towards counting as read"
        />

        {reading?.completed ? (
          <Badge tone="success" data-testid="reading-finished">
            Finished
          </Badge>
        ) : reading ? (
          <span className="text-muted-foreground">
            Counts as read after {timeHelper.formatSeconds(reading.secondsRequiredToComplete)} and
            scrolling to the end
          </span>
        ) : null}
      </div>

      <article className="max-w-[68ch]" ref={tracker.articleRef}>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">{article.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {article.authorName} · {timeHelper.formatDateTime(article.publishedAt)} ·{' '}
          {article.estimatedReadingMinutes} min read
        </p>

        {(article.body ?? '').split('\n\n').map((paragraph, index) => (
          <p key={index} className="mt-5 text-[1.0625rem] leading-[1.75]">
            {paragraph}
          </p>
        ))}
      </article>

      {reading && (reading.engagementCheck || reading.timerPaused) ? (
        <EngagementPrompt
          secondsLeft={tracker.checkSecondsLeft}
          isStopped={tracker.isStopped}
          onConfirm={tracker.confirm}
          busy={tracker.isConfirming}
        />
      ) : null}

      <Errors message={tracker.error} />

      <Footnote>
        Reading time is measured by the server between heartbeats this page sends while it is on
        screen. Switching tabs stops the clock, and so does leaving a “still reading?” check
        unanswered.
        {reading
          ? ` Checks answered: ${reading.engagementChecksPassed}, missed: ${reading.engagementChecksMissed}.`
          : ''}
      </Footnote>
    </Card>
  );
};
