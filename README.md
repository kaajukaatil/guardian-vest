# INTELLIVEST 🛡️

**A Production-Grade, Evaluation-Ready Autonomous Financial AI System.**

INTELLIVEST is a fully autonomous, real-time financial trading pipeline architecture designed with a strict emphasis on deterministic reasoning, structural safety, and transparent execution. Built to meet stringent enterprise and competition standards, it features a multi-agent system (Analyst → Risk → Trader) with live paper trading execution, explicit intent validation, declarative policy enforcement, and bounded delegation.

<br/>

## 🌟 Key Features

### 1. Multi-Agent Autonomous Pipeline
- **Analyst Agent (`Read-only intelligence`)**: Ingests real-time market data (price action, 50/200-day MAs, volume, P/E ratio, momentum) to synthesize a deterministic recommendation and confidence score.
- **Risk Agent (`Policy enforcer`)**: Intercepts all decisions before execution. Evaluates the proposed trade against the active declarative policy engine.
- **Trader Agent (`Execution engine`)**: Directly interfaces with the Alpaca Paper Trading API or runs an internal simulation to execute approved operations.

### 2. Declarative Policy Engine
INTELLIVEST abandons hardcoded conditional logic for a robust, JSON-driven `PolicyRule` engine. The engine natively enforces:
- **Time-based Restrictions**: Market hours (e.g., 9:30 AM – 4:00 PM ET) and Earnings Blackouts.
- **Spend & Exposure Limits**: Max per-order value, daily aggregate caps, and overall portfolio concentration ceilings.
- **Data Handling**: Real-time scanning for PII (SSN, credit cards, account numbers) and prompt-injection defense.
- **Execution Limits**: Tool restrictions, short-selling prohibitions, and minimum confidence thresholds.

### 3. Structured Intent Validation Layer
Every agent action is represented as an explicit `IntentSchema` (`TRADE`, `ANALYZE`, `DELEGATE`, `QUERY_DATA`, `MODIFY_POLICY`). The system utilizes a strict Authority Matrix to ensure that agents only invoke actions they are explicitly authorized to perform. 

### 4. Bounded Delegation 
Advanced agent interoperability mechanisms natively support the "Authority Transfer" pattern. Analysts can delegate execution authority to Traders with strict caps on `maxQuantity`, `maxNotional` values, allowed tickers, and time-bound expiration constraints. Any attempt to over-step the delegated authority is autonomously blocked and cryptographically logged.

### 5. Transparent Audit & Explainability 
Designed for real-world operational trust, INTELLIVEST converts opaque "black box" decisions into fully traceable, human-readable execution paths.

<br/>

## 🛠️ Architecture & Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS, shadcn/ui.
- **Data Layer**: Live market quotes via Yahoo Finance (v8 chart API).
- **Execution Environment**: OpenClaw architecture compatibility.
- **Paper Trading**: Alpaca Markets integration for real order placement.
- **Build & Substrate**: Vite + Vercel Serverless Functions.

<br/>

## 🚀 Getting Started

### Prerequisites

Ensure you have Node.js installed, along with an active Alpaca Paper Trading account if you wish to run live executions.

### Local Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/kaajukaatil/guardian-vest.git
   cd guardian-vest
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

### Application Configuration
1. Open up `http://localhost:8080/pipeline` in your browser.
2. In the **Alpaca Paper Trading panel**, enter your Alpaca API keys to enable real execution mode.
3. Use the **Policy Engine Dashboard** (`/policies`) to toggle your constraints (e.g., market hour checks, position limits, etc.).
4. Initiate the real-time pipeline!

<br/>

## 🛑 Security & Compliance Scope
INTELLIVEST emphasizes the core principles of financial autonomy safety:
- **No Manual Intervention**: Enforcement is entirely programmatic.
- **No Mocked Approvals**: The risk layer functionally halts illicit requests.
- **Execution Traceability**: Everything is logged in the `Audit Layer`.

<br/>

---

*Disclaimer: INTELLIVEST is configured for paper trading and simulation environments only. Do not attach to live, funded brokerage accounts without extensive auditing.*
