import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useBlogPosts } from '../../../queries/useBlog';
import { useReadingSummary } from '../../../queries/useReading';
import { messageOf } from '../../../services/apiError';
import type {
  BlogSearchParams,
  ReadingProgress,
  ReadingProgressFilter,
} from '../../../services/blog/blogTypes';
import { timeHelper } from '../../../helpers/time/timeHelper';
import { Errors } from '../../reusable/Errors';
import { Pagination } from '../../reusable/Pagination';
import { StatTile } from '../../reusable/StatTile';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Card, CardTitle, Footnote, SectionTitle } from '../../ui/Card';
import { Input, Label } from '../../ui/Input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/Table';

const PAGE_SIZE = 10;

const PROGRESS_FILTERS: { value: ReadingProgressFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'UNREAD', label: 'Unread' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'FINISHED', label: 'Finished' },
];

const LENGTH_FILTERS: { minutes: number | undefined; label: string }[] = [
  { minutes: undefined, label: 'Any length' },
  { minutes: 2, label: 'Up to 2 min' },
  { minutes: 5, label: 'Up to 5 min' },
];

const PROGRESS_LABELS: Record<ReadingProgress, string> = {
  UNREAD: 'Unread',
  IN_PROGRESS: 'In progress',
  FINISHED: 'Finished',
};

const PROGRESS_TONES = {
  UNREAD: 'neutral',
  IN_PROGRESS: 'info',
  FINISHED: 'success',
} as const satisfies Record<ReadingProgress, string>;

export const Blog = () => {
  const [keyword, setKeyword] = useState('');
  const [params, setParams] = useState<BlogSearchParams>({
    page: 0,
    size: PAGE_SIZE,
    progress: 'ALL',
  });

  const posts = useBlogPosts(params);
  const summary = useReadingSummary();

  // Every filter change goes back to the first page: page 3 of a narrower list may not exist.
  const refine = (changes: Partial<BlogSearchParams>) =>
    setParams((current) => ({ ...current, ...changes, page: 0 }));

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    refine({ keyword });
  };

  const totals = summary.data;
  const page = posts.data;

  return (
    <Card>
      <CardTitle>Blog</CardTitle>

      {totals ? (
        <div
          className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3"
          data-testid="reading-stats"
        >
          <StatTile
            label="Time spent reading"
            value={timeHelper.formatSeconds(totals.totalActiveSeconds)}
          />
          <StatTile
            label="Posts finished"
            value={String(totals.postsFinished)}
            hint={`${totals.postsStarted} started`}
          />
          <StatTile
            label="Still-reading checks"
            value={timeHelper.formatPercentage(totals.engagementRate ?? null)}
            hint={`${totals.engagementChecksPassed} answered · ${totals.engagementChecksMissed} missed`}
          />
        </div>
      ) : null}

      <form className="mt-6 flex flex-col gap-1.5" onSubmit={onSearch} role="search">
        <Label htmlFor="blog-keyword">Search posts</Label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="blog-keyword"
              type="search"
              className="pl-9"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Title, summary or text"
            />
          </div>
          <Button type="submit">Search</Button>
        </div>
      </form>

      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reading progress">
          {PROGRESS_FILTERS.map((filter) => (
            <Button
              key={filter.value}
              variant="chip"
              size="sm"
              aria-pressed={params.progress === filter.value}
              onClick={() => refine({ progress: filter.value })}
            >
              {filter.label}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reading time">
          {LENGTH_FILTERS.map((filter) => (
            <Button
              key={filter.label}
              variant="chip"
              size="sm"
              aria-pressed={params.maxReadingMinutes === filter.minutes}
              onClick={() => refine({ maxReadingMinutes: filter.minutes })}
            >
              {filter.label}
            </Button>
          ))}
        </div>
      </div>

      <Errors message={posts.isError ? messageOf(posts.error) : null} />

      {posts.isLoading ? (
        <p className="mt-4 text-sm text-muted-foreground">Loading…</p>
      ) : page && page.content.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No posts match those filters.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {page?.content.map((post) => (
            <li
              key={post.id}
              className="rounded-lg border bg-background px-4 py-4 transition-colors hover:border-primary/40"
              data-testid="post-card"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link
                  to={`/blog/${post.slug}`}
                  className="text-base font-semibold text-foreground no-underline hover:text-primary"
                >
                  {post.title}
                </Link>
                <Badge tone={PROGRESS_TONES[post.myProgress]}>
                  {PROGRESS_LABELS[post.myProgress]}
                </Badge>
              </div>
              <p className="my-1.5 text-subtle-foreground">{post.summary}</p>
              <span className="text-sm text-muted-foreground">
                {post.authorName} · {post.estimatedReadingMinutes} min read
                {post.myActiveSeconds > 0
                  ? ` · you have spent ${timeHelper.formatSeconds(post.myActiveSeconds)}`
                  : ''}
              </span>
            </li>
          ))}
        </ul>
      )}

      {page && page.totalPages > 1 ? (
        <Pagination
          onPrevious={() => setParams((current) => ({ ...current, page: current.page - 1 }))}
          onNext={() => setParams((current) => ({ ...current, page: current.page + 1 }))}
          hasPrevious={params.page > 0}
          hasNext={!page.last}
        >
          Page {params.page + 1} of {page.totalPages}
        </Pagination>
      ) : null}

      {totals && totals.mostRead.length > 0 ? (
        <>
          <SectionTitle>Posts that hold readers longest</SectionTitle>
          <Table data-testid="most-read">
            <TableHeader>
              <tr>
                <TableHead scope="col">Post</TableHead>
                <TableHead scope="col">Readers</TableHead>
                <TableHead scope="col">Finished</TableHead>
                <TableHead scope="col">Median time</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {totals.mostRead.map((row) => (
                <TableRow key={row.postId}>
                  <TableCell>
                    <Link to={`/blog/${row.slug}`}>{row.title}</Link>
                  </TableCell>
                  <TableCell>{row.readers}</TableCell>
                  <TableCell>{row.finishedReaders}</TableCell>
                  <TableCell>{timeHelper.formatSeconds(row.medianActiveSeconds)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      ) : null}

      {totals && totals.recent.length > 0 ? (
        <>
          <SectionTitle>Your recent reading</SectionTitle>
          <Table data-testid="recent-reading">
            <TableHeader>
              <tr>
                <TableHead scope="col">Post</TableHead>
                <TableHead scope="col">Time spent</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col">Last read</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {totals.recent.map((row) => (
                <TableRow key={row.postId}>
                  <TableCell>
                    <Link to={`/blog/${row.slug}`}>{row.title}</Link>
                  </TableCell>
                  <TableCell>{timeHelper.formatSeconds(row.activeSeconds)}</TableCell>
                  <TableCell>{row.completed ? 'Finished' : 'In progress'}</TableCell>
                  <TableCell>{timeHelper.formatDateTime(row.lastReadAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      ) : null}

      <Footnote>
        “Hold readers longest” ranks posts by the median time readers spent on them, so one tab left
        open overnight cannot push a post to the top.
      </Footnote>
    </Card>
  );
};
