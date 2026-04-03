import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { MetricCard } from '@/components/shared/MetricCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { mockPortfolio, mockHoldings } from '@/lib/mock-data';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DollarSign, TrendingUp, Wallet, PieChart } from 'lucide-react';
import { PieChart as RePie, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

import { cn } from '@/lib/utils';

const COLORS = [
  'hsl(0, 0%, 20%)',
  'hsl(0, 0%, 40%)',
  'hsl(215, 14%, 34%)', // Accent
  'hsl(0, 0%, 60%)',
  'hsl(0, 0%, 80%)',
];

export default function PortfolioPage() {
  const portfolio = mockPortfolio;
  const holdings = mockHoldings;
  const investedValue = portfolio.total_value - portfolio.cash;
  const totalPnL = holdings.reduce((sum, h) => sum + (h.current_price - h.avg_cost) * h.quantity, 0);
  const totalPnLPct = ((totalPnL / (portfolio.total_value - totalPnL)) * 100).toFixed(2);

  const chartData = holdings.map((h) => ({
    name: h.ticker,
    value: h.current_price * h.quantity,
  }));

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-mono text-xl font-bold text-foreground tracking-wide">
              PORTFOLIO STATE
            </h1>
            <p className="text-xs text-muted-foreground font-mono mt-1">
              {portfolio.name} · Updated {new Date(portfolio.updated_at).toLocaleTimeString()}
            </p>
          </div>
          <StatusBadge status="success" label="LIVE" pulse />
        </div>

        {/* Hero Section */}
        <div className="flex flex-col gap-6 pb-6">
          <div>
            <h2 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">Total Portfolio Value</h2>
            <div className="flex items-baseline gap-4">
              <span className="font-sans text-5xl font-semibold tracking-tight text-foreground">
                ${portfolio.total_value.toLocaleString()}
              </span>
              <span className={cn("font-sans text-lg font-medium", totalPnL >= 0 ? "text-success" : "text-destructive")}>
                {totalPnL >= 0 ? '+' : ''}{totalPnLPct}%
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-12 mt-2">
            <MetricCard
              label="Invested"
              value={`$${investedValue.toLocaleString()}`}
            />
            <MetricCard
              label="Cash"
              value={`$${portfolio.cash.toLocaleString()}`}
            />
            <MetricCard
              label="Total P&L"
              value={`$${totalPnL.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
              change={{ value: `${totalPnLPct}%`, positive: totalPnL >= 0 }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* Holdings table */}
          <div className="col-span-2">
            <div className="pb-4">
              <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-foreground">Holdings</h2>
            </div>
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border hover:bg-transparent">
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground">Ticker</TableHead>
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground text-right">Qty</TableHead>
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground text-right">Avg Cost</TableHead>
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground text-right">Price</TableHead>
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground text-right">Mkt Value</TableHead>
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground text-right">P&L</TableHead>
                  <TableHead className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground text-right">P&L %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holdings.map((h) => {
                  const pnl = (h.current_price - h.avg_cost) * h.quantity;
                  const pnlPct = ((h.current_price - h.avg_cost) / h.avg_cost * 100).toFixed(2);
                  return (
                    <TableRow key={h.id} className="border-b border-border/40 hover:bg-black/5 transition-colors">
                      <TableCell className="font-mono font-medium text-foreground">{h.ticker}</TableCell>
                      <TableCell className="font-mono text-right text-foreground">{h.quantity}</TableCell>
                      <TableCell className="font-mono text-right text-muted-foreground">${h.avg_cost.toFixed(2)}</TableCell>
                      <TableCell className="font-mono text-right text-foreground">${h.current_price.toFixed(2)}</TableCell>
                      <TableCell className="font-mono text-right text-foreground">${(h.current_price * h.quantity).toLocaleString()}</TableCell>
                      <TableCell className={cn("font-mono text-right", pnl >= 0 ? "text-success" : "text-destructive")}>
                        {pnl >= 0 ? '+' : ''}${pnl.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className={cn("font-mono text-right", pnl >= 0 ? "text-success" : "text-destructive")}>
                        {pnl >= 0 ? '+' : ''}{pnlPct}%
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Allocation chart */}
          <div>
            <div className="pb-4">
              <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-foreground mb-4">Allocation</h2>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <RePie>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  innerRadius={80}
                  strokeWidth={1}
                  stroke="hsl(60, 11%, 96%)"
                >
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: 'hsl(0, 0%, 100%)', border: '1px solid hsl(0, 0%, 90%)', borderRadius: '4px', fontFamily: 'Inter', fontSize: '12px', color: '#111' }}
                  formatter={(value: number) => [`$${value.toLocaleString()}`, 'Value']}
                />
              </RePie>
            </ResponsiveContainer>
            <div className="mt-4 space-y-2">
              {chartData.map((d, i) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="font-mono text-muted-foreground">{d.name}</span>
                  </div>
                  <span className="font-mono">{((d.value / investedValue) * 100).toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
