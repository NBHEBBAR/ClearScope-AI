import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  ArrowUpRight,
  Trash2,
  AlertTriangle,
  HelpCircle,
  CheckCircle2,
  ShieldAlert,
  BookOpen,
} from 'lucide-react';
import {
  computeWorkspaceOverview,
  type ProjectReadiness,
} from '../core/dashboard';
import type { AppView, ScopeProject } from '../core/types';

interface DashboardViewProps {
  projects: ScopeProject[];
  onOpenProject: (projectId: string, view: AppView) => void;
  onNewProject: () => void;
  onDeleteProject: (projectId: string) => void;
  onNavigateView: (view: AppView) => void;
}

type StatusFilter = 'all' | ProjectReadiness;

const DEFAULT_RATE = 60;

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

export function DashboardView({
  projects,
  onOpenProject,
  onNewProject,
  onDeleteProject,
  onNavigateView,
}: DashboardViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const overview = useMemo(
    () => computeWorkspaceOverview(projects, DEFAULT_RATE),
    [projects]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return overview.projectRows.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        (row.clientName ?? '').toLowerCase().includes(q)
      );
    });
  }, [overview.projectRows, search, statusFilter]);

  const statusMeta: Record<
    ProjectReadiness,
    { label: string; color: string; icon: typeof CheckCircle2 }
  > = {
    conflict: {
      label: 'Conflict',
      color: 'text-violet-700 dark:text-violet-400',
      icon: ShieldAlert,
    },
    review: {
      label: 'Review',
      color: 'text-amber-700 dark:text-amber-400',
      icon: AlertTriangle,
    },
    ready: {
      label: 'Ready',
      color: 'text-emerald-700 dark:text-emerald-400',
      icon: CheckCircle2,
    },
  };

  return (
    <div className="view-enter space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {overview.totalProjects} brief{overview.totalProjects === 1 ? '' : 's'}
            <span aria-hidden="true"> · </span>
            {overview.totalOpenDecisions} open decision{overview.totalOpenDecisions === 1 ? '' : 's'}
            {overview.inConflictCount > 0 && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-medium text-violet-700 dark:text-violet-400">
                  {overview.inConflictCount} with conflicts
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateView('samples')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Samples
          </button>
          <button
            type="button"
            onClick={onNewProject}
            className="sky-cta inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Brief
          </button>
        </div>
      </div>

      {/* 4-Column Hairline KPI Strip */}
      <section
        aria-label="Workspace metrics"
        className="studio-panel grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-800"
      >
        <div className="bg-white p-5 dark:bg-[#111827]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active briefs
          </p>
          <p className="font-display mt-2 text-3xl font-bold leading-none tabular-nums text-slate-900 dark:text-white">
            {overview.totalProjects}
          </p>
          <p className="mt-2 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {overview.totalVersions} saved version{overview.totalVersions === 1 ? '' : 's'}
            <span aria-hidden="true"> · </span>
            {overview.readyCount} ready
          </p>
        </div>

        <div className="bg-white p-5 dark:bg-[#111827]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average alignment
          </p>
          <p className="font-display mt-2 text-3xl font-bold leading-none tabular-nums text-blue-700 dark:text-blue-400">
            {overview.avgAlignmentPct}%
          </p>
          <p className="mt-2 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {overview.totalConfirmed} confirmed items
          </p>
        </div>

        <div className="bg-white p-5 dark:bg-[#111827]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Open decisions
          </p>
          <p className="font-display mt-2 text-3xl font-bold leading-none tabular-nums text-amber-700 dark:text-amber-400">
            {overview.totalOpenDecisions}
          </p>
          <p className="mt-2 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {overview.totalUnclear} unclear · {overview.totalMissing} missing · {overview.totalOpenConflicts} conflict{overview.totalOpenConflicts === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-white p-5 dark:bg-[#111827]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Estimated pipeline
          </p>
          <p className="font-display mt-2 text-2xl font-bold leading-none tabular-nums text-slate-900 dark:text-white">
            {formatUsd(overview.pipelineCostMin)}–{formatUsd(overview.pipelineCostMax)}
          </p>
          <p className="mt-2.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {overview.pipelineHoursMin}–{overview.pipelineHoursMax} hrs at ${DEFAULT_RATE}/hr
          </p>
        </div>
      </section>

      {/* Primary Analytics Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Portfolio Alignment Breakdown */}
        <section className="studio-panel flex flex-col rounded-lg border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Brief Alignment Breakdown
            </h2>
            <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-emerald-500" aria-hidden="true" />
                Confirmed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-amber-500" aria-hidden="true" />
                Unclear
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-rose-500" aria-hidden="true" />
                Missing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-violet-500" aria-hidden="true" />
                Conflict
              </span>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {overview.projectRows.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No briefs in this workspace yet.
                </p>
                <button
                  type="button"
                  onClick={onNewProject}
                  className="sky-cta mt-4 inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Create First Brief
                </button>
              </div>
            ) : (
              overview.projectRows.map((row) => {
                const denom = Math.max(
                  1,
                  row.confirmed + row.unclear + row.missing + row.openConflicts
                );
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => onOpenProject(row.id, 'workbench')}
                    className="group flex w-full flex-col gap-2 px-5 py-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="block truncate text-sm font-medium text-slate-900 group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-400">
                          {row.name}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {row.clientName ? `${row.clientName} · ` : ''}v{row.versionNumber} · {row.confirmed} confirmed · {row.openDecisions} open
                        </span>
                      </div>
                      <span className="font-mono shrink-0 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                        {row.alignmentPct}%
                      </span>
                    </div>

                    <div className="flex h-2.5 w-full overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
                      {row.confirmed > 0 && (
                        <div
                          className="progress-fill h-full bg-emerald-500"
                          style={{ width: `${(row.confirmed / denom) * 100}%` }}
                        />
                      )}
                      {row.unclear > 0 && (
                        <div
                          className="progress-fill h-full bg-amber-500"
                          style={{ width: `${(row.unclear / denom) * 100}%` }}
                        />
                      )}
                      {row.missing > 0 && (
                        <div
                          className="progress-fill h-full bg-rose-500"
                          style={{ width: `${(row.missing / denom) * 100}%` }}
                        />
                      )}
                      {row.openConflicts > 0 && (
                        <div
                          className="progress-fill h-full bg-violet-500"
                          style={{ width: `${(row.openConflicts / denom) * 100}%` }}
                        />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {overview.categoryGaps.length > 0 && (
            <div className="mt-auto border-t border-slate-200 px-5 py-4 dark:border-slate-800">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Category Coverage
                </h3>
                <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {overview.categoryGaps.length} groups
                </span>
              </div>
              <div className="grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {overview.categoryGaps.map((cat) => (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {cat.label}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        {cat.confirmed}/{cat.total}
                      </span>
                    </div>
                    <div className="flex h-1.5 w-full overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
                      {cat.confirmed > 0 && (
                        <div
                          className="progress-fill h-full bg-emerald-500"
                          style={{ width: `${(cat.confirmed / cat.total) * 100}%` }}
                        />
                      )}
                      {cat.unclear > 0 && (
                        <div
                          className="progress-fill h-full bg-amber-500"
                          style={{ width: `${(cat.unclear / cat.total) * 100}%` }}
                        />
                      )}
                      {cat.missing > 0 && (
                        <div
                          className="progress-fill h-full bg-rose-500"
                          style={{ width: `${(cat.missing / cat.total) * 100}%` }}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Priority Action Queue */}
        <section className="studio-panel flex flex-col rounded-lg border border-slate-200 bg-white lg:col-span-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Priority Queue
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {overview.actionQueue.length} shown
            </span>
          </div>

          <ul className="flex-1 divide-y divide-slate-100 dark:divide-slate-800/80">
            {overview.actionQueue.length === 0 ? (
              <li className="flex flex-col items-center justify-center px-5 py-12 text-center">
                <CheckCircle2 className="h-6 w-6 text-emerald-500" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                  All briefs are aligned
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Zero unresolved conflicts or open items.
                </p>
              </li>
            ) : (
              overview.actionQueue.map((entry) => {
                const Icon =
                  entry.kind === 'conflict'
                    ? ShieldAlert
                    : entry.kind === 'unclear'
                      ? AlertTriangle
                      : HelpCircle;
                const iconClass =
                  entry.kind === 'conflict'
                    ? 'text-violet-600 dark:text-violet-400'
                    : entry.kind === 'unclear'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400';

                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => onOpenProject(entry.projectId, entry.targetView)}
                      className="group flex w-full items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconClass}`} aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-900 group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-400">
                          {entry.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {entry.projectName} · {entry.question}
                        </p>
                      </div>
                      <ArrowUpRight
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300 transition-colors group-hover:text-blue-600 dark:text-slate-600 dark:group-hover:text-blue-400"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </section>
      </div>

      {/* High-Density Projects Data Table */}
      <section className="studio-panel overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            All Briefs
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Segmented status filter */}
            <div className="flex items-center gap-0.5 rounded-md border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-900">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'conflict', label: 'Conflicts' },
                  { id: 'review', label: 'Review' },
                  { id: 'ready', label: 'Ready' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={statusFilter === opt.id}
                  onClick={() => setStatusFilter(opt.id)}
                  className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    statusFilter === opt.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Live search */}
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search briefs..."
                aria-label="Search briefs"
                className="w-44 rounded-md border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none sm:w-52 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/75 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-2.5">Brief</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Version</th>
                <th className="px-4 py-2.5 text-right">Alignment</th>
                <th className="px-4 py-2.5 text-right">Open</th>
                <th className="px-4 py-2.5 text-right">Estimate</th>
                <th className="px-4 py-2.5 text-right">Updated</th>
                <th className="px-5 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    No matching briefs.{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setStatusFilter('all');
                      }}
                      className="font-medium text-blue-700 hover:underline dark:text-blue-400"
                    >
                      Clear filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const meta = statusMeta[row.status];
                  const StatusIcon = meta.icon;
                  return (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => onOpenProject(row.id, 'workbench')}
                          className="block text-left font-medium text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400"
                        >
                          {row.name}
                        </button>
                        {row.clientName && (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {row.clientName}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.color}`}>
                          <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        v{row.versionNumber}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                        {row.alignmentPct}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {row.openDecisions}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {formatUsd(row.quoteMin)}–{formatUsd(row.quoteMax)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatShortDate(row.updatedAt)}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenProject(row.id, 'estimate')}
                            className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
                          >
                            Estimate
                          </button>
                          {projects.length > 1 && (
                            <button
                              type="button"
                              aria-label={`Delete brief "${row.name}"`}
                              onClick={() => onDeleteProject(row.id)}
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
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
