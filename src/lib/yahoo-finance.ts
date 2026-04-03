import type { MarketData } from '@/types/intellivest';

export interface YahooQuote {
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
  shortName: string;
}

/**
 * Fetch real-time market data from Yahoo Finance.
 * - Dev: uses Vite proxy at /api/yahoo/v8/finance/chart/{ticker}
 * - Production: uses Vercel serverless function at /api/yahoo?path=...
 */
export async function fetchYahooQuote(ticker: string): Promise<YahooQuote> {
  const symbol = ticker.toUpperCase();
  const chartPath = `v8/finance/chart/${symbol}?interval=1d&range=5d&includePrePost=false`;

  // In production (Vercel), use the serverless proxy; in dev, use the Vite proxy
  const isDev = import.meta.env.DEV;
  const url = isDev
    ? `/api/yahoo/${chartPath}`
    : `/api/yahoo?path=${encodeURIComponent(chartPath)}`;

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`Yahoo Finance returned ${res.status} for ${symbol}`);
  }

  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error(`No data returned for ${symbol}`);

  const meta = result.meta;
  const quotes = result.indicators?.quote?.[0] || {};
  const closes = quotes.close || [];
  const volumes = quotes.volume || [];

  const price = meta.regularMarketPrice ?? closes[closes.length - 1] ?? 0;
  const previousClose = meta.previousClose ?? meta.chartPreviousClose ?? price;
  const change = price - previousClose;
  const changePercent = previousClose ? (change / previousClose) * 100 : 0;

  const latestVolume = volumes[volumes.length - 1] ?? 0;
  const latestHigh = (quotes.high || [])[closes.length - 1] ?? price;
  const latestLow = (quotes.low || [])[closes.length - 1] ?? price;
  const latestOpen = (quotes.open || [])[closes.length - 1] ?? price;

  return {
    ticker: symbol,
    price: round(price),
    change: round(change),
    changePercent: round(changePercent),
    volume: latestVolume,
    high: round(latestHigh),
    low: round(latestLow),
    open: round(latestOpen),
    previousClose: round(previousClose),
    marketCap: meta.marketCap ?? 0,
    pe: meta.trailingPE ?? 0,
    fiftyDayAvg: meta.fiftyDayAverage ?? price,
    twoHundredDayAvg: meta.twoHundredDayAverage ?? price,
    shortName: meta.shortName ?? symbol,
  };
}

/** Convert YahooQuote to the app's MarketData type */
export function toMarketData(q: YahooQuote): MarketData {
  return {
    ticker: q.ticker,
    price: q.price,
    change: q.change,
    changePercent: q.changePercent,
    volume: q.volume,
    high: q.high,
    low: q.low,
    open: q.open,
    previousClose: q.previousClose,
    marketCap: q.marketCap,
    pe: q.pe,
    fiftyDayAvg: q.fiftyDayAvg,
    twoHundredDayAvg: q.twoHundredDayAvg,
  };
}

/** Fetch quotes for multiple tickers in parallel */
export async function fetchMultipleQuotes(tickers: string[]): Promise<YahooQuote[]> {
  const results = await Promise.allSettled(tickers.map(fetchYahooQuote));
  return results
    .filter((r): r is PromiseFulfilledResult<YahooQuote> => r.status === 'fulfilled')
    .map((r) => r.value);
}

function round(n: number, d = 2): number {
  return Math.round(n * 10 ** d) / 10 ** d;
}
