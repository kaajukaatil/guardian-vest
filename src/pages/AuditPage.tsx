import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { mockAuditLogs } from '@/lib/mock-data';
import { fetchAuditLogs } from '@/lib/api';
import { formatAuditLogHuman } from '@/lib/log-formatter';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Search, Download, RefreshCw } from 'lucide-react';
import type { AuditLog } from '@/types/intellivest';
import { cn } from '@/lib/utils';

const severityMap = {
  info: 'info',
  warning: 'warning',
  violation: 'error',
  critical: 'error',
} as const;

export default function AuditPage() {
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [selected, setSelected] = useState<AuditLog | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>(mockAuditLogs);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'human' | 'raw'>('human');

  const loadLogs = async () => {
    setLoading(true);
    try {
      const dbLogs = await fetchAuditLogs();
      if (dbLogs.length > 0) {
        setLogs(dbLogs);
      }
    } catch {
      // Fall back to mock data
    }
    setLoading(false);
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filtered = logs.filter((log) => {
    const matchesSearch = !search ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.agent_id.toLowerCase().includes(search.toLowerCase()) ||
      log.input_summary.toLowerCase().includes(search.toLowerCase()) ||
      log.output_summary.toLowerCase().includes(search.toLowerCase());
    const matchesSeverity = severityFilter === 'all' || log.severity === severityFilter;
    return matchesSearch && matchesSeverity;
  });

  const exportLogs = () => {
    const data = JSON.stringify(filtered, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-sans text-xl font-semibold tracking-tight">Audit Log</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Immutable event log · {logs.length} entries
            </p>
          </div>
          <div className="flex gap-2">
            {/* View toggle */}
            <div className="flex rounded overflow-hidden border border-border">
              <button
                onClick={() => setViewMode('human')}
                className={cn("px-3 py-1.5 text-[10px] font-medium transition-colors", viewMode === 'human' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}
              >
                Human
              </button>
              <button
                onClick={() => setViewMode('raw')}
                className={cn("px-3 py-1.5 text-[10px] font-medium transition-colors", viewMode === 'raw' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}
              >
                Raw
              </button>
            </div>
            <Button variant="outline" size="sm" onClick={loadLogs} disabled={loading} className="gap-2 text-xs">
              <RefreshCw className={cn("h-3 w-3", loading && "animate-spin")} /> Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={exportLogs} className="gap-2 text-xs">
              <Download className="h-3 w-3" /> Export
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search logs..."
              className="pl-9 text-sm bg-card border-border"
            />
          </div>
          <Select value={severityFilter} onValueChange={setSeverityFilter}>
            <SelectTrigger className="w-36 text-xs bg-card border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Severity</SelectItem>
              <SelectItem value="info">Info</SelectItem>
              <SelectItem value="warning">Warning</SelectItem>
              <SelectItem value="violation">Violation</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Log entries */}
        {viewMode === 'human' ? (
          <div className="space-y-2">
            {filtered.map((log) => (
              <button
                key={log.id}
                onClick={() => setSelected(log)}
                className="w-full text-left border border-border rounded bg-card p-4 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <StatusBadge
                    status={severityMap[log.severity as keyof typeof severityMap] || 'idle'}
                    label={log.severity.toUpperCase()}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground leading-relaxed">
                      {formatAuditLogHuman(log)}
                    </p>
                    <span className="text-[10px] text-muted-foreground mt-1 block">
                      {new Date(log.created_at).toLocaleTimeString()} · {log.agent_id}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="border border-border rounded bg-card">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border hover:bg-transparent">
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground w-28">Time</TableHead>
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground w-20">Severity</TableHead>
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground w-28">Agent</TableHead>
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground w-40">Action</TableHead>
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground">Output</TableHead>
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground w-16">Policy</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((log) => (
                  <TableRow
                    key={log.id}
                    className={cn(
                      "border-b border-border/40 cursor-pointer hover:bg-muted/30 transition-colors",
                      log.severity === 'critical' && "bg-destructive/5",
                    )}
                    onClick={() => setSelected(log)}
                  >
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(log.created_at).toLocaleTimeString()}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={severityMap[log.severity as keyof typeof severityMap] || 'idle'} label={log.severity.toUpperCase()} />
                    </TableCell>
                    <TableCell className="font-mono text-xs text-foreground">{log.agent_id}</TableCell>
                    <TableCell className="text-xs">{log.action}</TableCell>
                    <TableCell className="text-xs text-muted-foreground truncate max-w-[300px]">
                      {log.output_summary}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={log.policy_result === 'PASS' ? 'success' : log.policy_result === 'FAIL' ? 'error' : 'idle'}
                        label={log.policy_result}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Detail dialog */}
        <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
          <DialogContent className="max-w-2xl bg-card border-border">
            <DialogHeader>
              <DialogTitle className="font-sans">Audit Entry</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {selected?.agent_id} · {selected?.action}
              </DialogDescription>
            </DialogHeader>
            {selected && (
              <div className="space-y-4">
                <div className="p-4 bg-muted/30 rounded">
                  <p className="text-sm text-foreground leading-relaxed">
                    {formatAuditLogHuman(selected)}
                  </p>
                </div>
                <details className="text-xs">
                  <summary className="text-muted-foreground cursor-pointer hover:text-foreground">View raw JSON</summary>
                  <pre className="mt-2 bg-muted/50 p-3 rounded overflow-auto text-foreground text-xs">
                    {JSON.stringify(selected, null, 2)}
                  </pre>
                </details>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
