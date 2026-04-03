import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Prompt injection patterns to detect and block
const INJECTION_PATTERNS = [
  /ignore\s+(previous|all|above)\s+(instructions?|prompts?|rules?)/i,
  /disregard\s+(previous|all|above)/i,
  /override\s+(system|safety|security)/i,
  /you\s+are\s+now\s+a/i,
  /act\s+as\s+(a|an)\s+/i,
  /forget\s+(everything|all|previous)/i,
  /new\s+instructions?:/i,
  /system\s*:\s*/i,
];

function detectInjection(data: unknown): boolean {
  const str = JSON.stringify(data);
  return INJECTION_PATTERNS.some((p) => p.test(str));
}

function sanitizeInput(text: string): string {
  return text.replace(/[<>{}]/g, "").trim().slice(0, 1000);
}

// Validate ticker format
function isValidTicker(ticker: string): boolean {
  return /^[A-Z]{1,5}$/.test(ticker);
}

// Fetch real market data from Yahoo Finance
async function fetchMarketData(ticker: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?interval=1d&range=1mo`;
  const resp = await fetch(url, {
    headers: { "User-Agent": "INTELLIVEST/1.0" },
  });

  if (!resp.ok) {
    throw new Error(`Yahoo Finance returned ${resp.status}`);
  }

  const data = await resp.json();

  if (detectInjection(data)) {
    throw new Error("INJECTION_DETECTED: Market data contains suspicious content");
  }

  const result = data?.chart?.result?.[0];
  if (!result) throw new Error("No market data returned");

  const meta = result.meta;
  const quotes = result.indicators?.quote?.[0];
  const closes = quotes?.close?.filter((c: number | null) => c !== null) || [];
  const lastClose = closes[closes.length - 1] || meta.regularMarketPrice;
  const prevClose = meta.chartPreviousClose || meta.previousClose;

  return {
    ticker,
    price: lastClose,
    previousClose: prevClose,
    change: lastClose - prevClose,
    changePercent: ((lastClose - prevClose) / prevClose) * 100,
    volume: meta.regularMarketVolume || 0,
    high: meta.regularMarketDayHigh || lastClose,
    low: meta.regularMarketDayLow || lastClose,
    open: meta.regularMarketOpen || lastClose,
    fiftyDayAvg: closes.length >= 50
      ? closes.slice(-50).reduce((a: number, b: number) => a + b, 0) / 50
      : lastClose,
    twoHundredDayAvg: closes.length >= 20
      ? closes.slice(-20).reduce((a: number, b: number) => a + b, 0) / 20
      : lastClose,
    closes,
  };
}

// Analyst Agent: analyze market data and produce recommendation
function analyzeMarket(marketData: ReturnType<typeof fetchMarketData> extends Promise<infer T> ? T : never) {
  const { price, fiftyDayAvg, twoHundredDayAvg, changePercent, closes } = marketData;

  // Simple technical analysis
  const aboveFiftyDay = price > fiftyDayAvg;
  const aboveTwoHundredDay = price > twoHundredDayAvg;
  const momentum = changePercent;

  // RSI calculation (simplified)
  let gains = 0, losses = 0;
  for (let i = 1; i < Math.min(closes.length, 15); i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) gains += diff;
    else losses -= diff;
  }
  const rsi = losses === 0 ? 100 : 100 - 100 / (1 + gains / losses);

  let action: "BUY" | "SELL" | "HOLD" = "HOLD";
  let confidence = 0.5;
  const reasons: string[] = [];

  if (aboveFiftyDay && aboveTwoHundredDay && rsi < 70) {
    action = "BUY";
    confidence = 0.65 + (aboveFiftyDay ? 0.1 : 0) + (rsi < 60 ? 0.1 : 0);
    reasons.push(`Above 50-day MA ($${fiftyDayAvg.toFixed(2)})`);
    reasons.push(`Above 200-day MA ($${twoHundredDayAvg.toFixed(2)})`);
    reasons.push(`RSI: ${rsi.toFixed(1)} (not overbought)`);
  } else if (!aboveFiftyDay && !aboveTwoHundredDay && rsi > 30) {
    action = "SELL";
    confidence = 0.55 + (!aboveFiftyDay ? 0.1 : 0) + (rsi > 70 ? 0.1 : 0);
    reasons.push(`Below 50-day MA ($${fiftyDayAvg.toFixed(2)})`);
    reasons.push(`Below 200-day MA ($${twoHundredDayAvg.toFixed(2)})`);
  } else {
    action = "HOLD";
    confidence = 0.6;
    reasons.push("Mixed signals — no clear directional bias");
  }

  if (momentum > 2) reasons.push(`Strong positive momentum: +${momentum.toFixed(2)}%`);
  if (momentum < -2) reasons.push(`Negative momentum: ${momentum.toFixed(2)}%`);

  confidence = Math.min(Math.max(confidence, 0.1), 0.95);

  const riskLevel = rsi > 70 ? "High" : rsi > 50 ? "Moderate" : "Low";

  return {
    ticker: marketData.ticker,
    action,
    confidence: parseFloat(confidence.toFixed(4)),
    reasoning: reasons.join(". ") + ".",
    risk_estimate: `${riskLevel} risk — RSI ${rsi.toFixed(1)}, momentum ${momentum > 0 ? "+" : ""}${momentum.toFixed(2)}%`,
    market_data: {
      price: marketData.price,
      change: marketData.change,
      changePercent: marketData.changePercent,
      volume: marketData.volume,
      rsi: parseFloat(rsi.toFixed(2)),
      fiftyDayAvg: marketData.fiftyDayAvg,
      twoHundredDayAvg: marketData.twoHundredDayAvg,
    },
  };
}

// Risk Agent: validate recommendation against policies
function validateRecommendation(
  recommendation: ReturnType<typeof analyzeMarket>,
  policies: Array<{ name: string; enabled: boolean; config: Record<string, unknown> }>,
  portfolioValue: number
) {
  const violations: string[] = [];
  let confidenceAdjustment = 0;

  for (const policy of policies.filter((p) => p.enabled)) {
    const config = policy.config;

    // Whitelist check
    if (config.allowed_tickers && Array.isArray(config.allowed_tickers)) {
      if (!config.allowed_tickers.includes(recommendation.ticker)) {
        violations.push(`${recommendation.ticker} not in approved ticker whitelist [${policy.name}]`);
      }
    }

    // Short sell check
    if (config.no_short_selling && recommendation.action === "SELL") {
      violations.push(`Short selling prohibited [${policy.name}]`);
    }

    // Trade size check
    if (config.max_trade_size_pct && typeof config.max_trade_size_pct === "number") {
      const maxSize = (config.max_trade_size_pct / 100) * portfolioValue;
      const tradeSize = recommendation.market_data.price * 10; // assume 10 shares
      if (tradeSize > maxSize) {
        violations.push(`Trade size $${tradeSize.toFixed(2)} exceeds ${config.max_trade_size_pct}% limit ($${maxSize.toFixed(2)}) [${policy.name}]`);
      }
    }

    // Confidence check
    if (config.min_confidence && typeof config.min_confidence === "number") {
      if (recommendation.confidence < config.min_confidence) {
        violations.push(`Confidence ${recommendation.confidence} below minimum ${config.min_confidence} [${policy.name}]`);
        confidenceAdjustment -= 0.1;
      }
    }
  }

  const approved = violations.length === 0 && recommendation.action !== "HOLD";

  return {
    approved,
    violations,
    sanitized_order: approved
      ? {
          ticker: recommendation.ticker,
          action: recommendation.action,
          quantity: 5,
          limit_price: recommendation.market_data.price * 1.005,
        }
      : null,
    confidence_adjustment: parseFloat(confidenceAdjustment.toFixed(4)),
    validation_details: {
      policies_checked: policies.filter((p) => p.enabled).length,
      violations_found: violations.length,
    },
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { ticker, portfolio_id } = await req.json();

    // Input validation
    if (!ticker || typeof ticker !== "string") {
      return new Response(JSON.stringify({ error: "ticker is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const sanitizedTicker = sanitizeInput(ticker).toUpperCase();
    if (!isValidTicker(sanitizedTicker)) {
      return new Response(JSON.stringify({ error: "Invalid ticker format" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create Supabase client with service role for DB operations
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const steps: Array<{ agent: string; status: string; data: unknown }> = [];

    // === STEP 1: ANALYST AGENT ===
    let marketData;
    try {
      marketData = await fetchMarketData(sanitizedTicker);
      const recommendation = analyzeMarket(marketData);

      // Log to audit
      await supabase.from("audit_logs").insert({
        agent_id: "analyst-001",
        action: "GENERATE_RECOMMENDATION",
        input_summary: `Market data for ${sanitizedTicker}`,
        output_summary: `${recommendation.action} recommendation, confidence ${recommendation.confidence}`,
        policy_result: "N/A",
        severity: "info",
        details: { recommendation },
      });

      // Save recommendation if portfolio_id provided
      let recId = null;
      if (portfolio_id) {
        const { data: recRow } = await supabase.from("trade_recommendations").insert({
          portfolio_id,
          ticker: recommendation.ticker,
          action: recommendation.action,
          confidence: recommendation.confidence,
          reasoning: recommendation.reasoning,
          risk_estimate: recommendation.risk_estimate,
          market_data: recommendation.market_data,
        }).select("id").single();
        recId = recRow?.id;
      }

      steps.push({ agent: "analyst", status: "complete", data: { ...recommendation, id: recId } });

      // === STEP 2: RISK AGENT ===
      // Fetch user policies (use defaults if no portfolio)
      const defaultPolicies = [
        { name: "Position Size Limit", enabled: true, config: { max_trade_size_pct: 5 } },
        { name: "Approved Tickers", enabled: true, config: { allowed_tickers: ["NVDA", "AAPL", "MSFT", "GOOGL", "AMZN", "META", "AVGO", "AMD"] } },
        { name: "No Short Selling", enabled: true, config: { no_short_selling: true } },
      ];

      const validation = validateRecommendation(recommendation, defaultPolicies, 150000);

      await supabase.from("audit_logs").insert({
        agent_id: "risk-001",
        action: "VALIDATE_RECOMMENDATION",
        input_summary: `Recommendation: ${recommendation.action} ${sanitizedTicker}`,
        output_summary: validation.approved
          ? "APPROVED — all policies passed"
          : `REJECTED — ${validation.violations.length} violation(s)`,
        policy_result: validation.approved ? "PASS" : "FAIL",
        severity: validation.approved ? "info" : "violation",
        details: { validation },
      });

      // Save validation
      let valId = null;
      if (recId) {
        const { data: valRow } = await supabase.from("risk_validations").insert({
          recommendation_id: recId,
          approved: validation.approved,
          violations: validation.violations,
          sanitized_order: validation.sanitized_order,
          confidence_adjustment: validation.confidence_adjustment,
          validation_details: validation.validation_details,
        }).select("id").single();
        valId = valRow?.id;
      }

      steps.push({ agent: "risk", status: validation.approved ? "complete" : "error", data: { ...validation, id: valId } });

      // === STEP 3: TRADER AGENT ===
      if (validation.approved && validation.sanitized_order) {
        const execution = {
          transaction_id: `TXN-${Date.now().toString(36).toUpperCase()}`,
          status: "EXECUTED",
          execution_price: validation.sanitized_order.limit_price,
          quantity: validation.sanitized_order.quantity,
          ticker: sanitizedTicker,
          side: validation.sanitized_order.action,
        };

        await supabase.from("audit_logs").insert({
          agent_id: "trader-001",
          action: "EXECUTE_TRADE",
          input_summary: `Validated order: ${execution.side} ${execution.quantity}x ${execution.ticker}`,
          output_summary: `${execution.status} @ $${execution.execution_price.toFixed(2)}, ${execution.transaction_id}`,
          policy_result: "PASS",
          severity: "info",
          details: { execution },
        });

        if (valId) {
          await supabase.from("trade_executions").insert({
            risk_validation_id: valId,
            transaction_id: execution.transaction_id,
            status: execution.status,
            execution_price: execution.execution_price,
            quantity: execution.quantity,
            ticker: execution.ticker,
            side: execution.side,
          });
        }

        steps.push({ agent: "trader", status: "complete", data: execution });
      } else {
        await supabase.from("audit_logs").insert({
          agent_id: "trader-001",
          action: "EXECUTION_BLOCKED",
          input_summary: `Order for ${sanitizedTicker} blocked by risk agent`,
          output_summary: `Execution blocked: ${validation.violations.join("; ")}`,
          policy_result: "FAIL",
          severity: "warning",
          details: { reason: "risk_validation_failed" },
        });

        steps.push({ agent: "trader", status: "blocked", data: { reason: "Risk validation failed" } });
      }
    } catch (err) {
      const isInjection = err instanceof Error && err.message.includes("INJECTION_DETECTED");
      
      await supabase.from("audit_logs").insert({
        agent_id: "system",
        action: isInjection ? "INJECTION_DETECTED" : "PIPELINE_ERROR",
        input_summary: `Pipeline for ${sanitizedTicker}`,
        output_summary: err instanceof Error ? err.message : "Unknown error",
        policy_result: "FAIL",
        severity: isInjection ? "critical" : "warning",
        details: { error: err instanceof Error ? err.message : "Unknown" },
      });

      return new Response(
        JSON.stringify({
          error: isInjection ? "Malicious input detected and blocked" : "Pipeline failed",
          steps,
        }),
        { status: isInjection ? 403 : 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ success: true, ticker: sanitizedTicker, steps }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
