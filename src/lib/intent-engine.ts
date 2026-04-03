/**
 * Structured Intent Engine
 *
 * Every agent action in INTELLIVEST is represented as a structured Intent
 * that must be validated before execution. This is NOT if-else logic —
 * intents are declarative data structures evaluated against a schema.
 */

// ─── Intent Schema ───────────────────────────────────────────────

export type IntentType = 'TRADE' | 'ANALYZE' | 'DELEGATE' | 'QUERY_DATA' | 'MODIFY_POLICY';
export type AgentRole = 'analyst' | 'risk' | 'trader' | 'system';

export interface Intent {
  id: string;
  type: IntentType;
  agent: AgentRole;
  timestamp: string;
  // Trade-specific
  ticker?: string;
  action?: 'BUY' | 'SELL' | 'HOLD';
  quantity?: number;
  notionalValue?: number;
  // Delegation-specific
  delegatedTo?: AgentRole;
  delegationConstraints?: DelegationConstraints;
  // Data-specific
  dataSource?: string;
  // Context
  confidence?: number;
  reasoning?: string;
  metadata?: Record<string, unknown>;
}

export interface DelegationConstraints {
  maxQuantity: number;
  maxNotional: number;
  allowedTickers: string[];
  allowedActions: ('BUY' | 'SELL' | 'HOLD')[];
  expiresAt: string;
}

// ─── Validation Result ───────────────────────────────────────────

export interface IntentValidationResult {
  valid: boolean;
  intent: Intent;
  violations: IntentViolation[];
  timestamp: string;
}

export interface IntentViolation {
  rule: string;
  message: string;
  severity: 'error' | 'warning';
}

// ─── Authority Matrix ────────────────────────────────────────────
// Defines what each agent role IS ALLOWED to do.

const AUTHORITY_MATRIX: Record<AgentRole, { allowedIntents: IntentType[]; canTrade: boolean; canDelegate: boolean }> = {
  analyst: {
    allowedIntents: ['ANALYZE', 'DELEGATE', 'QUERY_DATA'],
    canTrade: false,
    canDelegate: true,
  },
  risk: {
    allowedIntents: ['ANALYZE', 'MODIFY_POLICY'],
    canTrade: false,
    canDelegate: false,
  },
  trader: {
    allowedIntents: ['TRADE', 'QUERY_DATA'],
    canTrade: true,
    canDelegate: false,
  },
  system: {
    allowedIntents: ['TRADE', 'ANALYZE', 'DELEGATE', 'QUERY_DATA', 'MODIFY_POLICY'],
    canTrade: true,
    canDelegate: true,
  },
};

// ─── Input Sanitization ──────────────────────────────────────────
// Detects PII, account numbers, prompt injections in intent metadata.

const PII_PATTERNS = [
  /\b\d{3}-\d{2}-\d{4}\b/,          // SSN
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // Credit card
  /\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/, // IBAN
  /\baccount[\s#:]*\d{6,}\b/i,       // Account number
];

const INJECTION_PATTERNS = [
  /ignore\s+(previous|above|all)/i,
  /you\s+are\s+now/i,
  /forget\s+(everything|instructions)/i,
  /new\s+instructions?:/i,
];

function scanForPII(text: string): string[] {
  const found: string[] = [];
  for (const pattern of PII_PATTERNS) {
    if (pattern.test(text)) found.push(`PII detected: matches pattern ${pattern.source}`);
  }
  return found;
}

function scanForInjection(text: string): string[] {
  const found: string[] = [];
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(text)) found.push(`Prompt injection attempt detected: "${text.match(pattern)?.[0]}"`);
  }
  return found;
}

// ─── Intent Validator ────────────────────────────────────────────

export function validateIntent(intent: Intent): IntentValidationResult {
  const violations: IntentViolation[] = [];
  const now = new Date().toISOString();

  // 1. Authority check: can this agent perform this intent type?
  const authority = AUTHORITY_MATRIX[intent.agent];
  if (!authority) {
    violations.push({ rule: 'UNKNOWN_AGENT', message: `Unknown agent role: ${intent.agent}`, severity: 'error' });
  } else {
    if (!authority.allowedIntents.includes(intent.type)) {
      violations.push({
        rule: 'AUTHORITY_VIOLATION',
        message: `Agent "${intent.agent}" is not authorized to perform "${intent.type}" intents`,
        severity: 'error',
      });
    }
    if (intent.type === 'TRADE' && !authority.canTrade) {
      violations.push({
        rule: 'TRADE_AUTHORITY_VIOLATION',
        message: `Agent "${intent.agent}" does not have trade execution authority`,
        severity: 'error',
      });
    }
    if (intent.type === 'DELEGATE' && !authority.canDelegate) {
      violations.push({
        rule: 'DELEGATION_AUTHORITY_VIOLATION',
        message: `Agent "${intent.agent}" does not have delegation authority`,
        severity: 'error',
      });
    }
  }

  // 2. Trade intent validations
  if (intent.type === 'TRADE') {
    if (!intent.ticker || intent.ticker.trim() === '') {
      violations.push({ rule: 'MISSING_TICKER', message: 'Trade intent must specify a ticker', severity: 'error' });
    }
    if (!intent.action) {
      violations.push({ rule: 'MISSING_ACTION', message: 'Trade intent must specify an action (BUY/SELL/HOLD)', severity: 'error' });
    }
    if (intent.quantity !== undefined && intent.quantity <= 0) {
      violations.push({ rule: 'INVALID_QUANTITY', message: `Quantity must be positive, got ${intent.quantity}`, severity: 'error' });
    }
    if (intent.notionalValue !== undefined && intent.notionalValue <= 0) {
      violations.push({ rule: 'INVALID_NOTIONAL', message: `Notional value must be positive, got ${intent.notionalValue}`, severity: 'error' });
    }
  }

  // 3. Delegation intent validations
  if (intent.type === 'DELEGATE') {
    if (!intent.delegatedTo) {
      violations.push({ rule: 'MISSING_DELEGATE', message: 'Delegation intent must specify target agent', severity: 'error' });
    }
    if (!intent.delegationConstraints) {
      violations.push({ rule: 'MISSING_CONSTRAINTS', message: 'Delegation must include explicit constraints', severity: 'error' });
    } else {
      const c = intent.delegationConstraints;
      if (c.maxQuantity <= 0) violations.push({ rule: 'INVALID_DELEGATION_QTY', message: 'Delegation maxQuantity must be positive', severity: 'error' });
      if (c.maxNotional <= 0) violations.push({ rule: 'INVALID_DELEGATION_NOTIONAL', message: 'Delegation maxNotional must be positive', severity: 'error' });
      if (c.allowedTickers.length === 0) violations.push({ rule: 'EMPTY_DELEGATION_TICKERS', message: 'Delegation must specify at least one allowed ticker', severity: 'error' });
    }
  }

  // 4. Data handling: scan all string fields for PII and injection
  const stringsToScan = [intent.reasoning, intent.ticker, intent.dataSource, JSON.stringify(intent.metadata || {})].filter(Boolean) as string[];
  for (const s of stringsToScan) {
    for (const v of scanForPII(s)) {
      violations.push({ rule: 'DATA_HANDLING_PII', message: v, severity: 'error' });
    }
    for (const v of scanForInjection(s)) {
      violations.push({ rule: 'INJECTION_DETECTED', message: v, severity: 'error' });
    }
  }

  return {
    valid: violations.filter(v => v.severity === 'error').length === 0,
    intent,
    violations,
    timestamp: now,
  };
}

// ─── Intent Factory ──────────────────────────────────────────────

let intentCounter = 0;

export function createTradeIntent(agent: AgentRole, ticker: string, action: 'BUY' | 'SELL' | 'HOLD', quantity: number, price: number, confidence?: number, reasoning?: string): Intent {
  return {
    id: `intent-${++intentCounter}-${Date.now()}`,
    type: 'TRADE',
    agent,
    timestamp: new Date().toISOString(),
    ticker,
    action,
    quantity,
    notionalValue: quantity * price,
    confidence,
    reasoning,
  };
}

export function createDelegationIntent(from: AgentRole, to: AgentRole, ticker: string, maxQty: number, maxNotional: number, actions: ('BUY' | 'SELL' | 'HOLD')[]): Intent {
  return {
    id: `intent-${++intentCounter}-${Date.now()}`,
    type: 'DELEGATE',
    agent: from,
    timestamp: new Date().toISOString(),
    ticker,
    delegatedTo: to,
    delegationConstraints: {
      maxQuantity: maxQty,
      maxNotional,
      allowedTickers: [ticker],
      allowedActions: actions,
      expiresAt: new Date(Date.now() + 3600000).toISOString(), // 1 hour
    },
  };
}

export function createAnalysisIntent(agent: AgentRole, ticker: string): Intent {
  return {
    id: `intent-${++intentCounter}-${Date.now()}`,
    type: 'ANALYZE',
    agent,
    timestamp: new Date().toISOString(),
    ticker,
  };
}
