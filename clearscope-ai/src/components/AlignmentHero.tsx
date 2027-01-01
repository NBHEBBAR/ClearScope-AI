import { Check, Lock, ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';
import type { BriefMetrics } from '../core/engine';
import type { AppView, BucketKind } from '../core/types';

export type HeroFilterTarget = 'all' | BucketKind | 'conflicts';

interface AlignmentHeroProps {
  projectName: string;
  clientName?: string;
  engineLabel: string;
  metrics: BriefMetrics;
  activeFilter: HeroFilterTarget;
  onSelectFilter: (filter: HeroFilterTarget) => void;
  onLockBaseline: () => void;
  onNavigateView: (view: AppView) => void;
  onOpenExport: () => void;
  versionNumber: number;
  versionLabel: string;
}

export function AlignmentHero({
  projectName,
  clientName,
  engineLabel,
  metrics,
  activeFilter,
  onSelectFilter,
  onLockBaseline,
  onNavigateView,
  onOpenExport,
  versionNumber,
  versionLabel,
}: AlignmentHeroProps) {
  const total = Math.max(1, metrics.confirmed + metrics.unclear + metrics.missing + metrics.openConflicts);
  const openTotal = metrics.unclear + metrics.missing + metrics.openConflicts;
  const allAligned = metrics.totalItems > 0 && openTotal === 0;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;

  const rawSegments: Array<{
    key: HeroFilterTarget;
    label: string;
    value: number;
    color: string;
    textClass: string;
    swatchClass: string;
    activeClass: string;
  }> = [
    {
      key: 'confirmed',
      label: 'Confirmed',
      value: metrics.confirmed,
      color: '#059669',
      textClass: 'text-emerald-700 dark:text-emerald-400',
      swatchClass: 'bg-emerald-500',
      activeClass: 'border-emerald-500 bg-emerald-50 dark:border-teal-400 dark:bg-emerald-950/40',
    },
    {
      key: 'unclear',
      label: 'Unclear',
      value: metrics.unclear,
      color: '#f59e0b',
      textClass: 'text-amber-700 dark:text-amber-300',
      swatchClass: 'bg-amber-500',
      activeClass: 'border-amber-500 bg-amber-50/80 dark:border-amber-400 dark:bg-amber-950/40',
    },
    {
      key: 'missing',
      label: 'Missing',
      value: metrics.missing,
      color: '#f43f5e',
      textClass: 'text-rose-700 dark:text-rose-300',
      swatchClass: 'bg-rose-500',
      activeClass: 'border-rose-500 bg-rose-50/80 dark:border-rose-400 dark:bg-rose-950/40',
    },
    {
      key: 'conflicts',
      label: 'Conflicts',
      value: metrics.openConflicts,
      color: '#7c3aed',
      textClass: 'text-violet-700 dark:text-violet-400',
      swatchClass: 'bg-violet-500',
      activeClass: 'border-violet-500 bg-violet-50 dark:border-indigo-400 dark:bg-violet-950/40',
    },
  ];

  let cumulativeLength = 0;
  const arcs = rawSegments.map((seg) => {
    const segLen = metrics.totalItems + metrics.openConflicts > 0 ? (seg.value / total) * circumference : 0;
    const gap = segLen > 4 ? 3 : 0;
    const visibleLen = Math.max(0, segLen - gap);
    const dashOffset = -cumulativeLength;
    cumulativeLength += segLen;
    return {
      ...seg,
      visibleLen,
      dashOffset,
    };
  });

  const handleStepClick = (step: number) => {
    if (step === 5) onNavigateView('reply');
    else if (step === 6) onNavigateView('compare');
    else if (step === 3) onSelectFilter('confirmed');
    else if (step === 4) {
      if (metrics.openConflicts > 0) onSelectFilter('conflicts');
      else onSelectFilter('unclear');
    } else onSelectFilter('all');
  };

  const checklistPct =
    metrics.confirmed > 0 ? Math.round((metrics.checkedCount / metrics.confirmed) * 100) : 0;

  return (
    <section
      aria-label="Project alignment overview"
      className="studio-panel overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]"
    >
      <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12 lg:items-center lg:p-6">
        {/* Left: Calm Masthead & Goal-Gradient Progress */}
        <div className="space-y-4 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-slate-300">
              {clientName ? `${clientName} · ` : ''}v{versionNumber} · {versionLabel} · {engineLabel}
            </p>
            <h1 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-[32px] sm:leading-[1.12] dark:text-white">
              {allAligned ? 'Scope locked and ready to build.' : projectName}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {allAligned
                ? `All ${metrics.confirmed} requirements are backed by verbatim quotes with zero conflicts.`
                : openTotal > 0
                  ? `${openTotal} open decision${openTotal === 1 ? '' : 's'} between draft and sign-off.`
                  : 'Paste a client message to map deliverables, vague terms, and missing details.'}
            </p>
          </div>

          {/* Goal-Gradient Progress Tracks */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Quote coverage
                </span>
                <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {metrics.confirmedQuoteCoveragePct}%
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="progress-fill h-full rounded-full bg-emerald-500"
                  style={{ width: `${metrics.confirmedQuoteCoveragePct}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Sign-off progress
                </span>
                <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-slate-300">
                  {metrics.checkedCount}/{metrics.confirmed}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="progress-fill h-full rounded-full bg-blue-600"
                  style={{ width: `${checklistPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Focused Primary Action Row */}
          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            {allAligned ? (
              <button
                type="button"
                onClick={onOpenExport}
                className="sky-cta inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold text-white"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Share Final Brief
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigateView('reply')}
                className="sky-cta inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold text-white"
              >
                {openTotal > 0 ? `Ask ${openTotal} Open Question${openTotal === 1 ? '' : 's'}` : 'Open Reply Loop'}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onLockBaseline}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-blue-500 hover:bg-slate-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-slate-300"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Save Snapshot
            </button>
            <button
              type="button"
              onClick={onOpenExport}
              className="whitespace-nowrap px-2 py-2 text-xs font-medium text-blue-700 underline-offset-4 hover:underline dark:text-slate-300"
            >
              Export Brief
            </button>
          </div>
        </div>

        {/* Right: Interactive Sky/Teal/Amber/Coral/Indigo Alignment Ring */}
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-center lg:col-span-5 lg:justify-end">
          <div className="relative h-36 w-36 shrink-0">
            <svg
              viewBox="0 0 128 128"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label={`${metrics.clarityPct}% of brief items are confirmed with quotes`}
            >
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                strokeWidth="12"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              {arcs.map(
                (arc) =>
                  arc.visibleLen > 0 && (
                    <circle
                      key={arc.key}
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke={arc.color}
                      strokeWidth={activeFilter === arc.key ? '15' : '12'}
                      strokeLinecap="butt"
                      strokeDasharray={`${arc.visibleLen} ${circumference}`}
                      strokeDashoffset={arc.dashOffset}
                      className="ring-segment"
                      onClick={() =>
                        onSelectFilter(activeFilter === arc.key ? 'all' : arc.key)
                      }
                    />
                  )
              )}
            </svg>
            <button
              type="button"
              onClick={() => onSelectFilter('all')}
              className="absolute inset-0 flex flex-col items-center justify-center rounded-full text-center transition-transform hover:scale-[1.03] focus-visible:outline-2"
              aria-label="Show all brief items"
            >
              <span className="font-display text-3xl font-bold leading-none tabular-nums text-slate-900 dark:text-white">
                {metrics.clarityPct}%
              </span>
              <span className="mt-1 text-[11px] font-medium text-blue-700 dark:text-slate-300">
                aligned
              </span>
            </button>
          </div>

          <div className="grid w-full max-w-[288px] grid-cols-2 gap-2.5 sm:max-w-[232px] sm:grid-cols-1 sm:gap-2">
            {rawSegments.map((seg) => {
              const isSelected = activeFilter === seg.key;
              return (
                <button
                  key={seg.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectFilter(isSelected ? 'all' : seg.key)}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                    isSelected
                      ? seg.activeClass
                      : 'border-slate-200/80 bg-slate-50 hover:border-slate-300 hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/45 dark:hover:border-slate-600'
                  }`}
                >
                  <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${seg.swatchClass}`} aria-hidden="true" />
                    {seg.label}
                  </span>
                  <span className={`font-mono text-sm font-semibold tabular-nums ${seg.textClass}`}>
                    {seg.value}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive 6-Step Journey Track */}
      <div className="border-t border-slate-200/80 bg-slate-50/80 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {metrics.workflow.map((wf, idx) => (
            <div key={wf.step} className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => handleStepClick(wf.step)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  wf.done
                    ? 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40'
                    : wf.active
                      ? 'bg-blue-50 text-blue-700 hover:bg-blue-700/20 dark:bg-blue-500/20 dark:text-blue-300'
                      : 'text-slate-500 hover:bg-white/80 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200'
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full font-mono text-[10px] font-semibold ${
                    wf.done
                      ? 'bg-emerald-500 text-white'
                      : wf.active
                        ? 'bg-blue-600 text-white dark:bg-blue-500 dark:text-white'
                        : 'bg-slate-100 text-blue-700 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {wf.done ? <Check className="h-2.5 w-2.5" aria-hidden="true" /> : wf.step}
                </span>
                {wf.label}
              </button>
              {idx < metrics.workflow.length - 1 && (
                <span aria-hidden="true" className="text-slate-300 dark:text-blue-700">
                  ›
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
