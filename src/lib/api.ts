import { supabase } from '@/integrations/supabase/client';
import type { AuditLog } from '@/types/intellivest';

export async function runPipeline(ticker: string, portfolioId?: string) {
  const { data, error } = await supabase.functions.invoke('run-pipeline', {
    body: { ticker: ticker.toUpperCase(), portfolio_id: portfolioId },
  });

  if (error) throw new Error(error.message || 'Pipeline failed');
  return data as {
    success: boolean;
    ticker: string;
    steps: Array<{ agent: string; status: string; data: Record<string, unknown> }>;
    error?: string;
  };
}

export async function fetchMarketData(ticker: string) {
  const { data, error } = await supabase.functions.invoke('fetch-market-data', {
    body: { ticker: ticker.toUpperCase() },
  });

  if (error) throw new Error(error.message || 'Failed to fetch market data');
  return data;
}

export async function fetchAuditLogs(): Promise<AuditLog[]> {
  let dbLogs: AuditLog[] = [];
  try {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (!error && data) dbLogs = data as AuditLog[];
  } catch {
    // Ignore fetch errors to fallback to local logs
  }

  // Fallback: merge with local storage logs (created when Supabase RLS blocks inserts)
  const localLogsJson = localStorage.getItem('local_audit_logs');
  if (localLogsJson) {
    try {
      const localLogs: AuditLog[] = JSON.parse(localLogsJson);
      if (Array.isArray(localLogs)) {
        // Merge and sort
        const combined = [...localLogs, ...dbLogs];
        // Remove duplicates by ID if any
        const unique = Array.from(new Map(combined.map(item => [item.id, item])).values());
        return unique.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      }
    } catch {
      // Ignore parse errors
    }
  }

  return dbLogs;
}

/** Insert a single audit log into Supabase */
export async function insertAuditLog(log: Omit<AuditLog, 'id'>): Promise<void> {
  const id = `a-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const fullLog = { ...log, id };
  
  const { error } = await supabase.from('audit_logs').insert({
    ...fullLog,
    details: (log.details || {}) as unknown as import('@/integrations/supabase/types').Json,
  });
  
  if (error) {
    console.warn('[AuditLog] Supabase insert failed (RLS issue), saving to local storage:', error.message);
    saveLocalAuditLogs([fullLog as AuditLog]);
  }
}

/** Insert multiple audit logs in one batch */
export async function insertAuditLogs(logs: Omit<AuditLog, 'id'>[]): Promise<void> {
  if (logs.length === 0) return;
  const fullLogs = logs.map(log => ({
    ...log,
    id: `a-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  }));

  const rows = fullLogs.map((log) => ({
    ...log,
    details: (log.details || {}) as unknown as import('@/integrations/supabase/types').Json,
  }));
  const { error } = await supabase.from('audit_logs').insert(rows);
  
  if (error) {
    console.warn('[AuditLog] Supabase batch insert failed (RLS issue), saving to local storage:', error.message);
    saveLocalAuditLogs(fullLogs as AuditLog[]);
  }
}

/** Helper to save logs to local storage when Supabase fails */
function saveLocalAuditLogs(newLogs: AuditLog[]) {
  try {
    const existingStr = localStorage.getItem('local_audit_logs');
    let existingLogs: AuditLog[] = [];
    if (existingStr) {
      existingLogs = JSON.parse(existingStr);
    }
    const combined = [...newLogs, ...existingLogs];
    // Keep only the last 200 items in local storage
    localStorage.setItem('local_audit_logs', JSON.stringify(combined.slice(0, 200)));
  } catch (err) {
    console.error('Failed to save audit logs locally:', err);
  }
}
