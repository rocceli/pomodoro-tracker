import { CircleAlert } from 'lucide-react';

/**
 * The one place an error message is rendered, so every screen fails the same way.
 */
export const Errors = ({ message }: { message: string | null }) => {
  if (!message) {
    return null;
  }

  return (
    <p
      className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
      role="alert"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </p>
  );
};
