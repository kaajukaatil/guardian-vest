/**
 * Alpaca Paper Trading Client
 *
 * Connects to the Alpaca Paper Trading API for real order execution.
 * API keys are stored in localStorage for persistence across sessions.
 */

const STORAGE_KEY = 'intellivest_alpaca_keys';

export interface AlpacaKeys {
  apiKey: string;
  secretKey: string;
}

export interface AlpacaOrder {
  id: string;
  client_order_id: string;
  status: string;
  symbol: string;
  qty: string;
  side: string;
  type: string;
  time_in_force: string;
  filled_avg_price: string | null;
  created_at: string;
}

export interface AlpacaAccount {
  id: string;
  account_number: string;
  status: string;
  equity: string;
  buying_power: string;
  cash: string;
  portfolio_value: string;
}

export interface OrderRequest {
  symbol: string;
  qty: number;
  side: 'buy' | 'sell';
  type: 'market' | 'limit';
  time_in_force: 'day' | 'gtc' | 'ioc';
  limit_price?: number;
}

// ─── Key Management ──────────────────────────────────────────────

export function getAlpacaKeys(): AlpacaKeys | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const keys = JSON.parse(raw) as AlpacaKeys;
    if (!keys.apiKey || !keys.secretKey) return null;
    return keys;
  } catch {
    return null;
  }
}

export function setAlpacaKeys(keys: AlpacaKeys): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
}

export function clearAlpacaKeys(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function isAlpacaConfigured(): boolean {
  return getAlpacaKeys() !== null;
}

// ─── API Helpers ─────────────────────────────────────────────────

// Route through proxy to bypass CORS (Vite dev proxy or Vercel serverless)
const ALPACA_BASE = '/api/alpaca';

async function alpacaFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const keys = getAlpacaKeys();
  if (!keys) throw new Error('Alpaca API keys not configured');

  const res = await fetch(`${ALPACA_BASE}${path}`, {
    ...options,
    headers: {
      'APCA-API-KEY-ID': keys.apiKey,
      'APCA-API-SECRET-KEY': keys.secretKey,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Alpaca ${res.status}: ${body}`);
  }

  return res.json();
}

// ─── Public API ──────────────────────────────────────────────────

export async function getAccount(): Promise<AlpacaAccount> {
  return alpacaFetch<AlpacaAccount>('/v2/account');
}

export async function submitOrder(req: OrderRequest): Promise<AlpacaOrder> {
  return alpacaFetch<AlpacaOrder>('/v2/orders', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}

export async function getOrders(status: 'open' | 'closed' | 'all' = 'all', limit = 20): Promise<AlpacaOrder[]> {
  return alpacaFetch<AlpacaOrder[]>(`/v2/orders?status=${status}&limit=${limit}`);
}

export async function testConnection(): Promise<{ success: boolean; account?: AlpacaAccount; error?: string }> {
  try {
    const account = await getAccount();
    return { success: true, account };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}
