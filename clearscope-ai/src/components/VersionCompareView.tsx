import { useMemo, useState } from 'react';
import { ArrowRight, GitCompare, PlusCircle, MinusCircle, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { compareVersions } from '../core/engine';
import type { BriefVersion, DiffStatus } from '../core/types';

interface VersionCompareViewProps {
  versions: BriefVersion[];
  onSwitchToWorkbench: (versionId: string) => void;
  onGoToReplyLoop: () => void;
}

const STATUS_META: Record<
  DiffStatus,
  {
    label: string;
    icon: typeof PlusCircle;
    textClass: string;
    bgClass: string;
  }
> = {
  promoted: {
    label: 'Promoted',
    icon: TrendingUp,
    textClass: 'text-emerald-700 dark:text-emerald-400',
    bgClass: 'bg-teal-50/60 dark:bg-teal-950/25',
  },
  added: {
    label: 'Added',
    icon: PlusCircle,
    textClass: 'text-blue-700 dark:text-slate-300',
    bgClass: 'bg-slate-50/80 dark:bg-slate-900/60',
  },
  demoted: {
    label: 'Demoted',
    icon: TrendingDown,
    textClass: 'text-amber-700 dark:text-amber-300',
    bgClass: 'bg-amber-50/60 dark:bg-amber-950/25',
  },
  changed: {
    label: 'Updated',
    icon: RefreshCw,
    textClass: 'text-violet-700 dark:text-violet-400',
    bgClass: 'bg-indigo-50/60 dark:bg-indigo-950/25',
  },
  removed: {
    label: 'Removed',
    icon: MinusCircle,
    textClass: 'text-rose-700 dark:text-rose-300',
    bgClass: 'bg-rose-50/60 dark:bg-rose-950/25',
  },
  unchanged: {
    label: 'Unchanged',
    icon: RefreshCw,
    textClass: 'text-slate-500 dark:text-slate-400',
    bgClass: 'bg-white dark:bg-[#111827]',
  },
};

export function VersionCompareView({
  versions,
  onSwitchToWorkbench,
  onGoToReplyLoop,
}: VersionCompareViewProps) {
  const [fromId, setFromId] = useState<string>(versions[0]?.id ?? '');
  const [toId, setToId] = useState<string>(versions[versions.length - 1]?.id ?? '');
  const [showUnchanged, setShowUnchanged] = useState(false);

  const fromVersion = versions.find((v) => v.id === fromId) ?? versions[0];
  const toVersion = versions.find((v) => v.id === toId) ?? versions[versions.length - 1];

  const diff = useMemo(() => {
    if (!fromVersion || !toVersion) return null;
    return compareVersions(fromVersion, toVersion);
  }, [fromVersion, toVersion]);

  if (versions.length < 2) {
    return (
      <div className="studio-panel rounded-lg border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-[#111827]">
        <GitCompare className="mx-auto h-9 w-9 text-slate-300 dark:text-blue-700" aria-hidden="true" />
        <h1 className="font-display mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100">
          One version saved
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
          Merge a client reply or save a snapshot to compare changes side by side.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToReplyLoop}
            className="sky-cta rounded-lg px-4 py-2 text-sm font-semibold text-white"
          >
            Open Reply Loop
          </button>
          <button
            type="button"
            onClick={() => onSwitchToWorkbench(versions[0]?.id ?? '')}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Back to Workbench
          </button>
        </div>
      </div>
    );
  }

  if (!diff) return null;

  const visibleEntries = showUnchanged
    ? diff.items
    : diff.items.filter((e) => e.status !== 'unchanged');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Version Comparison
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="compare-from">
            Base version
          </label>
          <select
            id="compare-from"
            value={fromVersion.id}
            onChange={(e) => setFromId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#111827] dark:text-slate-100"
          >
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                v{v.versionNumber} · {v.label}
              </option>
            ))}
          </select>
          <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <label className="sr-only" htmlFor="compare-to">
            Target version
          </label>
          <select
            id="compare-to"
            value={toVersion.id}
            onChange={(e) => setToId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#111827] dark:text-slate-100"
          >
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                v{v.versionNumber} · {v.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Real computed diff counts strip */}
      <div className="studio-panel grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-100 sm:grid-cols-5 dark:border-slate-800 dark:bg-slate-800">
        {[
          { label: 'Promoted', count: diff.counts.promoted, color: 'text-emerald-700 dark:text-emerald-400' },
          { label: 'Added', count: diff.counts.added, color: 'text-blue-700 dark:text-slate-300' },
          { label: 'Updated', count: diff.counts.changed, color: 'text-violet-700 dark:text-violet-400' },
          { label: 'Demoted', count: diff.counts.demoted, color: 'text-amber-700 dark:text-amber-300' },
          { label: 'Removed', count: diff.counts.removed, color: 'text-rose-700 dark:text-rose-300' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white px-4 py-3.5 dark:bg-[#111827]">
            <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
            <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${stat.color}`}>
              {stat.count}
            </p>
          </div>
        ))}
      </div>

      {(diff.conflictsAdded.length > 0 || diff.conflictsResolved.length > 0) && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/25">
          <h2 className="text-xs font-semibold text-indigo-800 dark:text-violet-400">
            Conflict changes
          </h2>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-800 dark:text-slate-200">
            {diff.conflictsResolved.map((c) => (
              <li key={`res-${c.id}`}>
                <span className="font-medium text-emerald-700 dark:text-emerald-400">Resolved: </span>
                {c.summary}
              </li>
            ))}
            {diff.conflictsAdded.map((c) => (
              <li key={`add-${c.id}`}>
                <span className="font-medium text-violet-700 dark:text-violet-400">New conflict: </span>
                {c.summary}
              </li>
            ))}
          </ul>
        </div>
      )}

      <section className="studio-panel overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Changes (v{fromVersion.versionNumber} → v{toVersion.versionNumber})
          </h2>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showUnchanged}
              onChange={(e) => setShowUnchanged(e.target.checked)}
              className="rounded border-slate-300 accent-blue-600"
            />
            Unchanged ({diff.counts.unchanged})
          </label>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visibleEntries.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No differences between v{fromVersion.versionNumber} and v{toVersion.versionNumber}.
            </p>
          ) : (
            visibleEntries.map((entry) => {
              const meta = STATUS_META[entry.status];
              const Icon = meta.icon;
              return (
                <div
                  key={entry.key}
                  className={`flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between ${meta.bgClass}`}
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold ${meta.textClass}`}>
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {meta.label}
                      </span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {entry.title}
                      </span>
                      {entry.note && (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          · {entry.note}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">
                          v{fromVersion.versionNumber}:{' '}
                        </span>
                        {entry.before ? (
                          <span className="text-slate-800 dark:text-slate-200">
                            <span className="capitalize font-medium">{entry.before.bucket}</span>
                            {entry.before.quote ? ` — “${entry.before.quote}”` : ` — ${entry.before.detail}`}
                          </span>
                        ) : (
                          <span className="italic text-slate-400">Not present</span>
                        )}
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">
                          v{toVersion.versionNumber}:{' '}
                        </span>
                        {entry.after ? (
                          <span className="text-slate-900 dark:text-slate-100">
                            <span className="capitalize font-medium">{entry.after.bucket}</span>
                            {entry.after.quote ? ` — “${entry.after.quote}”` : ` — ${entry.after.detail}`}
                          </span>
                        ) : (
                          <span className="italic text-slate-400">Removed</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
