export const StatTile = ({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) => (
  <div className="flex flex-col gap-1 rounded-lg border bg-background px-4 py-3.5">
    <span className="text-[0.8125rem] font-medium text-subtle-foreground">{label}</span>
    <strong className="text-3xl leading-tight font-semibold tracking-tight tabular-nums">
      {value}
    </strong>
    {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
  </div>
);
