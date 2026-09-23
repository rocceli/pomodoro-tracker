import { LoaderCircle } from 'lucide-react';
import { Card } from '../ui/Card';

export const Loading = () => (
  <Card className="flex items-center gap-2 text-sm text-muted-foreground">
    <LoaderCircle className="size-4 animate-spin" aria-hidden />
    Loading…
  </Card>
);
