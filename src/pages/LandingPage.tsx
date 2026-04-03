import { useEffect, useRef } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { BarChart3, ShieldCheck, Cpu, FileText, Lock, Eye } from 'lucide-react';
import { AuroraBackground } from '@/components/ui/aurora-background';
import { motion } from 'framer-motion';

function FadeInSection({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('opacity-100', 'translate-y-0');
          el.classList.remove('opacity-0', 'translate-y-6');
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`opacity-0 translate-y-6 transition-all duration-700 ease-out ${className}`}
    >
      {children}
    </div>
  );
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-sm border-b border-border">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-6 h-14">
          <span className="font-sans text-sm font-semibold tracking-[0.2em] uppercase">
            INTELLIVEST
          </span>
          <div className="flex items-center gap-4">
            <Link
              to="/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="text-sm font-medium bg-foreground text-background px-4 py-1.5 rounded hover:opacity-90 transition-opacity"
            >
              Register
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <AuroraBackground>
        <motion.div
           initial={{ opacity: 0.0, y: 40 }}
           whileInView={{ opacity: 1, y: 0 }}
           transition={{ delay: 0.3, duration: 0.8, ease: "easeInOut" }}
           className="relative flex flex-col items-center justify-center px-6 text-center z-10 pt-14"
        >
          <h1 className="font-sans text-6xl font-semibold tracking-tight text-foreground mb-4">
            INTELLIVEST
          </h1>
          <p className="text-lg text-foreground max-w-xl leading-relaxed mb-10">
            Policy-driven autonomous trading system.<br />
            Deterministic. Explainable. Auditable.
          </p>
          <div className="flex items-center gap-4">
            <Link
              to="/login"
              className="bg-black text-white dark:bg-white dark:text-black px-8 py-2.5 text-sm font-medium rounded hover:opacity-90 transition-opacity"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="border border-border text-foreground px-8 py-2.5 text-sm font-medium rounded hover:bg-muted transition-colors bg-background/50"
            >
              Register
            </Link>
          </div>
        </motion.div>
      </AuroraBackground>

      {/* How it Works */}
      <section className="max-w-4xl mx-auto px-6 py-32">
        <FadeInSection>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
            How it Works
          </h2>
          <p className="text-3xl font-semibold tracking-tight text-foreground mb-16">
            Three agents. One pipeline. Zero ambiguity.
          </p>
        </FadeInSection>

        <div className="grid grid-cols-3 gap-12">
          <FadeInSection>
            <div className="flex flex-col gap-3">
              <BarChart3 className="h-5 w-5 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-foreground">Analyst</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Reads market data. Generates recommendations with confidence scores and multi-factor reasoning. Read-only — never acts.
              </p>
            </div>
          </FadeInSection>
          <FadeInSection>
            <div className="flex flex-col gap-3">
              <ShieldCheck className="h-5 w-5 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-foreground">Risk</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Validates every recommendation against configurable policies. Deterministic enforcement. No exceptions.
              </p>
            </div>
          </FadeInSection>
          <FadeInSection>
            <div className="flex flex-col gap-3">
              <Cpu className="h-5 w-5 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-foreground">Trader</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Executes only risk-approved orders. Simulated environment. Every action logged with full traceability.
              </p>
            </div>
          </FadeInSection>
        </div>
      </section>

      {/* Why Trust */}
      <section className="border-t border-border">
        <div className="max-w-4xl mx-auto px-6 py-32">
          <FadeInSection>
            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
              Why Trust This System
            </h2>
            <p className="text-3xl font-semibold tracking-tight text-foreground mb-16">
              Safety by design. Not by accident.
            </p>
          </FadeInSection>

          <div className="grid grid-cols-3 gap-12">
            <FadeInSection>
              <div className="flex flex-col gap-3">
                <Lock className="h-5 w-5 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-foreground">Policy Enforcement</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Every trade passes through configurable guardrails — position limits, whitelist filtering, confidence thresholds.
                </p>
              </div>
            </FadeInSection>
            <FadeInSection>
              <div className="flex flex-col gap-3">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-foreground">Immutable Audit Trail</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Append-only logs capture every decision, validation, and execution. Full transparency, always.
                </p>
              </div>
            </FadeInSection>
            <FadeInSection>
              <div className="flex flex-col gap-3">
                <Eye className="h-5 w-5 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-foreground">Explainable Decisions</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Every recommendation includes human-readable reasoning, confidence breakdowns, and risk assessments.
                </p>
              </div>
            </FadeInSection>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 text-center">
        <span className="text-xs text-muted-foreground">
          INTELLIVEST · Policy-Driven Autonomous Trading
        </span>
      </footer>
    </div>
  );
}
