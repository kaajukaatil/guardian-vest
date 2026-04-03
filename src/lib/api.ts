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
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw error;
  return (data || []) as AuditLog[];
}
