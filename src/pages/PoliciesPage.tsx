import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { MetricCard } from '@/components/shared/MetricCard';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Shield, AlertTriangle, CheckCircle, XCircle, Code } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DEFAULT_POLICIES, evaluatePolicies, type PolicyRule, type ExecutionContext } from '@/lib/policy-engine';
import { createTradeIntent } from '@/lib/intent-engine';

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<PolicyRule[]>(DEFAULT_POLICIES);
  const [testTicker, setTestTicker] = useState('');
  const [testAction, setTestAction] = useState<'BUY' | 'SELL'>('BUY');
  const [testQty, setTestQty] = useState(10);
  const [testResult, setTestResult] = useState<{ allowed: boolean; evaluations: { rule: string; type: string; passed: boolean; reason: string }[] } | null>(null);
  const [showJSON, setShowJSON] = useState(false);

  const togglePolicy = (id: string) => {
    setPolicies((prev) => prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p)));
  };

  const updateConstraint = (id: string, key: string, value: unknown) => {
    setPolicies((prev) =>
      prev.map((p) => (p.id === id ? { ...p, constraint: { ...p.constraint, [key]: value } } : p))
    );
  };

  const runTest = () => {
    if (!testTicker.trim()) return;
    const t = testTicker.toUpperCase();
    const intent = createTradeIntent('trader', t, testAction, testQty, 150, 0.75, 'Policy simulator test');
    const ctx: ExecutionContext = {
      currentTime: new Date(),
      portfolioValue: 150000,
      dailyTradeCount: 2,
      dailyNotional: 15000,
      existingPositions: {},
    };
    const result = evaluatePolicies(policies, intent, ctx);
    setTestResult({
      allowed: result.allowed,
      evaluations: result.evaluations.map(e => ({ rule: e.ruleName, type: e.ruleType, passed: e.passed, reason: e.reason })),
    });
  };

  const activeCount = policies.filter(p => p.enabled).length;
  const blockedCount = testResult ? testResult.evaluations.filter(e => !e.passed).length : 0;

  const renderConstraintEditor = (policy: PolicyRule) => {
    const c = policy.constraint;
    const fields: { label: string; key: string; value: number | string | boolean | undefined; type: 'number' | 'text' }[] = [];

    if (c.maxQuantity !== undefined) fields.push({ label: 'Max Qty', key: 'maxQuantity', value: c.maxQuantity, type: 'number' });
    if (c.maxNotional !== undefined) fields.push({ label: 'Max Notional ($)', key: 'maxNotional', value: c.maxNotional, type: 'number' });
    if (c.maxDailyTrades !== undefined) fields.push({ label: 'Max Daily Trades', key: 'maxDailyTrades', value: c.maxDailyTrades, type: 'number' });
    if (c.maxDailyNotional !== undefined) fields.push({ label: 'Max Daily Notional ($)', key: 'maxDailyNotional', value: c.maxDailyNotional, type: 'number' });
    if (c.minConfidence !== undefined) fields.push({ label: 'Min Confidence', key: 'minConfidence', value: c.minConfidence, type: 'number' });
    if (c.maxPortfolioExposurePct !== undefined) fields.push({ label: 'Max Exposure %', key: 'maxPortfolioExposurePct', value: c.maxPortfolioExposurePct, type: 'number' });
    if (c.maxSingleOrderValue !== undefined) fields.push({ label: 'Max Order Value ($)', key: 'maxSingleOrderValue', value: c.maxSingleOrderValue, type: 'number' });
    if (c.maxPositionPct !== undefined) fields.push({ label: 'Max Position %', key: 'maxPositionPct', value: c.maxPositionPct, type: 'number' });
    if (c.marketOpenHour !== undefined) fields.push({ label: 'Market Open (UTC)', key: 'marketOpenHour', value: c.marketOpenHour, type: 'number' });
    if (c.marketCloseHour !== undefined) fields.push({ label: 'Market Close (UTC)', key: 'marketCloseHour', value: c.marketCloseHour, type: 'number' });

    if (fields.length === 0) return null;

    return (
      <div className="mt-3 space-y-1.5">
        {fields.map(f => (
          <div key={f.key} className="flex items-center gap-2">
            <label className="text-[10px] uppercase tracking-wider text-muted-foreground w-36">{f.label}</label>
            <Input
              type="number"
              step={f.key === 'minConfidence' ? '0.01' : '1'}
              value={f.value as number}
              onChange={(e) => updateConstraint(policy.id, f.key, Number(e.target.value))}
              className="w-28 h-7 text-xs bg-card border-border font-mono"
            />
          </div>
        ))}
      </div>
    );
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-sans text-xl font-semibold tracking-tight">Declarative Policy Engine</h1>
            <p className="text-xs text-muted-foreground mt-1">
              {policies.length} policy rules · Data-driven enforcement · No hardcoded logic
            </p>
          </div>
          <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => setShowJSON(!showJSON)}>
            <Code className="h-3 w-3" /> {showJSON ? 'Hide' : 'Show'} JSON Schema
          </Button>
        </div>

        {/* Metrics */}
        <div className="flex items-center gap-12">
          <MetricCard label="Total Rules" value={policies.length.toString()} icon={Shield} />
          <MetricCard label="Active" value={activeCount.toString()} icon={CheckCircle} />
          <MetricCard label="Rule Types" value={new Set(policies.map(p => p.type)).size.toString()} icon={Shield} />
          <MetricCard label="Blocking" value={policies.filter(p => p.action === 'BLOCK' && p.enabled).length.toString()} icon={XCircle} />
        </div>

        {/* JSON Schema view */}
        {showJSON && (
          <div className="border border-border rounded bg-card p-4">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Declarative Policy Schema (JSON)</h2>
            <pre className="text-[10px] font-mono text-muted-foreground overflow-auto max-h-64 bg-muted/30 p-3 rounded">
              {JSON.stringify(policies, null, 2)}
            </pre>
          </div>
        )}

        <div className="grid grid-cols-2 gap-6">
          {/* Policies list */}
          <div className="space-y-3">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted-foreground">Policy Rules ({policies.length})</h2>
            {policies.map((policy) => (
              <div
                key={policy.id}
                className={cn(
                  "border bg-card p-4 transition-all rounded",
                  policy.enabled ? "border-border" : "border-border/50 opacity-60"
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-sans text-sm font-semibold">{policy.name}</h3>
                    <StatusBadge status={policy.enabled ? 'success' : 'idle'} label={policy.enabled ? 'ON' : 'OFF'} />
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">{policy.type}</span>
                    <span className={cn("text-[9px] px-1.5 py-0.5 rounded font-mono", policy.action === 'BLOCK' ? 'bg-destructive/10 text-destructive' : 'bg-yellow-100 text-yellow-700')}>
                      {policy.action}
                    </span>
                  </div>
                  <Switch checked={policy.enabled} onCheckedChange={() => togglePolicy(policy.id)} />
                </div>
                <p className="text-xs text-muted-foreground">{policy.description}</p>
                {policy.enabled && renderConstraintEditor(policy)}
              </div>
            ))}
          </div>

          <div className="space-y-6">
            {/* Policy simulator */}
            <div className="border border-border bg-card p-4 rounded">
              <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Policy Simulator</h2>
              <div className="flex gap-2 mb-3">
                <Input
                  value={testTicker}
                  onChange={(e) => setTestTicker(e.target.value.toUpperCase())}
                  placeholder="Ticker..."
                  className="text-sm bg-card border-border w-24"
                />
                <select
                  value={testAction}
                  onChange={(e) => setTestAction(e.target.value as 'BUY' | 'SELL')}
                  className="h-9 px-2 text-xs bg-card border border-border rounded"
                >
                  <option value="BUY">BUY</option>
                  <option value="SELL">SELL</option>
                </select>
                <Input
                  type="number"
                  value={testQty}
                  onChange={(e) => setTestQty(Number(e.target.value))}
                  placeholder="Qty"
                  className="text-sm bg-card border-border w-20 font-mono"
                />
                <Button onClick={runTest} size="sm" className="text-xs">Simulate</Button>
              </div>
              {testResult && (
                <div className="space-y-2">
                  <StatusBadge
                    status={testResult.allowed ? 'success' : 'error'}
                    label={testResult.allowed ? 'ALL PASSED' : `${blockedCount} VIOLATION${blockedCount > 1 ? 'S' : ''}`}
                  />
                  <div className="mt-2 space-y-1 max-h-48 overflow-auto">
                    {testResult.evaluations.map((e, i) => (
                      <div key={i} className={cn(
                        "flex items-start gap-2 text-[10px] p-1.5 rounded",
                        e.passed ? 'bg-success/5' : 'bg-destructive/5'
                      )}>
                        <span className={cn("font-bold shrink-0", e.passed ? 'text-success' : 'text-destructive')}>
                          {e.passed ? 'PASS' : 'FAIL'}
                        </span>
                        <div>
                          <span className="font-medium text-foreground">{e.rule}</span>
                          <p className="text-muted-foreground">{e.reason}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Intent model reference */}
            <div className="border border-border bg-card p-4 rounded">
              <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Intent Model</h2>
              <div className="space-y-2 text-[10px]">
                <div className="flex items-center gap-2">
                  <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground">TRADE</span>
                  <span className="text-muted-foreground">Buy/Sell/Hold execution request</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground">ANALYZE</span>
                  <span className="text-muted-foreground">Market data analysis request</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground">DELEGATE</span>
                  <span className="text-muted-foreground">Authority transfer between agents</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground">QUERY_DATA</span>
                  <span className="text-muted-foreground">Read-only data access</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground">MODIFY_POLICY</span>
                  <span className="text-muted-foreground">Runtime policy adjustment</span>
                </div>
              </div>
              <div className="mt-3 border-t border-border pt-3">
                <h3 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Authority Matrix</h3>
                <div className="grid grid-cols-4 gap-1 text-[9px]">
                  <div className="font-semibold text-muted-foreground">Role</div>
                  <div className="font-semibold text-muted-foreground">Trade</div>
                  <div className="font-semibold text-muted-foreground">Delegate</div>
                  <div className="font-semibold text-muted-foreground">Analyze</div>
                  <div className="font-mono">analyst</div><div>✗</div><div>✓</div><div>✓</div>
                  <div className="font-mono">risk</div><div>✗</div><div>✗</div><div>✓</div>
                  <div className="font-mono">trader</div><div>✓</div><div>✗</div><div>✗</div>
                  <div className="font-mono">system</div><div>✓</div><div>✓</div><div>✓</div>
                </div>
              </div>
            </div>

            {/* Delegation info */}
            <div className="border border-border bg-card p-4 rounded">
              <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Bounded Delegation</h2>
              <div className="text-[10px] text-muted-foreground space-y-1.5">
                <p>Analyst can delegate trade execution to Trader with:</p>
                <ul className="list-disc list-inside space-y-0.5 ml-2">
                  <li>Capped share quantity per delegation</li>
                  <li>Maximum notional value limit</li>
                  <li>Restricted to specific tickers</li>
                  <li>Allowed actions (BUY only, no SELL)</li>
                  <li>Time-limited grants (auto-expire)</li>
                </ul>
                <p className="mt-2 font-medium text-foreground">Attempting to exceed granted authority is automatically blocked and logged.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
