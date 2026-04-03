import { cn } from '@/lib/utils';

type StatusType = 'success' | 'error' | 'warning' | 'info' | 'idle' | 'processing';

const statusStyles: Record<StatusType, string> = {
  success: 'bg-transparent text-success border-transparent',
  error: 'bg-transparent text-destructive border-transparent',
  warning: 'bg-transparent text-warning border-transparent',
  info: 'bg-transparent text-foreground border-transparent',
  idle: 'bg-transparent text-muted-foreground border-transparent',
  processing: 'bg-transparent text-foreground border-transparent',
};

export function StatusBadge({
  status,
  label,
  pulse,
  className,
}: {
  status: StatusType;
  label: string;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider',
        statusStyles[status],
        className
      )}
    >
      {pulse && (
        <span className="relative flex h-1.5 w-1.5">
          <span className={cn("relative inline-flex h-1.5 w-1.5 rounded-full", status === 'processing' ? 'bg-foreground' : status === 'success' ? 'bg-success' : 'bg-destructive')} />
        </span>
      )}
      {label}
    </span>
  );
}
