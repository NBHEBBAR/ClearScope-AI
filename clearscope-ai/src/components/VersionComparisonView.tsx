import { useState } from 'react';
import { GitCommitHorizontal, Plus, Minus, PenLine } from 'lucide-react';
import type { StudioProject } from '../core/studioData';

interface VersionComparisonViewProps {
  project: StudioProject;
}

export function VersionComparisonView({ project }: VersionComparisonViewProps) {
  const [selectedId, setSelectedId] = useState(
    project.versions[project.versions.length - 1]?.id ?? ''
  );

  const activeIndex = Math.max(
    0,
    project.versions.findIndex((v) => v.id === selectedId)
  );
  const current = project.versions[activeIndex] ?? project.versions[0];
  const previous = activeIndex > 0 ? project.versions[activeIndex - 1] : null;

  if (!current) return null;

  const addedCount = current.diff.filter((d) => d.status === 'added').length;
  const removedCount = current.diff.filter((d) => d.status === 'removed').length;
  const modifiedCount = current.diff.filter((d) => d.status === 'modified').length;

  return (
    <div className="cs-view-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Version Comparison
          </h1>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
            {project.name} · {project.versions.length} saved revision{project.versions.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
          <span className="inline-flex items-center gap-1 rounded-md border border-[#34D399]/35 bg-[#34D399]/10 px-2.5 py-1 text-[#34D399]">
            <Plus className="h-3 w-3" /> {addedCount} added
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-[#FB7185]/35 bg-[#FB7185]/10 px-2.5 py-1 text-[#FB7185]">
            <Minus className="h-3 w-3" /> {removedCount} removed
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-[#FBBF24]/35 bg-[#FBBF24]/10 px-2.5 py-1 text-[#FBBF24]">
            <PenLine className="h-3 w-3" /> {modifiedCount} modified
          </span>
        </div>
      </div>

      {/* Main grid: Version timeline + Diff & Side-by-side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Version History Timeline */}
        <aside className="cs-glass rounded-2xl p-5 lg:col-span-4">
          <h2 className="font-display mb-4 text-sm font-semibold text-[var(--text-primary)]">
            Timeline
          </h2>
          <div className="relative space-y-3 pl-5">
            <span
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-1.5 w-[2px]"
              style={{ background: 'linear-gradient(180deg, #00D9F5, #A855F7)' }}
            />
            {project.versions.map((ver) => {
              const active = ver.id === current.id;
              return (
                <button
                  key={ver.id}
                  type="button"
                  onClick={() => setSelectedId(ver.id)}
                  className={`relative w-full rounded-xl border p-3.5 text-left transition-all ${
                    active
                      ? 'cs-nav-active'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-input)] hover:border-[var(--accent-cyan)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-4 -left-[22px] flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-[#080D1A]"
                    style={{
                      backgroundColor: active ? '#00D9F5' : '#475569',
                      boxShadow: active ? '0 0 10px #00D9F5' : 'none',
                    }}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--accent-cyan)]">
                      <GitCommitHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                      v{ver.number}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                      {ver.date}
                    </span>
                  </div>
                  <p className="font-display mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {ver.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {ver.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Diff Panel */}
        <div className="space-y-6 lg:col-span-8">
          {/* GitHub-inspired Change Log */}
          <section className="cs-glass overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Requirement Diff · v{current.number}
              </h2>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {current.authorNote}
              </span>
            </div>

            <div className="divide-y divide-[var(--border-subtle)] font-mono text-xs">
              {current.diff.map((line) => {
                const styleMap = {
                  added: {
                    bg: 'rgba(52, 211, 153, 0.1)',
                    color: '#34D399',
                    prefix: '+',
                    label: 'ADDED',
                  },
                  removed: {
                    bg: 'rgba(251, 113, 133, 0.1)',
                    color: '#FB7185',
                    prefix: '-',
                    label: 'REMOVED',
                  },
                  modified: {
                    bg: 'rgba(251, 191, 36, 0.1)',
                    color: '#FBBF24',
                    prefix: '~',
                    label: 'MODIFIED',
                  },
                  unchanged: {
                    bg: 'transparent',
                    color: 'var(--text-muted)',
                    prefix: ' ',
                    label: 'UNCHANGED',
                  },
                }[line.status];

                return (
                  <div
                    key={line.id}
                    className="grid grid-cols-1 gap-2 px-5 py-3 sm:grid-cols-12 sm:items-center"
                    style={{ backgroundColor: styleMap.bg }}
                  >
                    <div className="flex items-center gap-2 sm:col-span-3">
                      <span className="font-bold" style={{ color: styleMap.color }}>
                        {styleMap.prefix}
                      </span>
                      <span className="text-[var(--text-secondary)]">{line.section}</span>
                    </div>
                    <div className="space-y-1 sm:col-span-9">
                      {line.status === 'modified' && line.beforeText && (
                        <p className="text-[#FB7185] line-through opacity-80">{line.beforeText}</p>
                      )}
                      <p className="text-[var(--text-primary)]">
                        {line.afterText ?? line.beforeText}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Side-by-Side Document Comparison */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="cs-glass rounded-2xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-mono text-xs font-semibold text-[#FB7185]">
                  {previous ? `PREVIOUS · v${previous.number}` : 'BASE SNAPSHOT'}
                </h3>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {previous ? previous.date : '—'}
                </span>
              </div>
              <pre className="whitespace-pre-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
                {previous ? previous.documentText : 'Initial revision — no earlier document.'}
              </pre>
            </div>

            <div className="cs-glass rounded-2xl border border-[#00D9F5]/35 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-mono text-xs font-semibold text-[#34D399]">
                  CURRENT · v{current.number}
                </h3>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {current.date}
                </span>
              </div>
              <pre className="whitespace-pre-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
                {current.documentText}
              </pre>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
