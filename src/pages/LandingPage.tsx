import { useRef } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import {
  BarChart3, ShieldCheck, Cpu, FileText, Lock, Eye,
  ArrowRight, ArrowDown, Activity, Zap, GitBranch, CheckCircle2,
  Github, TrendingUp, Shield, Brain
} from 'lucide-react';
import { motion, useInView } from 'framer-motion';

/* ─── Animated Section Wrapper ──────────────────────────── */
function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ─── Animated Counter ──────────────────────────────────── */
function Counter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  return (
    <motion.span
      ref={ref}
      initial={{ opacity: 0 }}
      animate={isInView ? { opacity: 1 } : { opacity: 0 }}
      className="font-sans"
    >
      {isInView ? (
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {value}{suffix}
        </motion.span>
      ) : '0'}
    </motion.span>
  );
}

/* ─── Pipeline Node ─────────────────────────────────────── */
function PipelineNode({ icon: Icon, title, subtitle, index, total }: {
  icon: React.ElementType; title: string; subtitle: string; index: number; total: number;
}) {
  return (
    <Reveal delay={index * 0.12} className="flex flex-col items-center relative">
      <div className="landing-pipeline-node group">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0d9488] to-[#06b6d4] flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:shadow-cyan-500/40 transition-shadow duration-300">
          <Icon className="w-6 h-6 text-white" />
        </div>
        <h4 className="text-sm font-semibold text-[#0A1628] mt-3">{title}</h4>
        <p className="text-xs text-[#64748b] mt-1 text-center max-w-[120px]">{subtitle}</p>
      </div>
      {index < total - 1 && (
        <div className="hidden md:block absolute top-7 -right-[calc(50%-8px)] w-[calc(100%-16px)]">
          <div className="h-[2px] w-full bg-gradient-to-r from-[#0d9488]/40 to-[#06b6d4]/40" />
        </div>
      )}
    </Reveal>
  );
}

/* ═══════════════════════════════════════════════════════════ */
/*  LANDING PAGE                                              */
/* ═══════════════════════════════════════════════════════════ */

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return (
    <div className="landing-page">
      {/* ─── NAVBAR ────────────────────────────────────── */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-4 pt-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3 bg-white/80 backdrop-blur-xl rounded-2xl border border-white/40 shadow-sm">
          <span className="text-base font-bold tracking-[0.15em] text-[#0A1628]">
            INTELLIVEST
          </span>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-medium text-[#475569] hover:text-[#0A1628] transition-colors px-4 py-2"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="text-sm font-medium bg-[#0A1628] text-white px-5 py-2.5 rounded-full hover:bg-[#1e293b] transition-all duration-200 hover:shadow-lg hover:shadow-[#0A1628]/20 hover:scale-[1.02] active:scale-[0.98]"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* ─── HERO ──────────────────────────────────────── */}
      <section className="px-4 pt-24 pb-8">
        <div className="landing-hero-container">
          {/* Decorative grid */}
          <div className="absolute inset-0 opacity-[0.04]" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)',
            backgroundSize: '60px 60px'
          }} />

          {/* Floating glow orbs */}
          <div className="absolute top-20 left-20 w-72 h-72 bg-cyan-500/10 rounded-full blur-[100px] animate-pulse" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />

          <div className="relative z-10 flex flex-col items-center justify-center min-h-[80vh] text-center px-6">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/10 text-xs text-[#5eead4] font-medium mb-8 backdrop-blur-sm">
                <Activity className="w-3.5 h-3.5" />
                Policy-Driven Autonomous Trading
              </div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="text-5xl md:text-7xl lg:text-[5.5rem] font-bold text-white leading-[1.05] tracking-tight max-w-4xl"
            >
              Autonomous Trading.{' '}
              <span className="bg-gradient-to-r from-[#5eead4] to-[#06b6d4] bg-clip-text text-transparent">
                Policy-Enforced.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 text-lg md:text-xl text-[#94a3b8] max-w-2xl leading-relaxed"
            >
              Every decision validated. Every action auditable.
              <br />Every trade compliant — before it executes.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-4 mt-10"
            >
              <Link
                to="/login"
                className="group flex items-center gap-2 bg-gradient-to-r from-[#0d9488] to-[#06b6d4] text-white px-7 py-3.5 rounded-full text-sm font-semibold hover:shadow-lg hover:shadow-cyan-500/30 transition-all duration-300 hover:scale-[1.03] active:scale-[0.98]"
              >
                Launch Dashboard
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                to="/login"
                className="flex items-center gap-2 border border-white/20 text-white px-7 py-3.5 rounded-full text-sm font-medium hover:bg-white/5 transition-all duration-300"
              >
                View Pipeline
              </Link>
            </motion.div>

            {/* Pipeline preview */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="mt-16 w-full max-w-3xl"
            >
              <div className="flex items-center justify-between px-4">
                {['Analyst', 'Intent', 'Delegation', 'Risk', 'Trader'].map((step, i) => (
                  <div key={step} className="flex items-center">
                    <div className="flex flex-col items-center">
                      <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center text-xs font-bold shadow-lg ${
                        i === 4
                          ? 'bg-gradient-to-br from-[#0d9488] to-[#06b6d4] text-white shadow-cyan-500/30'
                          : 'bg-white/10 text-[#5eead4] border border-white/10'
                      }`}>
                        {[<BarChart3 key="a" className="w-4 h-4" />, <FileText key="b" className="w-4 h-4" />, <GitBranch key="c" className="w-4 h-4" />, <ShieldCheck key="d" className="w-4 h-4" />, <Zap key="e" className="w-4 h-4" />][i]}
                      </div>
                      <span className="text-[10px] md:text-xs text-[#64748b] mt-2 font-medium">{step}</span>
                    </div>
                    {i < 4 && (
                      <div className="w-8 md:w-16 h-[2px] bg-gradient-to-r from-[#0d9488]/30 to-[#06b6d4]/30 mx-1 md:mx-2 mt-[-14px]" />
                    )}
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Scroll indicator */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2, duration: 0.5 }}
              className="absolute bottom-8 left-8 flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center">
                <ArrowDown className="w-4 h-4 text-white/60 animate-bounce" />
              </div>
            </motion.div>

            {/* Progress indicators */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2, duration: 0.5 }}
              className="absolute bottom-8 right-8 flex items-center gap-6"
            >
              {[
                { num: '01', label: 'Analyze' },
                { num: '02', label: 'Validate' },
                { num: '03', label: 'Execute' },
              ].map((item, i) => (
                <div key={item.num} className="flex flex-col items-end">
                  {i === 0 && <div className="w-24 h-[2px] bg-[#5eead4] mb-2 rounded-full" />}
                  {i !== 0 && <div className="w-24 h-[2px] bg-white/10 mb-2 rounded-full" />}
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold ${i === 0 ? 'text-white' : 'text-white/30'}`}>{item.num}</span>
                    <span className={`text-xs ${i === 0 ? 'text-[#94a3b8]' : 'text-white/20'}`}>{item.label}</span>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── POWERED BY ────────────────────────────────── */}
      <section className="py-16 px-6">
        <Reveal>
          <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-[#94a3b8] mb-8">
            Powered By
          </p>
          <div className="flex items-center justify-center gap-12 md:gap-20 flex-wrap max-w-4xl mx-auto opacity-40 hover:opacity-60 transition-opacity duration-500">
            {['Yahoo Finance', 'Alpaca Markets', 'React', 'TypeScript', 'Framer Motion'].map((name) => (
              <span key={name} className="text-sm font-semibold text-[#0A1628] tracking-wide whitespace-nowrap">{name}</span>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ─── PIPELINE SECTION ──────────────────────────── */}
      <section className="px-4 py-20">
        <div className="max-w-6xl mx-auto">
          <Reveal>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#0A1628]/10 text-xs font-semibold text-[#0A1628] mb-4">
              <GitBranch className="w-3.5 h-3.5" />
              The Pipeline
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="text-4xl md:text-5xl font-bold text-[#0A1628] tracking-tight mb-4 leading-tight">
              Five agents. One decision.
              <br />
              <span className="bg-gradient-to-r from-[#0d9488] to-[#06b6d4] bg-clip-text text-transparent">
                Zero ambiguity.
              </span>
            </h2>
          </Reveal>
          <Reveal delay={0.15}>
            <p className="text-lg text-[#64748b] max-w-2xl mb-16 leading-relaxed">
              Every trade flows through a deterministic 5-stage pipeline. The analyst recommends,
              the intent validates, authority is delegated, risk policies enforce, and only then
              does the trader execute.
            </p>
          </Reveal>

          {/* Pipeline feature cards */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            {[
              { icon: BarChart3, title: 'Analyst', desc: 'Reads real-time market data from Yahoo Finance. Generates BUY/SELL/HOLD with confidence scores.', color: 'from-emerald-500 to-teal-600' },
              { icon: FileText, title: 'Intent', desc: 'Validates the intent schema — authority checks, PII scanning, injection detection.', color: 'from-teal-500 to-cyan-600' },
              { icon: GitBranch, title: 'Delegation', desc: 'Analyst grants bounded authority to Trader with quantity, ticker, and notional constraints.', color: 'from-cyan-500 to-sky-600' },
              { icon: ShieldCheck, title: 'Risk', desc: '10+ declarative policy rules evaluated. Market hours, spend limits, position concentration.', color: 'from-sky-500 to-blue-600' },
              { icon: Zap, title: 'Trader', desc: 'Executes approved orders via Alpaca Paper Trading. Every action logged with full traceability.', color: 'from-blue-500 to-indigo-600' },
            ].map((stage, i) => (
              <Reveal key={stage.title} delay={i * 0.1}>
                <div className="landing-feature-card group">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${stage.color} flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300`}>
                    <stage.icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-base font-bold text-[#0A1628] mt-4">{stage.title}</h3>
                  <p className="text-sm text-[#64748b] mt-2 leading-relaxed">{stage.desc}</p>
                  <div className="mt-4 flex items-center gap-1 text-xs font-medium text-[#0d9488] opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    Stage {i + 1} of 5
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── TRUST & SAFETY SECTION ────────────────────── */}
      <section className="px-4 py-8">
        <div className="landing-trust-container">
          <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Left content */}
            <div>
              <Reveal>
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#0A1628]/20 text-xs font-semibold text-[#0A1628] mb-4">
                  <Shield className="w-3.5 h-3.5" />
                  Trust & Safety
                </div>
              </Reveal>
              <Reveal delay={0.1}>
                <h2 className="text-4xl md:text-5xl font-bold text-[#0A1628] tracking-tight mb-6 leading-tight">
                  And it's just
                  <br />as safe for your{' '}
                  <span className="text-[#0d9488]">portfolio</span>
                </h2>
              </Reveal>
              <Reveal delay={0.2}>
                <p className="text-base text-[#374151] leading-relaxed mb-8 max-w-md">
                  Every trade passes through configurable guardrails before execution.
                  Position limits, whitelist filtering, confidence thresholds — all
                  enforced deterministically. No exceptions.
                </p>
              </Reveal>
              <Reveal delay={0.3}>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 bg-[#0A1628] text-white px-6 py-3 rounded-full text-sm font-semibold hover:bg-[#1e293b] transition-all duration-200 hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Lock className="w-4 h-4" />
                  Explore Policies
                </Link>
              </Reveal>
            </div>

            {/* Right — policy mockup */}
            <Reveal delay={0.2}>
              <div className="landing-policy-mockup">
                <div className="flex items-center gap-2 mb-6">
                  <ShieldCheck className="w-5 h-5 text-[#0d9488]" />
                  <span className="text-sm font-bold text-[#0A1628]">Policy Engine</span>
                  <span className="ml-auto text-xs text-[#64748b]">10 rules active</span>
                </div>
                {[
                  { name: 'Per-Order Size Limit', status: 'PASS', desc: '56 shares, $9,933' },
                  { name: 'Ticker Whitelist (S&P 500)', status: 'PASS', desc: 'NVDA permitted' },
                  { name: 'Short Selling Prohibition', status: 'PASS', desc: 'BUY order — allowed' },
                  { name: 'Spend Limit (15%)', status: 'PASS', desc: '9.9% of portfolio' },
                  { name: 'Minimum Confidence', status: 'PASS', desc: '57% ≥ 50%' },
                ].map((rule, i) => (
                  <motion.div
                    key={rule.name}
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3 + i * 0.08, duration: 0.5 }}
                    className="flex items-center gap-3 py-3 border-b border-[#e2e8f0] last:border-0"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#0d9488] flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-semibold text-[#0A1628] block">{rule.name}</span>
                      <span className="text-[10px] text-[#94a3b8]">{rule.desc}</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#0d9488] bg-[#0d9488]/10 px-2 py-0.5 rounded-full">
                      {rule.status}
                    </span>
                  </motion.div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ─── MISSION + STATS ───────────────────────────── */}
      <section className="px-4 py-20">
        <div className="landing-mission-container">
          {/* Background glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-[150px]" />

          <div className="relative z-10 max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-20">
              <Reveal>
                <h2 className="text-3xl md:text-4xl font-bold text-white leading-tight">
                  Reimagine trading for an{' '}
                  <span className="bg-gradient-to-r from-[#5eead4] to-[#06b6d4] bg-clip-text text-transparent">
                    autonomous future.
                  </span>
                </h2>
              </Reveal>
              <Reveal delay={0.1}>
                <p className="text-base text-[#94a3b8] leading-relaxed">
                  INTELLIVEST demonstrates that AI systems can trade autonomously while remaining
                  fully transparent, policy-compliant, and human-auditable. Every agent operates
                  within bounded authority. Every decision has a paper trail.
                </p>
              </Reveal>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[
                { value: 10, suffix: '+', label: 'Policy Rules Enforced', icon: Shield },
                { value: 5, suffix: '', label: 'Pipeline Stages', icon: GitBranch },
                { value: 100, suffix: '%', label: 'Audit Coverage', icon: Eye },
                { value: 100, suffix: 'K', label: 'Paper Trading Capital', icon: TrendingUp },
              ].map((stat, i) => (
                <Reveal key={stat.label} delay={i * 0.1}>
                  <div className="landing-stat-card">
                    <stat.icon className="w-5 h-5 text-[#5eead4] mb-3" />
                    <div className="text-3xl md:text-4xl font-bold text-white mb-1">
                      <Counter value={stat.value} suffix={stat.suffix} />
                    </div>
                    <p className="text-xs text-[#64748b] leading-snug">{stat.label}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── WHY TRUST ─────────────────────────────────── */}
      <section className="px-4 py-20">
        <div className="max-w-6xl mx-auto">
          <Reveal>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#0A1628]/10 text-xs font-semibold text-[#0A1628] mb-4">
              <Brain className="w-3.5 h-3.5" />
              Why Trust This System
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="text-4xl md:text-5xl font-bold text-[#0A1628] tracking-tight mb-16 leading-tight">
              Safety by design.{' '}
              <span className="text-[#94a3b8]">Not by accident.</span>
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: Lock,
                title: 'Policy Enforcement',
                desc: 'Every trade passes through configurable guardrails — position limits, whitelist filtering, confidence thresholds, market hours restrictions.',
                color: 'from-emerald-500 to-teal-600'
              },
              {
                icon: FileText,
                title: 'Immutable Audit Trail',
                desc: 'Append-only logs capture every decision, validation, and execution. Full transparency — every pipeline run is permanently recorded.',
                color: 'from-cyan-500 to-sky-600'
              },
              {
                icon: Eye,
                title: 'Explainable Decisions',
                desc: 'Every recommendation includes human-readable reasoning, confidence breakdowns, risk assessments, and delegation authority chains.',
                color: 'from-sky-500 to-blue-600'
              },
            ].map((item, i) => (
              <Reveal key={item.title} delay={i * 0.12}>
                <div className="landing-trust-card group">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300`}>
                    <item.icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0A1628] mt-5">{item.title}</h3>
                  <p className="text-sm text-[#64748b] mt-3 leading-relaxed">{item.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA ───────────────────────────────────────── */}
      <section className="px-4 py-8">
        <div className="landing-cta-container">
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)',
            backgroundSize: '40px 40px'
          }} />
          <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-emerald-500/10 rounded-full blur-[100px]" />

          <div className="relative z-10 text-center py-24 md:py-32">
            <Reveal>
              <h2 className="text-4xl md:text-6xl font-bold text-white tracking-tight leading-tight max-w-3xl mx-auto">
                This is the new generation of{' '}
                <span className="bg-gradient-to-r from-[#5eead4] to-[#06b6d4] bg-clip-text text-transparent">
                  autonomous trading.
                </span>
              </h2>
            </Reveal>
            <Reveal delay={0.15}>
              <p className="mt-6 text-lg text-[#94a3b8] max-w-lg mx-auto">
                Start trading with confidence. Every decision validated, every action logged.
              </p>
            </Reveal>
            <Reveal delay={0.3}>
              <div className="flex items-center justify-center gap-4 mt-10">
                <Link
                  to="/register"
                  className="group flex items-center gap-2 bg-gradient-to-r from-[#0d9488] to-[#06b6d4] text-white px-8 py-4 rounded-full text-sm font-semibold hover:shadow-lg hover:shadow-cyan-500/30 transition-all duration-300 hover:scale-[1.03] active:scale-[0.98]"
                >
                  Start Here
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <a
                  href="https://github.com/kaajukaatil/guardian-vest"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 border border-white/20 text-white px-8 py-4 rounded-full text-sm font-medium hover:bg-white/5 transition-all duration-300"
                >
                  <Github className="w-4 h-4" />
                  View Source
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ────────────────────────────────────── */}
      <footer className="py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <span className="text-sm font-bold tracking-[0.15em] text-[#0A1628]">INTELLIVEST</span>
            <span className="text-xs text-[#94a3b8]">Policy-Driven Autonomous Trading</span>
          </div>
          <div className="flex items-center gap-6">
            <a
              href="https://github.com/kaajukaatil/guardian-vest"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[#64748b] hover:text-[#0A1628] transition-colors flex items-center gap-1.5"
            >
              <Github className="w-3.5 h-3.5" />
              GitHub
            </a>
            <span className="text-xs text-[#94a3b8]">© 2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
