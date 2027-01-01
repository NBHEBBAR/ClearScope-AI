import { useState } from 'react';
import {
  ArrowRight,
  Play,
  ScanSearch,
  AlertOctagon,
  GitBranch,
  MessageSquareText,
  Gauge,
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Zap,
} from 'lucide-react';
import { HolographicScanner } from './HolographicScanner';
import type { NavRoute } from '../core/studioData';

interface LandingViewProps {
  onStartAnalysis: () => void;
  onTryDemo: () => void;
  onNavigate: (route: NavRoute) => void;
}

const FEATURES = [
  {
    icon: ScanSearch,
    title: 'Four-Category Extraction',
    description:
      'Separates confirmed requirements, unclear wording, missing details, and direct contradictions with source quotes.',
    color: '#00D9F5',
    route: 'analyze' as NavRoute,
  },
  {
    icon: AlertOctagon,
    title: 'Conflict Detection',
    description:
      'Compares conflicting clauses side by side with visual connectors and resolution controls.',
    color: '#A855F7',
    route: 'conflicts' as NavRoute,
  },
  {
    icon: GitBranch,
    title: 'Version Comparison',
    description:
      'Tracks added, removed, and modified requirements across revisions with a clear timeline.',
    color: '#34D399',
    route: 'versions' as NavRoute,
  },
  {
    icon: MessageSquareText,
    title: 'Client Clarifications',
    description:
      'Drafts editable clarification questions and turns client replies into updated requirements.',
    color: '#FBBF24',
    route: 'clarifications' as NavRoute,
  },
  {
    icon: Gauge,
    title: 'Project Readiness',
    description:
      'Scores feature, deadline, deliverable, responsibility, and acceptance completeness visually.',
    color: '#00D9F5',
    route: 'brief' as NavRoute,
  },
  {
    icon: FileCheck2,
    title: 'Structured Project Brief',
    description:
      'Compiles clean sign-off briefs ready to edit, copy, save, and export across teams.',
    color: '#A855F7',
    route: 'brief' as NavRoute,
  },
];

const STEPS = [
  { number: '01', title: 'Input Request', detail: 'Paste a message or load a realistic client sample.' },
  { number: '02', title: 'Run Scan', detail: 'Watch laser analysis highlight clauses and gaps.' },
  { number: '03', title: 'Resolve Open Items', detail: 'Clear contradictions and edit clarification questions.' },
  { number: '04', title: 'Finalize Brief', detail: 'Verify readiness score and export the structured brief.' },
];

type DemoTab = 'confirmed' | 'unclear' | 'missing' | 'conflicting';

const DEMO_CONTENT: Record<
  DemoTab,
  {
    label: string;
    color: string;
    icon: typeof CheckCircle2;
    quote: string;
    explanation: string;
    badge: string;
  }
> = {
  confirmed: {
    label: 'Confirmed',
    color: '#34D399',
    icon: CheckCircle2,
    quote: '“download PDF invoices, update payment cards, and pause subscriptions”',
    explanation: 'Explicitly requested capabilities directly backed by verbatim client text.',
    badge: 'READY',
  },
  unclear: {
    label: 'Unclear',
    color: '#FBBF24',
    icon: AlertTriangle,
    quote: '“feel crisp and futuristic, launching before the end of next quarter”',
    explanation: 'Contains subjective visual direction and a non-specific target deadline.',
    badge: 'NEEDS DETAIL',
  },
  missing: {
    label: 'Missing',
    color: '#FB7185',
    icon: HelpCircle,
    quote: '“Acceptance criteria and QA sign-off steps are still being drafted internally.”',
    explanation: 'Key sign-off requirements and asset delivery owners are absent from the draft.',
    badge: 'MISSING',
  },
  conflicting: {
    label: 'Conflicting',
    color: '#C084FC',
    icon: Zap,
    quote: '“strictly free of online payment gateway integrations” vs. “instant Stripe card checkout”',
    explanation: 'Two clauses contradict directly on whether phase one processes online payments.',
    badge: 'CONFLICT',
  },
};

export function LandingView({
  onStartAnalysis,
  onTryDemo,
  onNavigate,
}: LandingViewProps) {
  const [demoTab, setDemoTab] = useState<DemoTab>('conflicting');
  const activeDemo = DEMO_CONTENT[demoTab];
  const DemoIcon = activeDemo.icon;

  return (
    <div className="cs-view-enter space-y-16 pb-8">
      {/* Hero Section — No tagline, no team name */}
      <section className="grid grid-cols-1 items-center gap-12 pt-4 lg:grid-cols-12 lg:pt-8">
        <div className="space-y-7 lg:col-span-6">
          <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-[var(--text-primary)] sm:text-6xl">
            ClearScope <span className="cs-gradient-text">AI</span>
          </h1>

          <p className="max-w-lg text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            Analyze client messages into color-coded requirements, surface contradictions side by side, compare document revisions, and generate structured project briefs.
          </p>

          <div className="flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={onStartAnalysis}
              className="cs-btn-primary inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-6 py-3 text-sm font-semibold"
            >
              Start Analysis
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onTryDemo}
              className="cs-btn-ghost inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-6 py-3 text-sm font-semibold"
            >
              <Play className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
              Try Demo
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <HolographicScanner mode="hero" progress={84} />
        </div>
      </section>

      {/* Interactive Visual Demonstration */}
      <section className="cs-glass overflow-hidden rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)] sm:text-2xl">
            Interactive Demonstration
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(DEMO_CONTENT) as DemoTab[]).map((key) => {
              const entry = DEMO_CONTENT[key];
              const active = demoTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDemoTab(key)}
                  className="whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-all"
                  style={{
                    borderColor: active ? entry.color : 'var(--border-subtle)',
                    backgroundColor: active ? `${entry.color}22` : 'transparent',
                    color: active ? entry.color : 'var(--text-secondary)',
                    boxShadow: active ? `0 0 18px -6px ${entry.color}` : 'none',
                  }}
                >
                  {entry.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-5 lg:col-span-7">
            <p className="font-mono text-[11px] text-[var(--text-muted)]">SOURCE EXCERPT</p>
            <p className="mt-3 font-mono text-sm leading-relaxed text-[var(--text-primary)]">
              {activeDemo.quote}
            </p>
          </div>

          <div
            className="rounded-xl border p-5 transition-all lg:col-span-5"
            style={{
              borderColor: `${activeDemo.color}66`,
              backgroundColor: `${activeDemo.color}12`,
              boxShadow: `0 0 28px -12px ${activeDemo.color}`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-2 font-display text-sm font-semibold"
                style={{ color: activeDemo.color }}
              >
                <DemoIcon className="h-4 w-4" aria-hidden="true" />
                {activeDemo.label}
              </span>
              <span
                className="font-mono text-[10px] font-semibold"
                style={{ color: activeDemo.color }}
              >
                {activeDemo.badge}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {activeDemo.explanation}
            </p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Features
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <button
                key={feat.title}
                type="button"
                onClick={() => onNavigate(feat.route)}
                className="cs-glass cs-glow-card flex flex-col items-start rounded-2xl p-6 text-left"
              >
                <div
                  className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border"
                  style={{
                    borderColor: `${feat.color}44`,
                    backgroundColor: `${feat.color}18`,
                  }}
                >
                  <Icon className="h-5 w-5" style={{ color: feat.color }} aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {feat.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="cs-glass rounded-2xl p-6 sm:p-8">
        <h2 className="font-display mb-6 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          How It Works
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-5"
            >
              <span className="font-mono text-xs font-semibold text-[var(--accent-cyan)]">
                {step.number}
              </span>
              <h3 className="font-display mt-2 text-base font-semibold text-[var(--text-primary)]">
                {step.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {step.detail}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
