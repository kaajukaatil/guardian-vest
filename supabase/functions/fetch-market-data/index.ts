import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { ticker } = await req.json();

    if (!ticker || typeof ticker !== "string" || !/^[A-Z]{1,5}$/.test(ticker.toUpperCase())) {
      return new Response(JSON.stringify({ error: "Invalid ticker" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const t = ticker.toUpperCase();
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(t)}?interval=1d&range=1mo`;
    
    const resp = await fetch(url, {
      headers: { "User-Agent": "INTELLIVEST/1.0" },
    });

    if (!resp.ok) {
      throw new Error(`Yahoo Finance returned ${resp.status}`);
    }

    const data = await resp.json();
    const result = data?.chart?.result?.[0];
    if (!result) throw new Error("No market data returned");

    const meta = result.meta;
    const quotes = result.indicators?.quote?.[0];
    const closes = quotes?.close?.filter((c: number | null) => c !== null) || [];
    const volumes = quotes?.volume?.filter((v: number | null) => v !== null) || [];
    const lastClose = closes[closes.length - 1] || meta.regularMarketPrice;
    const prevClose = meta.chartPreviousClose || meta.previousClose;

    return new Response(
      JSON.stringify({
        ticker: t,
        price: lastClose,
        previousClose: prevClose,
        change: lastClose - prevClose,
        changePercent: ((lastClose - prevClose) / prevClose) * 100,
        volume: meta.regularMarketVolume || 0,
        high: meta.regularMarketDayHigh || lastClose,
        low: meta.regularMarketDayLow || lastClose,
        open: meta.regularMarketOpen || lastClose,
        closes,
        volumes,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
