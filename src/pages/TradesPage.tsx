import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { mockRecommendations, mockValidations, mockExecutions } from '@/lib/mock-data';
import { formatRecommendationHuman, formatValidationHuman, formatExecutionHuman } from '@/lib/log-formatter';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface TradeLifecycle {
  recommendation: typeof mockRecommendations[0];
  validation?: typeof mockValidations[0];
  execution?: typeof mockExecutions[0];
}

function ConfidenceBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-20">{label}</span>
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-foreground/60 rounded-full transition-all duration-500"
          style={{ width: `${Math.round(value * 100)}%` }}
        />
      </div>
      <span className="text-xs font-mono text-foreground w-10 text-right">{Math.round(value * 100)}%</span>
    </div>
  );
}

export default function TradesPage() {
  const [filter, setFilter] = useState<string>('all');
  const [selectedTrade, setSelectedTrade] = useState<TradeLifecycle | null>(null);
  const [detailView, setDetailView] = useState<'human' | 'raw'>('human');

  const trades: TradeLifecycle[] = mockRecommendations.map((rec) => {
    const val = mockValidations.find((v) => v.recommendation_id === rec.id);
    const exec = val ? mockExecutions.find((e) => e.risk_validation_id === val.id) : undefined;
    return { recommendation: rec, validation: val, execution: exec };
  });

  const filtered = filter === 'all' ? trades : trades.filter((t) => {
    if (filter === 'executed') return t.execution?.status === 'EXECUTED';
    if (filter === 'rejected') return t.validation?.approved === false;
    if (filter === 'pending') return !t.validation;
    return true;
  });

  const getStatus = (t: TradeLifecycle) => {
    if (t.execution?.status === 'EXECUTED') return { status: 'success' as const, label: 'EXECUTED' };
    if (t.validation?.approved === false) return { status: 'error' as const, label: 'REJECTED' };
    if (t.validation?.approved === true && !t.execution) return { status: 'warning' as const, label: 'APPROVED' };
    return { status: 'idle' as const, label: 'PENDING' };
  };

  // Derive confidence breakdown from the recommendation
  const getConfidenceBreakdown = (rec: typeof mockRecommendations[0]) => {
    const conf = rec.confidence;
    return {
      trend: Math.min(conf + 0.05, 1),
      volume: Math.min(conf - 0.02, 1),
      risk: 1 - conf,
    };
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-sans text-xl font-semibold tracking-tight">Trade Monitor</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Trade lifecycle tracking · {trades.length} total trades
            </p>
          </div>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-40 text-xs bg-card border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Trades</SelectItem>
              <SelectItem value="executed">Executed</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Trade list */}
        <div className="border border-border rounded bg-card">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border hover:bg-transparent">
                <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground">Ticker</TableHead>
                <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground">Action</TableHead>
                <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground text-right">Confidence</TableHead>
                <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground text-right">Status</TableHead>
                <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground text-right">Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((trade) => {
                const st = getStatus(trade);
                return (
                  <TableRow
                    key={trade.recommendation.id}
                    onClick={() => { setSelectedTrade(trade); setDetailView('human'); }}
                    className="border-b border-border/40 cursor-pointer hover:bg-muted/30 transition-colors"
                  >
                    <TableCell className="font-mono font-medium text-foreground">{trade.recommendation.ticker}</TableCell>
                    <TableCell>
                      <StatusBadge
                        status={trade.recommendation.action === 'BUY' ? 'success' : trade.recommendation.action === 'SELL' ? 'error' : 'idle'}
                        label={trade.recommendation.action}
                      />
                    </TableCell>
                    <TableCell className="font-mono text-right text-foreground">
                      {Math.round(trade.recommendation.confidence * 100)}%
                    </TableCell>
                    <TableCell className="text-right">
                      <StatusBadge status={st.status} label={st.label} />
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {new Date(trade.recommendation.created_at).toLocaleTimeString()}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* Detail dialog — Explainability Panel */}
        <Dialog open={!!selectedTrade} onOpenChange={() => setSelectedTrade(null)}>
          <DialogContent className="max-w-2xl bg-card border-border">
            <DialogHeader>
              <DialogTitle className="font-sans text-lg font-semibold">
                {selectedTrade?.recommendation.ticker} — Trade Explanation
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Full decision lifecycle
              </DialogDescription>
            </DialogHeader>

            {/* Toggle */}
            <div className="flex rounded overflow-hidden border border-border w-fit">
              <button
                onClick={() => setDetailView('human')}
                className={cn("px-3 py-1 text-[10px] font-medium transition-colors", detailView === 'human' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}
              >
                Human View
              </button>
              <button
                onClick={() => setDetailView('raw')}
                className={cn("px-3 py-1 text-[10px] font-medium transition-colors", detailView === 'raw' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}
              >
                Raw JSON
              </button>
            </div>

            {selectedTrade && detailView === 'human' && (
              <div className="space-y-6 mt-2">
                {/* Analyst */}
                <div>
                  <h4 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Analyst</h4>
                  <p className="text-sm text-foreground leading-relaxed">
                    {formatRecommendationHuman(selectedTrade.recommendation)}
                  </p>
                  <div className="mt-3 space-y-2">
                    {(() => {
                      const bd = getConfidenceBreakdown(selectedTrade.recommendation);
                      return (
                        <>
                          <ConfidenceBar value={bd.trend} label="Trend" />
                          <ConfidenceBar value={bd.volume} label="Volume" />
                          <ConfidenceBar value={bd.risk} label="Risk" />
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Risk */}
                {selectedTrade.validation && (
                  <div>
                    <h4 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Risk</h4>
                    <p className="text-sm text-foreground leading-relaxed">
                      {formatValidationHuman(selectedTrade.validation)}
                    </p>
                  </div>
                )}

                {/* Trader */}
                {selectedTrade.execution && (
                  <div>
                    <h4 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Trader</h4>
                    <p className="text-sm text-foreground leading-relaxed">
                      {formatExecutionHuman(selectedTrade.execution)}
                    </p>
                  </div>
                )}

                {!selectedTrade.execution && selectedTrade.validation?.approved === false && (
                  <div>
                    <h4 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Trader</h4>
                    <p className="text-sm text-muted-foreground">No action taken. Trade was blocked by risk validation.</p>
                  </div>
                )}
              </div>
            )}

            {selectedTrade && detailView === 'raw' && (
              <div className="space-y-4 mt-2">
                <div>
                  <h4 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Recommendation</h4>
                  <pre className="text-xs bg-muted/50 p-3 rounded overflow-auto text-foreground">
                    {JSON.stringify(selectedTrade.recommendation, null, 2)}
                  </pre>
                </div>
                {selectedTrade.validation && (
                  <div>
                    <h4 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Risk Validation</h4>
                    <pre className="text-xs bg-muted/50 p-3 rounded overflow-auto text-foreground">
                      {JSON.stringify(selectedTrade.validation, null, 2)}
                    </pre>
                  </div>
                )}
                {selectedTrade.execution && (
                  <div>
                    <h4 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Execution</h4>
                    <pre className="text-xs bg-muted/50 p-3 rounded overflow-auto text-foreground">
                      {JSON.stringify(selectedTrade.execution, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
