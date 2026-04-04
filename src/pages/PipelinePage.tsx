import { useState, useCallback } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataUpload } from '@/components/shared/DataUpload';
import { AlpacaConfigPanel } from '@/components/shared/AlpacaConfigPanel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { runLocalPipeline, runDatasetPipeline, type PipelineStep, type PipelineResult } from '@/lib/local-pipeline';
import { DEFAULT_POLICIES } from '@/lib/policy-engine';
import { useData } from '@/lib/data-context';
import { isAlpacaConfigured } from '@/lib/alpaca-client';
import { cn } from '@/lib/utils';
import { Play, BarChart3, ShieldCheck, ArrowRight, Cpu, FileCheck, Users } from 'lucide-react';

type AgentStatus = 'idle' | 'processing' | 'complete' | 'error';

const statusMap: Record<string, { status: 'idle' | 'processing' | 'success' | 'error'; label: string }> = {
  idle: { status: 'idle', label: 'IDLE' },
  processing: { status: 'processing', label: 'RUNNING' },
  complete: { status: 'success', label: 'COMPLETE' },
  error: { status: 'error', label: 'BLOCKED' },
  blocked: { status: 'error', label: 'BLOCKED' },
};

function AgentNode({ name, description, icon: Icon, status, output }: {
  name: string; description: string; icon: React.ElementType; status: AgentStatus; output?: string;
}) {
  const s = statusMap[status] || statusMap.idle;
  return (
    <div className={cn(
      "border bg-card p-4 transition-all duration-300 w-48 rounded",
      status === 'processing' && "border-foreground/30",
      status === 'complete' && "border-success/40",
      status === 'error' && "border-destructive/40",
      status === 'idle' && "border-border"
    )}>
      <div className="flex items-center gap-2 mb-2">
        <div className={cn(
          "flex h-8 w-8 items-center justify-center rounded",
          status === 'complete' && "bg-success/10 text-success",
          status === 'error' && "bg-destructive/10 text-destructive",
          status === 'idle' && "bg-muted text-muted-foreground",
          status === 'processing' && "bg-muted text-foreground",
        )}>
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <h3 className="font-sans text-xs font-semibold">{name}</h3>
          <p className="text-[9px] text-muted-foreground">{description}</p>
        </div>
      </div>
      <StatusBadge status={s.status} label={s.label} pulse={status === 'processing'} />
      {output && (
        <div className="mt-2 rounded bg-muted/50 p-2">
          <p className="text-[10px] text-muted-foreground leading-relaxed whitespace-pre-wrap">{output}</p>
        </div>
      )}
    </div>
  );
}

function FlowArrow({ active }: { active: boolean }) {
  return (
    <div className="flex items-center px-1">
      <div className={cn("flex items-center gap-0.5", active && "text-foreground")}>
        <div className="h-px w-4 bg-border" />
        <ArrowRight className={cn("h-3 w-3", active ? "text-foreground" : "text-border")} />
      </div>
    </div>
  );
}

export default function PipelinePage() {
  const [ticker, setTicker] = useState('NVDA');
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [logView, setLogView] = useState<'human' | 'raw'>('human');
  const [pipelineSteps, setPipelineSteps] = useState<PipelineStep[]>([]);
  const { useUploadedData, dataset } = useData();

  // Agent statuses
  const [analystStatus, setAnalystStatus] = useState<AgentStatus>('idle');
  const [intentStatus, setIntentStatus] = useState<AgentStatus>('idle');
  const [delegationStatus, setDelegationStatus] = useState<AgentStatus>('idle');
  const [riskStatus, setRiskStatus] = useState<AgentStatus>('idle');
  const [traderStatus, setTraderStatus] = useState<AgentStatus>('idle');

  const addLog = useCallback((msg: string) => {
    setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  }, []);

  const formatLogHuman = (log: string): string => {
    if (log.includes('Analyst:') && log.includes('conf')) {
      const match = log.match(/Analyst:\s*(BUY|SELL|HOLD)\s+(\w+)\s*\(conf.*?(\d+)%\)/);
      if (match) return log.replace(match[0], `Analyst recommends ${match[1]} for ${match[2]} with ${match[3]}% confidence`);
    }
    if (log.includes('Risk: APPROVED')) return log.replace(/Risk: APPROVED.*/, 'Risk agent approved. All policies passed.');
    if (log.includes('Risk: BLOCKED')) return log.replace(/Risk: BLOCKED — (.+)/, 'Risk agent blocked. Violations: $1');
    return log;
  };

  const resetStates = () => {
    setAnalystStatus('idle');
    setIntentStatus('idle');
    setDelegationStatus('idle');
    setRiskStatus('idle');
    setTraderStatus('idle');
    setPipelineSteps([]);
  };

  const handleRun = useCallback(async () => {
    if (!ticker.trim() || running) return;
    const t = ticker.toUpperCase();
    resetStates();
    setLogs([]);
    setRunning(true);

    addLog(`Pipeline initiated for ${t}`);
    addLog(isAlpacaConfigured() ? 'Alpaca Paper Trading: CONNECTED' : 'Execution mode: Simulation');

    if (useUploadedData && dataset.length > 0) {
      addLog(`Using uploaded dataset (${dataset.length} rows) as data source`);
      setAnalystStatus('processing');

      const pipelineCallbacks = {
        onLog: addLog,
        onStepStart: (agent: string) => {
          if (agent === 'analyst') setAnalystStatus('processing');
          if (agent === 'risk') { setIntentStatus('processing'); setRiskStatus('processing'); }
          if (agent === 'trader') setTraderStatus('processing');
        },
      };

      const results = await runDatasetPipeline(dataset, DEFAULT_POLICIES, pipelineCallbacks);

      // Use the last result for display (or the first one with the matching ticker)
      const matchResult = results.find(r => r.ticker === t) || results[0];
      if (matchResult) {
        for (const step of matchResult.steps) {
          const s = step.status === 'complete' ? 'complete' as AgentStatus : 'error' as AgentStatus;
          if (step.agent === 'analyst') setAnalystStatus(s);
          if (step.agent === 'intent') setIntentStatus(s);
          if (step.agent === 'delegation') setDelegationStatus(s);
          if (step.agent === 'risk') setRiskStatus(s);
          if (step.agent === 'trader') setTraderStatus(s);
        }
        setPipelineSteps(matchResult.steps);
      }

      if (results.length > 1) {
        addLog(`\nProcessed ${results.length} tickers from dataset. Showing results for ${matchResult?.ticker || t}.`);
      }
      addLog('Dataset pipeline complete.');
      setRunning(false);
      return;
    }

    addLog('Fetching real-time data from Yahoo Finance...');
    setAnalystStatus('processing');

    const result: PipelineResult = await runLocalPipeline(t, DEFAULT_POLICIES, {
      onLog: addLog,
      onStepStart: (agent) => {
        if (agent === 'analyst') setAnalystStatus('processing');
        if (agent === 'risk') { setIntentStatus('processing'); setRiskStatus('processing'); }
        if (agent === 'trader') setTraderStatus('processing');
      },
    });

    // Map steps to statuses
    for (const step of result.steps) {
      const s = step.status === 'complete' ? 'complete' as AgentStatus : 'error' as AgentStatus;
      if (step.agent === 'analyst') setAnalystStatus(s);
      if (step.agent === 'intent') setIntentStatus(s);
      if (step.agent === 'delegation') setDelegationStatus(s);
      if (step.agent === 'risk') setRiskStatus(s);
      if (step.agent === 'trader') setTraderStatus(s);
    }

    setPipelineSteps(result.steps);
    if (result.error) addLog(`ERROR: ${result.error}`);
    else addLog('Pipeline complete.');

    setRunning(false);
  }, [ticker, running, addLog, useUploadedData, dataset]);

  const displayedLogs = logView === 'human' ? logs.map(formatLogHuman) : logs;

  // Extract step data for display
  const analystData = pipelineSteps.find(s => s.agent === 'analyst')?.data;
  const intentData = pipelineSteps.find(s => s.agent === 'intent')?.data;
  const delegationData = pipelineSteps.find(s => s.agent === 'delegation')?.data;
  const riskData = pipelineSteps.find(s => s.agent === 'risk')?.data;
  const traderData = pipelineSteps.find(s => s.agent === 'trader')?.data;

  return (
    <DashboardLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-sans text-xl font-semibold tracking-tight">Agent Pipeline</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Analyst → Intent → Delegation → Risk → Trader · {isAlpacaConfigured() ? 'Alpaca Paper' : 'Yahoo Finance'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Input
              value={ticker}
              onChange={(e) => setTicker(e.target.value.toUpperCase())}
              placeholder="TICKER"
              className="w-28 font-mono text-sm bg-card border-border"
              disabled={running}
            />
            <Button onClick={handleRun} className="gap-2 text-xs" disabled={running}>
              <Play className="h-3 w-3" /> {running ? 'Running...' : 'Run Pipeline'}
            </Button>
          </div>
        </div>

        {/* Config panels */}
        <div className="grid grid-cols-2 gap-3">
          <AlpacaConfigPanel />
          <DataUpload />
        </div>

        {/* Pipeline visualization */}
        <div className="flex items-center justify-center py-6 overflow-x-auto">
          <AgentNode name="Analyst" description="Market analysis" icon={BarChart3} status={analystStatus}
            output={analystData ? `${analystData.action} ${analystData.ticker}\nConfidence: ${Math.round((analystData.confidence as number) * 100)}%\n${analystData.reasoning}` : undefined} />
          <FlowArrow active={analystStatus === 'complete'} />
          <AgentNode name="Intent" description="Structured validation" icon={FileCheck} status={intentStatus}
            output={intentData ? (intentData.valid ? 'Intent validated ✓\nAuthority + Data checks passed' : `Intent REJECTED\n${(intentData.violations as any[])?.map((v: any) => v.message).join('\n')}`) : undefined} />
          <FlowArrow active={intentStatus === 'complete'} />
          <AgentNode name="Delegation" description="Bounded authority" icon={Users} status={delegationStatus || 'idle'}
            output={delegationData ? `Grant: ${delegationData.from} → ${delegationData.to}\n${delegationData.ticker}: max ${delegationData.maxQuantity} shares\n$${(delegationData.maxNotional as number)?.toLocaleString()} notional` : (analystStatus === 'complete' ? 'No delegation needed' : undefined)} />
          <FlowArrow active={delegationStatus === 'complete' || riskStatus !== 'idle'} />
          <AgentNode name="Risk" description="Policy engine" icon={ShieldCheck} status={riskStatus}
            output={riskData ? (riskData.approved ? `Approved ✓\n${riskData.policiesChecked} policies checked` : `Blocked ✗\n${(riskData.violations as string[])?.join('\n')}`) : undefined} />
          <FlowArrow active={riskStatus === 'complete'} />
          <AgentNode name="Trader" description={isAlpacaConfigured() ? 'Alpaca Paper' : 'Execution engine'} icon={Cpu} status={traderStatus}
            output={traderData ? (traderData.source === 'ALPACA_PAPER' ? `Alpaca Order: ${traderData.alpaca_order_id}\nStatus: ${traderData.status}\n${traderData.side} ${traderData.quantity}x ${traderData.ticker}` : traderData.reason as string || `${traderData.side} ${traderData.quantity}x ${traderData.ticker} @ $${traderData.execution_price}`) : undefined} />
        </div>

        {/* Policy evaluations detail */}
        {riskData?.evaluations && (
          <div className="border border-border rounded bg-card p-4">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Policy Evaluations ({(riskData.evaluations as any[]).length} rules)</h2>
            <div className="grid grid-cols-2 gap-2">
              {(riskData.evaluations as any[]).map((e: any, i: number) => (
                <div key={i} className={cn("flex items-start gap-2 text-[10px] p-2 rounded", e.passed ? 'bg-success/5' : 'bg-destructive/5')}>
                  <span className={cn("font-semibold shrink-0", e.passed ? 'text-success' : 'text-destructive')}>
                    {e.passed ? 'PASS' : 'FAIL'}
                  </span>
                  <div>
                    <span className="font-medium text-foreground">{e.rule}</span>
                    <span className="text-muted-foreground ml-1">({e.type})</span>
                    <p className="text-muted-foreground mt-0.5">{e.reason}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Log section */}
        <div className="border border-border rounded bg-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <h2 className="font-sans text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pipeline Log</h2>
            <div className="flex rounded overflow-hidden border border-border">
              <button
                onClick={() => setLogView('human')}
                className={cn("px-3 py-1 text-[10px] font-medium transition-colors", logView === 'human' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}
              >
                Human
              </button>
              <button
                onClick={() => setLogView('raw')}
                className={cn("px-3 py-1 text-[10px] font-medium transition-colors", logView === 'raw' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}
              >
                Raw
              </button>
            </div>
          </div>
          <div className="h-64 overflow-auto p-4 text-xs leading-relaxed">
            {displayedLogs.length === 0 ? (
              <span className="text-muted-foreground">Enter a ticker and click Run Pipeline to begin...</span>
            ) : (
              displayedLogs.map((log, i) => (
                <div key={i} className={cn(
                  "py-0.5",
                  (log.includes('REJECTED') || log.includes('BLOCKED') || log.includes('ERROR') || log.includes('FAIL')) ? 'text-destructive' :
                  (log.includes('APPROVED') || log.includes('EXECUTED') || log.includes('PASSED') || log.includes('complete') || log.includes('SUBMITTED')) ? 'text-success' :
                  (log.includes('Delegation:') || log.includes('Grant:')) ? 'text-blue-600' :
                  'text-muted-foreground'
                )}>
                  {log}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
