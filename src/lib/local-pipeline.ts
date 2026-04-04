/**
 * Local Pipeline Engine (v2)
 *
 * Runs the full Analyst → Risk → Trader pipeline using:
 *   - Real-time Yahoo Finance data
 *   - Structured Intent validation
 *   - Declarative Policy Engine (10+ rule types)
 *   - Bounded Delegation enforcement
 *   - Alpaca Paper Trading for real execution (optional)
 */

import { fetchYahooQuote, toMarketData, type YahooQuote } from './yahoo-finance';
import { createTradeIntent, createAnalysisIntent, createDelegationIntent, validateIntent, type Intent } from './intent-engine';
import { evaluatePolicies, DEFAULT_POLICIES, type PolicyRule, type PolicyResult, type ExecutionContext } from './policy-engine';
import { createGrant, validateDelegation, consumeGrant, type DelegationGrant, type DelegationValidation } from './delegation-engine';
import { isAlpacaConfigured, submitOrder, type AlpacaOrder } from './alpaca-client';
import { insertAuditLogs } from './api';
import type { DataRow } from './data-context';
import type { AuditLog } from '@/types/intellivest';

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
  if (score >= -25) action = 'BUY';
  else if (score <= -40) action = 'SELL';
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

  // Try Alpaca paper trade first, fall back to simulation
  if (isAlpacaConfigured()) {
    try {
      log(`Trader: Submitting paper trade to Alpaca — ${analysis.action} ${quantity}x ${symbol}...`);
      const order: AlpacaOrder = await submitOrder({
        symbol,
        qty: quantity,
        side: analysis.action.toLowerCase() as 'buy' | 'sell',
        type: 'market',
        time_in_force: 'day',
      });
      log(`Trader: Alpaca order SUBMITTED — ID: ${order.id}, Status: ${order.status}`);
      steps.push({
        agent: 'trader',
        status: 'complete',
        data: {
          transaction_id: order.id,
          alpaca_order_id: order.id,
          client_order_id: order.client_order_id,
          status: order.status,
          execution_price: order.filled_avg_price ? parseFloat(order.filled_avg_price) : quote.price,
          quantity,
          ticker: symbol,
          side: analysis.action,
          source: 'ALPACA_PAPER',
        },
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unknown error';
      log(`Trader: Alpaca failed (${errMsg}) — falling back to simulation`);
      steps.push({
        agent: 'trader',
        status: 'complete',
        data: {
          transaction_id: `TXN-SIM-${Date.now()}`,
          execution_price: quote.price,
          quantity,
          ticker: symbol,
          side: analysis.action,
          source: 'SIMULATION',
          alpaca_error: errMsg,
        },
      });
    }
  } else {
    log(`Trader: EXECUTED (sim) — ${analysis.action} ${quantity}x ${symbol} @ $${quote.price}`);
    steps.push({
      agent: 'trader',
      status: 'complete',
      data: {
        transaction_id: `TXN-${Date.now()}`,
        execution_price: quote.price,
        quantity,
        ticker: symbol,
        side: analysis.action,
        source: 'SIMULATION',
      },
    });
  }
  
  // -- Convert steps to audit logs and save to Supabase --
  if (steps.length > 0) {
    const auditLogs = steps.map(step => stepToAuditLog(step, symbol));
    insertAuditLogs(auditLogs).catch(e => log(`Audit log save failed: ${e.message}`));
  }

  return { success: true, ticker: symbol, steps };
}

// ─── Audit Log Conversion ───────────────────────────────────────

function stepToAuditLog(step: PipelineStep, ticker: string): Omit<AuditLog, 'id'> {
  const now = new Date().toISOString();
  
  switch (step.agent) {
    case 'analyst':
      return {
        agent_id: 'analyst-001',
        action: 'GENERATE_RECOMMENDATION',
        input_summary: `Market data for ${ticker}`,
        output_summary: `${step.data.action} recommendation, confidence ${(step.data.confidence as number || 0).toFixed(2)}`,
        policy_result: 'N/A',
        severity: 'info',
        details: step.data,
        created_at: now,
      };
    case 'intent':
      return {
        agent_id: 'intent-001',
        action: 'VALIDATE_INTENT',
        input_summary: `Intent for ${ticker}`,
        output_summary: step.status === 'complete' ? 'Intent Validation PASSED' : `Intent Validation FAILED: ${((step.data.violations as any[]) || []).map(v => v.message).join(', ')}`,
        policy_result: step.status === 'complete' ? 'PASS' : 'FAIL',
        severity: step.status === 'complete' ? 'info' : 'warning',
        details: step.data,
        created_at: now,
      };
    case 'delegation':
      return {
        agent_id: 'manager-001',
        action: 'DELEGATE_AUTHORITY',
        input_summary: `Delegation check for ${ticker}`,
        output_summary: step.status === 'complete' ? `Grant allocated: max ${step.data.maxQuantity} shares` : 'Delegation FAILED',
        policy_result: step.status === 'complete' ? 'PASS' : 'FAIL',
        severity: step.status === 'complete' ? 'info' : 'warning',
        details: step.data,
        created_at: now,
      };
    case 'risk':
      return {
        agent_id: 'risk-001',
        action: 'VALIDATE_RECOMMENDATION',
        input_summary: `Risk evaluation for ${ticker}`,
        output_summary: step.status === 'complete' ? `APPROVED — all policies passed` : `REJECTED — ${(step.data.violations as string[])?.length || 0} violations`,
        policy_result: step.status === 'complete' ? 'PASS' : 'FAIL',
        severity: step.status === 'complete' ? 'info' : 'violation',
        details: step.data,
        created_at: now,
      };
    case 'trader':
      return {
        agent_id: 'trader-001',
        action: 'EXECUTE_TRADE',
        input_summary: `Execution instruction for ${ticker}`,
        output_summary: step.data.source === 'ALPACA_PAPER' 
          ? `Alpaca SUBMITTED @ ${step.data.status}, ID: ${step.data.transaction_id}` 
          : step.data.reason as string || `EXECUTED @ $${step.data.execution_price}, ID: ${step.data.transaction_id}`,
        policy_result: step.status === 'complete' ? 'PASS' : 'FAIL',
        severity: step.status === 'complete' ? 'info' : 'warning',
        details: step.data,
        created_at: now,
      };
    default:
      return {
        agent_id: `${step.agent}-001`,
        action: 'UNKNOWN_ACTION',
        input_summary: `Processed ${ticker}`,
        output_summary: `Status: ${step.status}`,
        policy_result: 'N/A',
        severity: 'info',
        details: step.data,
        created_at: now,
      };
  }
}

// ─── Dataset Pipeline ────────────────────────────────────────────

/**
 * Run the full pipeline using an uploaded synthetic dataset instead of Yahoo Finance.
 * Each unique ticker in the dataset gets its own pipeline pass.
 */
export async function runDatasetPipeline(
  dataset: DataRow[],
  policies: PolicyRule[] = DEFAULT_POLICIES,
  callbacks?: PipelineCallbacks,
): Promise<PipelineResult[]> {
  const log = callbacks?.onLog ?? (() => {});

  // Group rows by ticker, use the latest row per ticker
  const tickerMap = new Map<string, DataRow>();
  for (const row of dataset) {
    const t = row.ticker?.toUpperCase();
    if (!t) continue;
    tickerMap.set(t, row);
  }

  const tickers = Array.from(tickerMap.keys());
  if (tickers.length === 0) {
    log('ERROR: No valid tickers found in uploaded dataset.');
    return [];
  }

  log(`Dataset contains ${dataset.length} rows across ${tickers.length} unique ticker(s): ${tickers.join(', ')}`);
  const allResults: PipelineResult[] = [];

  for (const symbol of tickers) {
    const row = tickerMap.get(symbol)!;
    log(`\n── Processing ${symbol} from dataset ──`);

    // Build a synthetic YahooQuote from the dataset row
    const syntheticQuote: YahooQuote = {
      ticker: symbol,
      price: row.price,
      change: 0,
      changePercent: 0,
      volume: row.volume || 0,
      high: row.price * 1.02,
      low: row.price * 0.98,
      open: row.price,
      previousClose: row.price,
      marketCap: 0,
      pe: 0,
      fiftyDayAvg: row.price,
      twoHundredDayAvg: row.price,
      shortName: symbol,
    };

    const steps: PipelineStep[] = [];

    // Analyst
    callbacks?.onStepStart?.('analyst');
    const analysis = analyzeStock(syntheticQuote);
    log(`Analyst: ${analysis.action} ${symbol} (confidence: ${(analysis.confidence * 100).toFixed(0)}%, source: dataset)`);

    steps.push({
      agent: 'analyst',
      status: 'complete',
      data: {
        id: `analyst-ds-${Date.now()}`,
        action: analysis.action,
        ticker: symbol,
        confidence: analysis.confidence,
        reasoning: analysis.reasoning,
        risk_estimate: analysis.risk_estimate,
        market_data: toMarketData(syntheticQuote),
        dataSource: 'UPLOADED_DATASET',
      },
    });

    // Intent validation
    callbacks?.onStepStart?.('risk');
    const quantity = Math.max(1, Math.floor(10000 / syntheticQuote.price));
    const tradeIntent = createTradeIntent('trader', symbol, analysis.action, quantity, syntheticQuote.price, analysis.confidence, analysis.reasoning);
    const intentValidation = validateIntent(tradeIntent);

    steps.push({
      agent: 'intent',
      status: intentValidation.valid ? 'complete' : 'error',
      data: { intentId: tradeIntent.id, valid: intentValidation.valid, violations: intentValidation.violations },
    });

    if (!intentValidation.valid) {
      log(`Intent REJECTED for ${symbol}`);
      allResults.push({ success: true, ticker: symbol, steps });
      continue;
    }
    log('Intent validation: PASSED');

    // Delegation
    let delegationGrant: DelegationGrant | null = null;
    if (analysis.action !== 'HOLD') {
      const delegationIntent = createDelegationIntent('analyst', 'trader', symbol, quantity, quantity * syntheticQuote.price, [analysis.action]);
      const delIntentVal = validateIntent(delegationIntent);
      if (delIntentVal.valid) {
        delegationGrant = createGrant('analyst', 'trader', symbol, quantity, quantity * syntheticQuote.price, [analysis.action]);
        log(`Delegation: Analyst → Trader | ${symbol} up to ${quantity} shares`);
        steps.push({
          agent: 'delegation',
          status: 'complete',
          data: { grantId: delegationGrant.id, from: 'analyst', to: 'trader', ticker: symbol, maxQuantity: quantity, maxNotional: quantity * syntheticQuote.price, allowedActions: [analysis.action] },
        });
      }
    }

    // Policy evaluation
    const execCtx: ExecutionContext = { currentTime: new Date(), portfolioValue: 150000, dailyTradeCount: 0, dailyNotional: 0, existingPositions: {} };
    const policyResult = evaluatePolicies(policies, tradeIntent, execCtx);

    steps.push({
      agent: 'risk',
      status: policyResult.allowed ? 'complete' : 'error',
      data: {
        id: `risk-ds-${Date.now()}`,
        approved: policyResult.allowed,
        violations: policyResult.blockedBy.map(e => e.reason),
        warnings: policyResult.warnings.map(e => e.reason),
        evaluations: policyResult.evaluations.map(e => ({ rule: e.ruleName, type: e.ruleType, passed: e.passed, reason: e.reason })),
        policiesChecked: policyResult.evaluations.length,
      },
    });

    if (!policyResult.allowed) {
      log(`Risk: BLOCKED for ${symbol} — ${policyResult.blockedBy.map(b => b.reason).join('; ')}`);
      steps.push({ agent: 'trader', status: 'blocked', data: { reason: 'Trade blocked by policy engine' } });
      allResults.push({ success: true, ticker: symbol, steps });
      continue;
    }
    log(`Risk: APPROVED for ${symbol}`);

    // Delegation validation
    if (delegationGrant) {
      const delVal = validateDelegation(tradeIntent);
      if (!delVal.valid) {
        log(`Delegation BLOCKED for ${symbol}`);
        steps.push({ agent: 'trader', status: 'blocked', data: { reason: `Delegation violation: ${delVal.violations.join('; ')}` } });
        allResults.push({ success: true, ticker: symbol, steps });
        continue;
      }
      consumeGrant(delegationGrant.id, quantity, quantity * syntheticQuote.price);
    }

    // Trader
    callbacks?.onStepStart?.('trader');
    if (analysis.action === 'HOLD') {
      log(`Trader: HOLD ${symbol} — no trade`);
      steps.push({ agent: 'trader', status: 'complete', data: { reason: 'HOLD — no trade executed', ticker: symbol, side: 'HOLD', quantity: 0, execution_price: syntheticQuote.price, transaction_id: `TXN-HOLD-${Date.now()}` } });
    } else if (isAlpacaConfigured()) {
      try {
        log(`Trader: Submitting to Alpaca — ${analysis.action} ${quantity}x ${symbol}...`);
        const order = await submitOrder({ symbol, qty: quantity, side: analysis.action.toLowerCase() as 'buy' | 'sell', type: 'market', time_in_force: 'day' });
        log(`Trader: Alpaca order SUBMITTED — ID: ${order.id}`);
        steps.push({ agent: 'trader', status: 'complete', data: { transaction_id: order.id, alpaca_order_id: order.id, status: order.status, execution_price: order.filled_avg_price ? parseFloat(order.filled_avg_price) : syntheticQuote.price, quantity, ticker: symbol, side: analysis.action, source: 'ALPACA_PAPER' } });
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Unknown';
        log(`Trader: Alpaca failed (${errMsg}) — simulating`);
        steps.push({ agent: 'trader', status: 'complete', data: { transaction_id: `TXN-SIM-${Date.now()}`, execution_price: syntheticQuote.price, quantity, ticker: symbol, side: analysis.action, source: 'SIMULATION' } });
      }
    } else {
      log(`Trader: EXECUTED (sim) — ${analysis.action} ${quantity}x ${symbol} @ $${syntheticQuote.price}`);
      steps.push({ agent: 'trader', status: 'complete', data: { transaction_id: `TXN-DS-${Date.now()}`, execution_price: syntheticQuote.price, quantity, ticker: symbol, side: analysis.action, source: 'DATASET_SIM' } });
    }

    allResults.push({ success: true, ticker: symbol, steps });
  }

  log(`\nDataset pipeline complete: ${allResults.length} ticker(s) processed.`);
  return allResults;
}
