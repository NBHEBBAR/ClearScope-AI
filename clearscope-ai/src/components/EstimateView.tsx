import { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  ArrowRight,
  Clock,
  ShieldAlert,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';
import {
  computeScopeEstimate,
  CURRENCY_SYMBOL,
  formatEstimateMarkdown,
  type CurrencyCode,
} from '../core/estimator';
import type { BriefVersion } from '../core/types';

interface EstimateViewProps {
  projectName: string;
  version: BriefVersion;
  onGoToReplyLoop: () => void;
}

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'INR'];

const PHASE_COLORS = [
  'bg-slate-500',
  'bg-violet-500',
  'bg-emerald-500',
  'bg-amber-500',
];

export function EstimateView({
  projectName,
  version,
  onGoToReplyLoop,
}: EstimateViewProps) {
  const [hourlyRate, setHourlyRate] = useState<number>(60);
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [copied, setCopied] = useState(false);

  const estimate = useMemo(
    () => computeScopeEstimate(version, { hourlyRate, currency }),
    [version, hourlyRate, currency]
  );

  const sym = CURRENCY_SYMBOL[currency];
  const fmt = (n: number) => `${sym}${n.toLocaleString('en-US')}`;

  const handleCopyProposal = async () => {
    const md = formatEstimateMarkdown(projectName, version, estimate, {
      hourlyRate,
      currency,
    });
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const budgetFitLabel =
    estimate.budgetFit === 'within'
      ? 'Within budget'
      : estimate.budgetFit === 'tight'
        ? 'Tight fit'
        : estimate.budgetFit === 'over'
          ? 'Over budget'
          : 'No budget stated';

  const budgetFitClass =
    estimate.budgetFit === 'within'
      ? 'text-emerald-700 dark:text-emerald-400'
      : estimate.budgetFit === 'tight'
        ? 'text-amber-700 dark:text-amber-300'
        : estimate.budgetFit === 'over'
          ? 'text-rose-700 dark:text-rose-300'
          : 'text-slate-600 dark:text-slate-400';

  return (
    <div className="view-enter space-y-6">
      {/* Title + Rate/Currency controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-slate-300">
            {projectName} · v{version.versionNumber} · {version.label}
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Scope Estimate
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111827]">
            {CURRENCIES.map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={currency === code}
                onClick={() => setCurrency(code)}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  currency === code
                    ? 'bg-blue-600 text-white dark:bg-blue-500 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-200">
            <span className="text-slate-500 dark:text-slate-400">Rate</span>
            <span className="font-mono text-blue-700 dark:text-slate-300">{sym}</span>
            <input
              type="number"
              min={0}
              max={10000}
              step={5}
              aria-label="Hourly rate"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(Math.max(0, Number(e.target.value) || 0))}
              className="w-20 bg-transparent font-mono font-semibold tabular-nums text-slate-900 focus:outline-none dark:text-white"
            />
            <span className="text-slate-400">/hr</span>
          </label>

          <button
            type="button"
            onClick={handleCopyProposal}
            className="sky-cta inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold text-white"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Estimate
              </>
            )}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="studio-panel grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-100 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-800">
        <div className="bg-white p-5 dark:bg-[#111827]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Quote range</p>
          <p className="font-display mt-1.5 text-2xl font-bold tabular-nums text-blue-700 dark:text-slate-300">
            {fmt(estimate.totalCostMin)}–{fmt(estimate.totalCostMax)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Base {estimate.baseHoursMin}–{estimate.baseHoursMax} hrs + buffer
          </p>
        </div>

        <div className="bg-white p-5 dark:bg-[#111827]">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            Total effort
          </p>
          <p className="font-display mt-1.5 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {estimate.totalHoursMin}–{estimate.totalHoursMax} hrs
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {estimate.estimatedDaysMin}–{estimate.estimatedDaysMax} focused build days
          </p>
        </div>

        <div className="bg-white p-5 dark:bg-[#111827]">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            Risk buffer
          </p>
          <p className="font-display mt-1.5 text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
            +{estimate.riskBufferPct}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {estimate.openDecisionCount} open · {estimate.openConflictCount} conflict{estimate.openConflictCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-white p-5 dark:bg-[#111827]">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <TrendingUp className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            Budget fit
          </p>
          <p className={`font-display mt-1.5 text-2xl font-bold ${budgetFitClass}`}>
            {budgetFitLabel}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {estimate.statedBudgetAmount !== null
              ? `Client stated ${estimate.statedBudgetQuote}`
              : 'Open question in brief'}
          </p>
        </div>
      </div>

      {/* Actionable risk reduction nudge (Zeigarnik effect) */}
      {(estimate.openDecisionCount > 0 || estimate.openConflictCount > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/75 px-5 py-3.5 dark:border-amber-900/60 dark:bg-amber-950/25">
          <p className="text-sm font-medium text-amber-950 dark:text-amber-200">
            Resolving {estimate.openDecisionCount + estimate.openConflictCount} open item
            {estimate.openDecisionCount + estimate.openConflictCount === 1 ? '' : 's'} lowers your
            +{estimate.riskBufferPct}% buffer ({estimate.bufferHoursMin}–{estimate.bufferHoursMax} hrs).
          </p>
          <button
            type="button"
            onClick={onGoToReplyLoop}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-500 dark:bg-amber-400 dark:text-slate-950"
          >
            Shrink Buffer in Reply Loop
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 4-Phase Delivery Plan */}
      <section className="studio-panel rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Delivery Phases
          </h2>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            100% allocation
          </span>
        </div>

        <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          {estimate.phases.map((p, idx) => (
            <div
              key={p.phaseNumber}
              style={{ width: `${p.sharePct}%` }}
              className={`${PHASE_COLORS[idx % PHASE_COLORS.length]} progress-fill h-full`}
              title={`${p.name}: ${p.sharePct}%`}
            />
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {estimate.phases.map((p, idx) => (
            <div
              key={p.phaseNumber}
              className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0D1320]"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                  <span className={`h-2.5 w-2.5 rounded-sm ${PHASE_COLORS[idx % PHASE_COLORS.length]}`} />
                  0{p.phaseNumber}. {p.name}
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {p.sharePct}%
                </span>
              </div>
              <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                {fmt(p.costMin)}–{fmt(p.costMax)}
              </p>
              <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {p.hoursMin}–{p.hoursMax} hrs
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Item-by-Item Breakdown Table */}
      <section className="studio-panel overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Requirement Breakdown
          </h2>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {estimate.lines.length} scoped lines
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
              <tr>
                <th className="px-5 py-3">Item</th>
                <th className="px-4 py-3">Basis</th>
                <th className="px-4 py-3 text-right">Hours</th>
                <th className="px-5 py-3 text-right">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {estimate.lines.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    Extract a brief first to calculate line items.
                  </td>
                </tr>
              ) : (
                estimate.lines.map((line) => {
                  const Icon =
                    line.bucket === 'confirmed'
                      ? CheckCircle2
                      : line.bucket === 'unclear'
                        ? AlertTriangle
                        : HelpCircle;
                  const iconColor =
                    line.bucket === 'confirmed'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : line.bucket === 'unclear'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400';

                  return (
                    <tr
                      key={line.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {line.title}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {line.rationale}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                        {line.hoursMin}–{line.hoursMax}h
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                        {fmt(line.costMin)}–{fmt(line.costMax)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
