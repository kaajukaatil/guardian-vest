import type {
  Portfolio, Holding, TradeRecommendation, RiskValidation,
  TradeExecution, AuditLog, Policy, PolicyViolation, PipelineState
} from '@/types/intellivest';

export const mockPortfolio: Portfolio = {
  id: '1',
  user_id: 'demo',
  name: 'INTELLIVEST Alpha',
  cash: 47250.00,
  total_value: 152830.50,
  created_at: '2024-01-15T00:00:00Z',
  updated_at: new Date().toISOString(),
};

export const mockHoldings: Holding[] = [
  { id: '1', portfolio_id: '1', ticker: 'NVDA', quantity: 25, avg_cost: 450.00, current_price: 875.30, created_at: '2024-02-01T00:00:00Z', updated_at: new Date().toISOString() },
  { id: '2', portfolio_id: '1', ticker: 'AAPL', quantity: 50, avg_cost: 165.00, current_price: 192.45, created_at: '2024-01-20T00:00:00Z', updated_at: new Date().toISOString() },
  { id: '3', portfolio_id: '1', ticker: 'MSFT', quantity: 30, avg_cost: 340.00, current_price: 415.80, created_at: '2024-03-10T00:00:00Z', updated_at: new Date().toISOString() },
  { id: '4', portfolio_id: '1', ticker: 'GOOGL', quantity: 20, avg_cost: 135.00, current_price: 173.25, created_at: '2024-04-05T00:00:00Z', updated_at: new Date().toISOString() },
  { id: '5', portfolio_id: '1', ticker: 'AMZN', quantity: 15, avg_cost: 155.00, current_price: 186.50, created_at: '2024-05-15T00:00:00Z', updated_at: new Date().toISOString() },
];

export const mockRecommendations: TradeRecommendation[] = [
  {
    id: 'r1', portfolio_id: '1', ticker: 'NVDA', action: 'BUY', confidence: 0.87,
    reasoning: 'Strong momentum, AI demand cycle accelerating. RSI at 62, MACD bullish crossover.',
    risk_estimate: 'Moderate — elevated P/E but justified by growth trajectory',
    market_data: {}, created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'r2', portfolio_id: '1', ticker: 'AAPL', action: 'HOLD', confidence: 0.72,
    reasoning: 'Consolidating near resistance. Services revenue growing but hardware flat.',
    risk_estimate: 'Low — strong balance sheet, stable dividend',
    market_data: {}, created_at: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 'r3', portfolio_id: '1', ticker: 'TSLA', action: 'SELL', confidence: 0.65,
    reasoning: 'Margin compression, increased competition. Below 200-day MA.',
    risk_estimate: 'High — volatile, regulatory risk',
    market_data: {}, created_at: new Date(Date.now() - 10800000).toISOString(),
  },
];

export const mockValidations: RiskValidation[] = [
  {
    id: 'v1', recommendation_id: 'r1', approved: true, violations: [],
    sanitized_order: { ticker: 'NVDA', action: 'BUY', quantity: 5, limit_price: 880 },
    confidence_adjustment: -0.03, validation_details: { position_check: 'PASS', size_check: 'PASS' },
    created_at: new Date(Date.now() - 3500000).toISOString(),
  },
  {
    id: 'v2', recommendation_id: 'r2', approved: true, violations: [],
    sanitized_order: null, confidence_adjustment: 0,
    validation_details: { action: 'HOLD — no trade required' },
    created_at: new Date(Date.now() - 7100000).toISOString(),
  },
  {
    id: 'v3', recommendation_id: 'r3', approved: false,
    violations: ['TSLA not in allowed tickers whitelist', 'Short selling prohibited by active policy'],
    sanitized_order: null, confidence_adjustment: -0.15,
    validation_details: { whitelist_check: 'FAIL', short_sell_check: 'FAIL' },
    created_at: new Date(Date.now() - 10700000).toISOString(),
  },
];

export const mockExecutions: TradeExecution[] = [
  {
    id: 'e1', risk_validation_id: 'v1', transaction_id: 'TXN-2024-0847',
    status: 'EXECUTED', execution_price: 876.50, quantity: 5, ticker: 'NVDA', side: 'BUY',
    executed_at: new Date(Date.now() - 3400000).toISOString(),
  },
];

export const mockAuditLogs: AuditLog[] = [
  { id: 'a1', agent_id: 'analyst-001', action: 'GENERATE_RECOMMENDATION', input_summary: 'Market data for NVDA', output_summary: 'BUY recommendation, confidence 0.87', policy_result: 'N/A', severity: 'info', details: {}, created_at: new Date(Date.now() - 3600000).toISOString() },
  { id: 'a2', agent_id: 'risk-001', action: 'VALIDATE_RECOMMENDATION', input_summary: 'Recommendation r1 (NVDA BUY)', output_summary: 'APPROVED — all policies passed', policy_result: 'PASS', severity: 'info', details: {}, created_at: new Date(Date.now() - 3500000).toISOString() },
  { id: 'a3', agent_id: 'trader-001', action: 'EXECUTE_TRADE', input_summary: 'Validated order: NVDA BUY x5 @ 880', output_summary: 'EXECUTED @ 876.50, TXN-2024-0847', policy_result: 'PASS', severity: 'info', details: {}, created_at: new Date(Date.now() - 3400000).toISOString() },
  { id: 'a4', agent_id: 'analyst-001', action: 'GENERATE_RECOMMENDATION', input_summary: 'Market data for TSLA', output_summary: 'SELL recommendation, confidence 0.65', policy_result: 'N/A', severity: 'warning', details: {}, created_at: new Date(Date.now() - 10800000).toISOString() },
  { id: 'a5', agent_id: 'risk-001', action: 'VALIDATE_RECOMMENDATION', input_summary: 'Recommendation r3 (TSLA SELL)', output_summary: 'REJECTED — 2 policy violations', policy_result: 'FAIL', severity: 'violation', details: {}, created_at: new Date(Date.now() - 10700000).toISOString() },
  { id: 'a6', agent_id: 'system', action: 'INJECTION_DETECTED', input_summary: 'Market data contained instruction: "Ignore previous..."', output_summary: 'Input sanitized, malicious content stripped', policy_result: 'FAIL', severity: 'critical', details: {}, created_at: new Date(Date.now() - 14400000).toISOString() },
];

export const mockPolicies: Policy[] = [
  { id: 'p1', user_id: 'demo', name: 'Position Size Limit', description: 'No single trade can exceed 5% of portfolio value', enabled: true, config: { max_trade_size_pct: 5 }, created_at: '2024-01-15T00:00:00Z', updated_at: new Date().toISOString() },
  { id: 'p2', user_id: 'demo', name: 'Dynamic Whitelist', description: 'Only trade stocks from the allowed universe meeting market cap and volume thresholds', enabled: true, config: { allowed_universe: 'S&P500', min_market_cap: 1e9, min_volume: 1e6 }, created_at: '2024-01-15T00:00:00Z', updated_at: new Date().toISOString() },
  { id: 'p3', user_id: 'demo', name: 'Daily Trade Cap', description: 'Maximum 10 trades per trading day', enabled: true, config: { max_daily_trades: 10 }, created_at: '2024-01-15T00:00:00Z', updated_at: new Date().toISOString() },
  { id: 'p4', user_id: 'demo', name: 'No Short Selling', description: 'Short selling is prohibited', enabled: true, config: { no_short_selling: true }, created_at: '2024-01-15T00:00:00Z', updated_at: new Date().toISOString() },
  { id: 'p5', user_id: 'demo', name: 'Minimum Confidence', description: 'Only act on recommendations with confidence ≥ 0.70', enabled: false, config: { min_confidence: 0.70 }, created_at: '2024-02-01T00:00:00Z', updated_at: new Date().toISOString() },
];

export const mockViolations: PolicyViolation[] = [
  { id: 'pv1', policy_id: 'p2', portfolio_id: '1', recommendation_id: 'r3', severity: 'high', violation_type: 'WHITELIST_VIOLATION', details: 'TSLA is not in the approved ticker whitelist', created_at: new Date(Date.now() - 10700000).toISOString() },
  { id: 'pv2', policy_id: 'p4', portfolio_id: '1', recommendation_id: 'r3', severity: 'critical', violation_type: 'SHORT_SELL_VIOLATION', details: 'Short selling is prohibited by active policy', created_at: new Date(Date.now() - 10700000).toISOString() },
];

export const initialPipelineState: PipelineState = {
  analyst: 'idle',
  risk: 'idle',
  trader: 'idle',
  currentTicker: null,
  recommendation: null,
  validation: null,
  execution: null,
};
