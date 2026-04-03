import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

export function MetricCard({
  label,
  value,
  change,
  icon: Icon,
  className,
}: {
  label: string;
  value: string;
  change?: { value: string; positive: boolean };
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        {Icon && <Icon className="h-3 w-3 text-muted-foreground opacity-50" />}
      </div>
      <div className="font-sans text-2xl font-semibold tracking-tight text-foreground">{value}</div>
      {change && (
        <div className={cn("font-sans text-xs font-medium", change.positive ? "text-success" : "text-destructive")}>
          {change.positive ? '+' : ''}{change.value}
        </div>
      )}
    </div>
  );
}
