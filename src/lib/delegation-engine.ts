/**
 * Bounded Delegation Engine
 *
 * Implements the delegation pattern where one agent (e.g., Analyst)
 * can delegate limited authority to another agent (e.g., Trader)
 * with explicit, enforceable constraints.
 */

import type { Intent, AgentRole } from './intent-engine';

// ─── Delegation Grant ────────────────────────────────────────────

export interface DelegationGrant {
  id: string;
  from: AgentRole;
  to: AgentRole;
  ticker: string;
  maxQuantity: number;
  maxNotional: number;
  allowedActions: ('BUY' | 'SELL' | 'HOLD')[];
  createdAt: string;
  expiresAt: string;
  used: boolean;
  usedQuantity: number;
  usedNotional: number;
}

export interface DelegationValidation {
  valid: boolean;
  grant: DelegationGrant | null;
  violations: string[];
  remainingQuantity: number;
  remainingNotional: number;
}

// ─── Delegation Store ────────────────────────────────────────────

let grants: DelegationGrant[] = [];
let grantCounter = 0;

export function createGrant(
  from: AgentRole,
  to: AgentRole,
  ticker: string,
  maxQuantity: number,
  maxNotional: number,
  actions: ('BUY' | 'SELL' | 'HOLD')[] = ['BUY'],
  durationMs: number = 3600000 // 1 hour default
): DelegationGrant {
  const grant: DelegationGrant = {
    id: `grant-${++grantCounter}-${Date.now()}`,
    from,
    to,
    ticker: ticker.toUpperCase(),
    maxQuantity,
    maxNotional,
    allowedActions: actions,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + durationMs).toISOString(),
    used: false,
    usedQuantity: 0,
    usedNotional: 0,
  };
  grants.push(grant);
  return grant;
}

export function getActiveGrants(agent: AgentRole, ticker?: string): DelegationGrant[] {
  const now = new Date();
  return grants.filter(g =>
    g.to === agent &&
    new Date(g.expiresAt) > now &&
    (g.usedQuantity < g.maxQuantity) &&
    (g.usedNotional < g.maxNotional) &&
    (!ticker || g.ticker === ticker.toUpperCase())
  );
}

export function getAllGrants(): DelegationGrant[] {
  return [...grants];
}

export function clearGrants(): void {
  grants = [];
  grantCounter = 0;
}

// ─── Delegation Validator ────────────────────────────────────────

export function validateDelegation(intent: Intent): DelegationValidation {
  const violations: string[] = [];

  if (intent.type !== 'TRADE') {
    return { valid: true, grant: null, violations: [], remainingQuantity: 0, remainingNotional: 0 };
  }

  // Find a matching active grant for this agent + ticker
  const ticker = intent.ticker?.toUpperCase() ?? '';
  const activeGrants = getActiveGrants(intent.agent, ticker);

  if (activeGrants.length === 0) {
    // No delegation required if the agent has native trade authority
    // (this is checked in intent-engine; here we only validate if a grant exists)
    return { valid: true, grant: null, violations: [], remainingQuantity: 0, remainingNotional: 0 };
  }

  // Use the first matching grant
  const grant = activeGrants[0];

  // Check action is allowed
  if (intent.action && !grant.allowedActions.includes(intent.action)) {
    violations.push(`DELEGATION_ACTION_VIOLATION: Action "${intent.action}" is not permitted by delegation grant (allowed: ${grant.allowedActions.join(', ')})`);
  }

  // Check quantity within remaining budget
  const qty = intent.quantity ?? 0;
  const remaining = grant.maxQuantity - grant.usedQuantity;
  if (qty > remaining) {
    violations.push(`DELEGATION_QUANTITY_EXCEEDED: Requested ${qty} shares but delegation only permits ${remaining} more (${grant.usedQuantity}/${grant.maxQuantity} used)`);
  }

  // Check notional within remaining budget
  const nv = intent.notionalValue ?? 0;
  const remainingNotional = grant.maxNotional - grant.usedNotional;
  if (nv > remainingNotional) {
    violations.push(`DELEGATION_NOTIONAL_EXCEEDED: Requested $${nv.toLocaleString()} but delegation only permits $${remainingNotional.toLocaleString()} more`);
  }

  // Check expiry
  if (new Date(grant.expiresAt) <= new Date()) {
    violations.push(`DELEGATION_EXPIRED: Grant expired at ${grant.expiresAt}`);
  }

  return {
    valid: violations.length === 0,
    grant,
    violations,
    remainingQuantity: remaining - qty,
    remainingNotional: remainingNotional - nv,
  };
}

// ─── Consume Grant ───────────────────────────────────────────────

export function consumeGrant(grantId: string, quantity: number, notional: number): void {
  const grant = grants.find(g => g.id === grantId);
  if (grant) {
    grant.usedQuantity += quantity;
    grant.usedNotional += notional;
    if (grant.usedQuantity >= grant.maxQuantity || grant.usedNotional >= grant.maxNotional) {
      grant.used = true;
    }
  }
}
