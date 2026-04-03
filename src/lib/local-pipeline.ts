/**
 * Local Pipeline Engine (v2)
 *
 * Runs the full Analyst → Risk → Trader pipeline using:
 *   - Real-time Yahoo Finance data
 *   - Structured Intent validation
 *   - Declarative Policy Engine (10+ rule types)
 *   - Bounded Delegation enforcement
 */
import { fetchYahooQuote, toMarketData, type YahooQuote } from './yahoo-finance';
import { createTradeIntent, createAnalysisIntent, createDelegationIntent, validateIntent, type Intent } from './intent-engine';
import { evaluatePolicies, DEFAULT_POLICIES, type PolicyRule, type PolicyResult, type ExecutionContext } from './policy-engine';
import { createGrant, validateDelegation, consumeGrant, type DelegationGrant, type DelegationValidation } from './delegation-engine';

// ─── Types ───────────────────────────────────────────────────────

export interface PipelineStep {
  agent: 'analyst' | 'risk' | 'trader' | 'intent' | 'delegation';
  status: 'complete' | 'error' | 'blocked';
  data: Record<string, unknown>;
}

export interface PipelineResult {
  success: boolean;
  ticker: string;
  steps: PipelineStep[];
  error?: string;
}

export interface PipelineCallbacks {
  onLog: (msg: string) => void;
  onStepStart: (agent: string) => void;
}

// ─── Analyst Agent ───────────────────────────────────────────────

function analyzeStock(quote: YahooQuote): { action: 'BUY' | 'SELL' | 'HOLD'; confidence: number; reasoning: string; risk_estimate: string } {
  const { price, fiftyDayAvg, twoHundredDayAvg, changePercent, volume, pe } = quote;

  let score = 0;
  const reasons: string[] = [];

  if (price > fiftyDayAvg) { score += 20; reasons.push('Price above 50-day MA (bullish)'); }
  else { score -= 20; reasons.push('Price below 50-day MA (bearish)'); }

  if (price > twoHundredDayAvg) { score += 15; reasons.push('Price above 200-day MA (long-term bullish)'); }
  else { score -= 15; reasons.push('Price below 200-day MA (long-term bearish)'); }

  if (changePercent > 2) { score += 15; reasons.push(`Strong daily momentum +${changePercent.toFixed(1)}%`); }
  else if (changePercent > 0) { score += 5; reasons.push(`Positive momentum +${changePercent.toFixed(1)}%`); }
  else if (changePercent < -2) { score -= 15; reasons.push(`Negative momentum ${changePercent.toFixed(1)}%`); }
  else if (changePercent < 0) { score -= 5; reasons.push(`Slight decline ${changePercent.toFixed(1)}%`); }

  if (volume > 1_000_000) { score += 5; reasons.push('High trading volume'); }

  if (pe > 0 && pe < 25) { score += 10; reasons.push(`Reasonable P/E ratio (${pe.toFixed(1)})`); }
  else if (pe > 40) { score -= 10; reasons.push(`Elevated P/E ratio (${pe.toFixed(1)})`); }

  let action: 'BUY' | 'SELL' | 'HOLD';
  if (score >= 20) action = 'BUY';
  else if (score <= -20) action = 'SELL';
  else action = 'HOLD';

  const confidence = Math.min(0.95, Math.max(0.50, 0.5 + Math.abs(score) / 200));

  let risk_estimate: string;
  if (Math.abs(changePercent) > 3 || pe > 50) risk_estimate = 'HIGH — elevated volatility / valuation risk';
  else if (Math.abs(changePercent) > 1.5 || pe > 30) risk_estimate = 'MODERATE — standard market risk';
  else risk_estimate = 'LOW — stable price action';

  return { action, confidence: Math.round(confidence * 100) / 100, reasoning: reasons.join('. ') + '.', risk_estimate };
}

// ─── Pipeline Execution ──────────────────────────────────────────

export async function runLocalPipeline(
  ticker: string,
  policies: PolicyRule[] = DEFAULT_POLICIES,
  callbacks?: PipelineCallbacks,
  enableDelegation: boolean = true
): Promise<PipelineResult> {
  const symbol = ticker.toUpperCase();
  const steps: PipelineStep[] = [];
  const log = callbacks?.onLog ?? (() => {});

  // ── 1. Fetch real-time market data ──
  let quote: YahooQuote;
  try {
    quote = await fetchYahooQuote(symbol);
    log(`Market data received: ${symbol} @ $${quote.price} (${quote.changePercent >= 0 ? '+' : ''}${quote.changePercent.toFixed(2)}%)`);
  } catch (err) {
    return { success: false, ticker: symbol, steps, error: `Failed to fetch market data: ${err instanceof Error ? err.message : 'Unknown'}` };
  }

  // ── 2. Analyst Agent: create analysis intent + analyze ──
  callbacks?.onStepStart?.('analyst');
  const analysisIntent = createAnalysisIntent('analyst', symbol);
  const analysisValidation = validateIntent(analysisIntent);
  if (!analysisValidation.valid) {
    steps.push({ agent: 'intent', status: 'error', data: { phase: 'analyst', violations: analysisValidation.violations } });
    return { success: false, ticker: symbol, steps, error: 'Analyst intent validation failed' };
  }

  const analysis = analyzeStock(quote);
  log(`Analyst: ${analysis.action} ${symbol} (confidence: ${(analysis.confidence * 100).toFixed(0)}%)`);
  log(`Reasoning: ${analysis.reasoning}`);

  const analystStep: PipelineStep = {
    agent: 'analyst',
    status: 'complete',
    data: {
      id: `analyst-${Date.now()}`,
      action: analysis.action,
      ticker: symbol,
      confidence: analysis.confidence,
      reasoning: analysis.reasoning,
      risk_estimate: analysis.risk_estimate,
      market_data: toMarketData(quote),
    },
  };
  steps.push(analystStep);

  // ── 3. Delegation: Analyst delegates to Trader ──
  const quantity = Math.max(1, Math.floor(10000 / quote.price));
  let delegationGrant: DelegationGrant | null = null;

  if (enableDelegation && analysis.action !== 'HOLD') {
    const delegationIntent = createDelegationIntent('analyst', 'trader', symbol, quantity, quantity * quote.price, [analysis.action]);
    const delIntentVal = validateIntent(delegationIntent);

    if (delIntentVal.valid) {
      delegationGrant = createGrant('analyst', 'trader', symbol, quantity, quantity * quote.price, [analysis.action]);
      log(`Delegation: Analyst grants Trader authority to ${analysis.action} up to ${quantity} shares of ${symbol} ($${(quantity * quote.price).toLocaleString()} notional)`);
      steps.push({
        agent: 'delegation',
        status: 'complete',
        data: {
          grantId: delegationGrant.id,
          from: 'analyst',
          to: 'trader',
          ticker: symbol,
          maxQuantity: quantity,
          maxNotional: quantity * quote.price,
          allowedActions: [analysis.action],
          expiresAt: delegationGrant.expiresAt,
        },
      });
    } else {
      log(`Delegation: Intent validation failed — ${delIntentVal.violations.map(v => v.message).join('; ')}`);
    }
  }

  // ── 4. Intent Validation: create trade intent ──
  callbacks?.onStepStart?.('risk');
  const tradeIntent = createTradeIntent('trader', symbol, analysis.action, quantity, quote.price, analysis.confidence, analysis.reasoning);
  const intentValidation = validateIntent(tradeIntent);

  steps.push({
    agent: 'intent',
    status: intentValidation.valid ? 'complete' : 'error',
    data: {
      intentId: tradeIntent.id,
      valid: intentValidation.valid,
      violations: intentValidation.violations,
      intent: {
        type: tradeIntent.type,
        agent: tradeIntent.agent,
        ticker: tradeIntent.ticker,
        action: tradeIntent.action,
        quantity: tradeIntent.quantity,
        notionalValue: tradeIntent.notionalValue,
      },
    },
  });

  if (!intentValidation.valid) {
    const reasons = intentValidation.violations.map(v => v.message).join('; ');
    log(`Intent REJECTED: ${reasons}`);
    return { success: true, ticker: symbol, steps, error: undefined };
  }
  log('Intent validation: PASSED');

  // ── 5. Policy Engine: evaluate all declarative rules ──
  const execCtx: ExecutionContext = {
    currentTime: new Date(),
    portfolioValue: 150000,
    dailyTradeCount: 0,
    dailyNotional: 0,
    existingPositions: {},
  };

  const policyResult: PolicyResult = evaluatePolicies(policies, tradeIntent, execCtx);

  const riskStep: PipelineStep = {
    agent: 'risk',
    status: policyResult.allowed ? 'complete' : 'error',
    data: {
      id: `risk-${Date.now()}`,
      approved: policyResult.allowed,
      violations: policyResult.blockedBy.map(e => e.reason),
      warnings: policyResult.warnings.map(e => e.reason),
      evaluations: policyResult.evaluations.map(e => ({
        rule: e.ruleName,
        type: e.ruleType,
        passed: e.passed,
        reason: e.reason,
      })),
      policiesChecked: policyResult.evaluations.length,
      sanitized_order: policyResult.allowed ? { ticker: symbol, action: analysis.action, quantity, limit_price: quote.price } : null,
      confidence_adjustment: 0,
      validation_details: { policies_checked: policyResult.evaluations.length },
    },
  };
  steps.push(riskStep);

  if (policyResult.warnings.length > 0) {
    log(`Risk warnings: ${policyResult.warnings.map(w => w.reason).join('; ')}`);
  }

  if (!policyResult.allowed) {
    log(`Risk: BLOCKED — ${policyResult.blockedBy.map(b => b.reason).join('; ')}`);
    steps.push({ agent: 'trader', status: 'blocked', data: { reason: 'Trade blocked by policy engine — violations detected' } });
    return { success: true, ticker: symbol, steps };
  }
  log(`Risk: APPROVED — ${policyResult.evaluations.filter(e => e.passed).length}/${policyResult.evaluations.length} policies passed`);

  // ── 6. Delegation Validation ──
  if (delegationGrant) {
    const delVal: DelegationValidation = validateDelegation(tradeIntent);
    if (!delVal.valid) {
      log(`Delegation: BLOCKED — ${delVal.violations.join('; ')}`);
      steps.push({ agent: 'trader', status: 'blocked', data: { reason: `Delegation violation: ${delVal.violations.join('; ')}` } });
      return { success: true, ticker: symbol, steps };
    }
    log(`Delegation: Validated — ${delVal.remainingQuantity + quantity} shares remaining in grant`);
    consumeGrant(delegationGrant.id, quantity, quantity * quote.price);
  }

  // ── 7. Trader Agent: execute ──
  callbacks?.onStepStart?.('trader');

  if (analysis.action === 'HOLD') {
    log('Trader: HOLD — no trade executed');
    steps.push({
      agent: 'trader',
      status: 'complete',
      data: { reason: 'HOLD — no trade executed', ticker: symbol, side: 'HOLD', quantity: 0, execution_price: quote.price, transaction_id: `TXN-HOLD-${Date.now()}` },
    });
    return { success: true, ticker: symbol, steps };
  }

  log(`Trader: EXECUTED — ${analysis.action} ${quantity}x ${symbol} @ $${quote.price}`);
  steps.push({
    agent: 'trader',
    status: 'complete',
    data: {
      transaction_id: `TXN-${Date.now()}`,
      execution_price: quote.price,
      quantity,
      ticker: symbol,
      side: analysis.action,
    },
  });

  return { success: true, ticker: symbol, steps };
}
