import { useState } from 'react';
import { useSessionHistory } from '../../../queries/useSessions';
import { messageOf } from '../../../services/apiError';
import type { SessionStatus, SessionType } from '../../../services/sessions/sessionTypes';
import { timeHelper } from '../../../helpers/time/timeHelper';
import { Errors } from '../../reusable/Errors';
import { Loading } from '../../reusable/Loading';
import { Badge } from '../../ui/Badge';
import { Card, CardTitle } from '../../ui/Card';
import { Pagination } from '../../reusable/Pagination';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/Table';

const PAGE_SIZE = 20;

const TYPE_LABELS: Record<SessionType, string> = {
  WORK: 'Focus',
  SHORT_BREAK: 'Short break',
  LONG_BREAK: 'Long break',
};

const STATUS_LABELS: Record<SessionStatus, string> = {
  ACTIVE: 'Running',
  PAUSED: 'Paused',
  COMPLETED: 'Completed',
  ABANDONED: 'Abandoned',
};

const STATUS_TONES = {
  ACTIVE: 'info',
  PAUSED: 'neutral',
  COMPLETED: 'success',
  ABANDONED: 'destructive',
} as const satisfies Record<SessionStatus, string>;

export const History = () => {
  const [page, setPage] = useState(0);
  const history = useSessionHistory(page, PAGE_SIZE);

  if (history.isLoading) {
    return <Loading />;
  }

  if (history.isError) {
    return (
      <Card>
        <CardTitle>History</CardTitle>
        <Errors message={messageOf(history.error)} />
      </Card>
    );
  }

  const sessions = history.data?.content ?? [];

  return (
    <Card>
      <CardTitle>History</CardTitle>

      {sessions.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          No sessions yet. Start one on the timer.
        </p>
      ) : (
        <>
          <Table className="mt-6">
            <TableHeader>
              <tr>
                <TableHead scope="col">Started</TableHead>
                <TableHead scope="col">Type</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col">Planned</TableHead>
                <TableHead scope="col">Actual</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {sessions.map((session) => (
                <TableRow key={session.id} data-testid="history-row">
                  <TableCell>{timeHelper.formatDateTime(session.startedAt)}</TableCell>
                  <TableCell>{TYPE_LABELS[session.type]}</TableCell>
                  <TableCell>
                    <Badge tone={STATUS_TONES[session.status]}>
                      {STATUS_LABELS[session.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>{timeHelper.formatDuration(session.plannedDurationSeconds)}</TableCell>
                  <TableCell>
                    {session.elapsedSeconds === null
                      ? '—'
                      : timeHelper.formatDuration(session.elapsedSeconds)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination
            onPrevious={() => setPage((current) => Math.max(0, current - 1))}
            onNext={() => setPage((current) => current + 1)}
            hasPrevious={page > 0}
            hasNext={!(history.data?.last ?? true)}
          >
            Page {page + 1} of {Math.max(1, history.data?.totalPages ?? 1)} ·{' '}
            {history.data?.totalElements ?? 0} sessions
          </Pagination>
        </>
      )}
    </Card>
  );
};
