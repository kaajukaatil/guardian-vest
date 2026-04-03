import type { AuditLog, TradeRecommendation, RiskValidation, TradeExecution } from '@/types/intellivest';

/**
 * Convert raw pipeline/audit data to human-readable sentences.
 */

export function formatAuditLogHuman(log: AuditLog): string {
  const agent = log.agent_id.split('-')[0];

  switch (log.action) {
    case 'GENERATE_RECOMMENDATION': {
      const match = log.output_summary.match(/(BUY|SELL|HOLD)\s+recommendation.*confidence\s+([\d.]+)/i);
      if (match) {
        return `${capitalize(agent)} recommends ${match[1]} with ${Math.round(parseFloat(match[2]) * 100)}% confidence based on current market analysis.`;
      }
      return `${capitalize(agent)} generated a recommendation: ${log.output_summary}`;
    }
    case 'VALIDATE_RECOMMENDATION': {
      if (log.output_summary.includes('APPROVED')) {
        return `${capitalize(agent)} approved the trade. All policies passed — no violations detected.`;
      }
      const violationCount = log.output_summary.match(/(\d+)\s+policy/);
      return `${capitalize(agent)} rejected the trade due to ${violationCount ? violationCount[1] : 'multiple'} policy violation(s).`;
    }
    case 'EXECUTE_TRADE': {
      const priceMatch = log.output_summary.match(/@\s*([\d.]+)/);
      const txnMatch = log.output_summary.match(/(TXN-[\w-]+)/);
      if (priceMatch) {
        return `${capitalize(agent)} executed the trade at $${priceMatch[1]}. Transaction ID: ${txnMatch ? txnMatch[1] : 'N/A'}.`;
      }
      return `${capitalize(agent)} processed execution: ${log.output_summary}`;
    }
    case 'INJECTION_DETECTED':
      return `⚠ System detected a potential prompt injection in the input data. Malicious content was sanitized and stripped.`;
    default:
      return `${capitalize(agent)}: ${log.output_summary}`;
  }
}

export function formatRecommendationHuman(rec: TradeRecommendation): string {
  const confPct = Math.round(rec.confidence * 100);
  return `Analyst recommends ${rec.action} for ${rec.ticker} with ${confPct}% confidence. ${rec.reasoning}`;
}

export function formatValidationHuman(val: RiskValidation): string {
  if (val.approved) {
    return 'Risk agent approved. No policy violations detected. Order is cleared for execution.';
  }
  return `Risk agent rejected. Violations: ${val.violations.join('; ')}.`;
}

export function formatExecutionHuman(exec: TradeExecution): string {
  if (exec.status === 'EXECUTED') {
    return `Trader executed ${exec.side} ${exec.quantity}× ${exec.ticker} at $${exec.execution_price.toFixed(2)}. Transaction: ${exec.transaction_id}.`;
  }
  return `Trader: Execution ${exec.status.toLowerCase()}.`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}
