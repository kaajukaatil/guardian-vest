export interface Portfolio {
  id: string;
  user_id: string;
  name: string;
  cash: number;
  total_value: number;
  created_at: string;
  updated_at: string;
}

export interface Holding {
  id: string;
  portfolio_id: string;
  ticker: string;
  quantity: number;
  avg_cost: number;
  current_price: number;
  created_at: string;
  updated_at: string;
}

export interface TradeRecommendation {
  id: string;
  portfolio_id: string;
  ticker: string;
  action: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  reasoning: string;
  risk_estimate: string;
  market_data: Record<string, unknown>;
  created_at: string;
}

export interface RiskValidation {
  id: string;
  recommendation_id: string;
  approved: boolean;
  violations: string[];
  sanitized_order: Record<string, unknown> | null;
  confidence_adjustment: number;
  validation_details: Record<string, unknown>;
  created_at: string;
}

export interface TradeExecution {
  id: string;
  risk_validation_id: string;
  transaction_id: string;
  status: 'EXECUTED' | 'FAILED' | 'CANCELLED';
  execution_price: number;
  quantity: number;
  ticker: string;
  side: 'BUY' | 'SELL';
  executed_at: string;
}

export interface AuditLog {
  id: string;
  agent_id: string;
  action: string;
  input_summary: string;
  output_summary: string;
  policy_result: 'PASS' | 'FAIL' | 'N/A';
  severity: 'info' | 'warning' | 'violation' | 'critical';
  details: Record<string, unknown>;
  created_at: string;
}

export interface Policy {
  id: string;
  user_id: string;
  name: string;
  description: string;
  enabled: boolean;
  config: PolicyConfig;
  created_at: string;
  updated_at: string;
}

export interface PolicyConfig {
  max_trade_size_pct?: number;
  max_daily_trades?: number;
  allowed_tickers?: string[];
  no_short_selling?: boolean;
  max_position_pct?: number;
  min_confidence?: number;
  // Dynamic whitelist
  allowed_universe?: 'S&P500' | 'NIFTY50' | 'CUSTOM';
  min_market_cap?: number;
  min_volume?: number;
}

export interface PolicyViolation {
  id: string;
  policy_id: string;
  portfolio_id: string;
  recommendation_id: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  violation_type: string;
  details: string;
  created_at: string;
}

export type AgentStatus = 'idle' | 'processing' | 'complete' | 'error';

export interface PipelineState {
  analyst: AgentStatus;
  risk: AgentStatus;
  trader: AgentStatus;
  currentTicker: string | null;
  recommendation: TradeRecommendation | null;
  validation: RiskValidation | null;
  execution: TradeExecution | null;
}

export interface MarketData {
  ticker: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
  marketCap: number;
  pe: number;
  fiftyDayAvg: number;
  twoHundredDayAvg: number;
}

export interface ConfidenceBreakdown {
  trend: 'Strong' | 'Moderate' | 'Weak';
  volume: 'High' | 'Normal' | 'Low';
  volatility: 'High' | 'Moderate' | 'Low';
  overall: number;
}

export interface AnalysisFactors {
  trendStrength: string;
  volumeSignal: string;
  riskLevel: string;
  reasoning: string;
}
