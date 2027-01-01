import { useState } from 'react';
import { AlertOctagon, CheckCircle2, Zap, RotateCcw } from 'lucide-react';
import type { ConflictPair, StudioProject } from '../core/studioData';

interface ConflictDetectionViewProps {
  project: StudioProject;
  onResolveConflict: (
    conflictId: string,
    choice: 'left' | 'right' | 'custom',
    note: string
  ) => void;
  onReopenConflict: (conflictId: string) => void;
}

export function ConflictDetectionView({
  project,
  onResolveConflict,
  onReopenConflict,
}: ConflictDetectionViewProps) {
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [customNote, setCustomNote] = useState('');

  const handleResolve = (conflict: ConflictPair, choice: 'left' | 'right' | 'custom') => {
    const note =
      choice === 'left'
        ? `Kept ${conflict.leftLabel}`
        : choice === 'right'
          ? `Kept ${conflict.rightLabel}`
          : customNote.trim() || 'Resolved by stakeholder decision';
    onResolveConflict(conflict.id, choice, note);
    setResolvingId(null);
    setCustomNote('');
  };

  const openCount = project.conflicts.filter((c) => !c.resolved).length;

  return (
    <div className="cs-view-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Conflict Detection
          </h1>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
            {project.name} · {openCount} active contradiction{openCount === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {project.conflicts.length === 0 ? (
        <div className="cs-glass flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#34D399]/35 bg-[#34D399]/15">
            <CheckCircle2 className="h-6 w-6 text-[#34D399]" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            No Conflicts Detected
          </h2>
          <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
            All requirements in {project.name} are consistent across clauses.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {project.conflicts.map((conflict) => {
            const isResolving = resolvingId === conflict.id;

            return (
              <section
                key={conflict.id}
                className="cs-glass relative overflow-hidden rounded-2xl p-6"
                style={{
                  borderColor: conflict.resolved
                    ? 'rgba(52, 211, 153, 0.38)'
                    : 'rgba(168, 85, 247, 0.45)',
                  boxShadow: conflict.resolved
                    ? '0 0 28px -14px rgba(52, 211, 153, 0.4)'
                    : '0 0 34px -14px rgba(168, 85, 247, 0.48)',
                }}
              >
                {/* Warning Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                  <div className="flex items-start gap-3">
                    <div
                      className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        borderColor: conflict.resolved
                          ? 'rgba(52, 211, 153, 0.4)'
                          : 'rgba(168, 85, 247, 0.45)',
                        backgroundColor: conflict.resolved
                          ? 'rgba(52, 211, 153, 0.14)'
                          : 'rgba(168, 85, 247, 0.16)',
                      }}
                    >
                      {conflict.resolved ? (
                        <CheckCircle2 className="h-5 w-5 text-[#34D399]" aria-hidden="true" />
                      ) : (
                        <AlertOctagon className="h-5 w-5 text-[#C084FC]" aria-hidden="true" />
                      )}
                    </div>
                    <div>
                      <p
                        className="font-mono text-[11px] font-semibold uppercase"
                        style={{ color: conflict.resolved ? '#34D399' : '#C084FC' }}
                      >
                        {conflict.resolved ? 'Resolved' : conflict.warning}
                      </p>
                      <h2 className="font-display mt-0.5 text-lg font-bold text-[var(--text-primary)]">
                        {conflict.title}
                      </h2>
                    </div>
                  </div>

                  {conflict.resolved ? (
                    <button
                      type="button"
                      onClick={() => onReopenConflict(conflict.id)}
                      className="cs-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Reopen
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setResolvingId(isResolving ? null : conflict.id)}
                      className="cs-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                    >
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      Resolve Conflict
                    </button>
                  )}
                </div>

                {/* Side-by-side glowing conflict cards with animated SVG connecting line */}
                <div className="mt-6 grid grid-cols-1 items-center gap-4 lg:grid-cols-11">
                  <div
                    className="rounded-xl border border-[#FB7185]/45 bg-[#FB7185]/10 p-5 lg:col-span-5"
                    style={{ boxShadow: '0 0 24px -12px rgba(251, 113, 133, 0.5)' }}
                  >
                    <p className="font-mono text-[11px] font-semibold text-[#FB7185]">
                      {conflict.leftLabel}
                    </p>
                    <p className="mt-2.5 font-mono text-sm leading-relaxed text-[var(--text-primary)]">
                      “{conflict.leftQuote}”
                    </p>
                  </div>

                  {/* Animated Energy Connector */}
                  <div className="flex items-center justify-center py-2 lg:col-span-1">
                    <svg
                      viewBox="0 0 80 40"
                      className="h-10 w-20 rotate-90 lg:rotate-0"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id={`cf-grad-${conflict.id}`} x1="0" y1="0" x2="80" y2="0" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#FB7185" />
                          <stop offset="50%" stopColor="#A855F7" />
                          <stop offset="100%" stopColor="#00D9F5" />
                        </linearGradient>
                      </defs>
                      <line
                        x1="2"
                        y1="20"
                        x2="78"
                        y2="20"
                        stroke={conflict.resolved ? '#34D399' : `url(#cf-grad-${conflict.id})`}
                        strokeWidth="3.5"
                        className={conflict.resolved ? '' : 'cs-dash-flow'}
                        style={{ filter: conflict.resolved ? 'none' : 'drop-shadow(0 0 6px rgba(168,85,247,0.7))' }}
                      />
                      <circle
                        cx="40"
                        cy="20"
                        r="8"
                        fill="#0B1326"
                        stroke={conflict.resolved ? '#34D399' : '#A855F7'}
                        strokeWidth="2"
                      />
                      <circle
                        cx="40"
                        cy="20"
                        r="3"
                        fill={conflict.resolved ? '#34D399' : '#00D9F5'}
                      />
                    </svg>
                  </div>

                  <div
                    className="rounded-xl border border-[#00D9F5]/45 bg-[#00D9F5]/10 p-5 lg:col-span-5"
                    style={{ boxShadow: '0 0 24px -12px rgba(0, 217, 245, 0.5)' }}
                  >
                    <p className="font-mono text-[11px] font-semibold text-[#00D9F5]">
                      {conflict.rightLabel}
                    </p>
                    <p className="mt-2.5 font-mono text-sm leading-relaxed text-[var(--text-primary)]">
                      “{conflict.rightQuote}”
                    </p>
                  </div>
                </div>

                {/* Explanation */}
                <p className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {conflict.explanation}
                </p>

                {conflict.resolved && conflict.resolutionNote && (
                  <div className="mt-4 rounded-xl border border-[#34D399]/35 bg-[#34D399]/10 px-4 py-3 text-xs font-medium text-[#34D399]">
                    Resolution: {conflict.resolutionNote}
                  </div>
                )}

                {/* Interactive Resolution Panel */}
                {isResolving && !conflict.resolved && (
                  <div className="cs-view-enter mt-5 space-y-3 rounded-xl border border-[#A855F7]/40 bg-[var(--bg-input)] p-4">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {conflict.resolutionQuestion}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleResolve(conflict, 'left')}
                        className="cs-btn-ghost rounded-lg border-[#FB7185]/45 px-3 py-1.5 text-xs font-medium text-[#FB7185]"
                      >
                        Keep Clause A
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolve(conflict, 'right')}
                        className="cs-btn-ghost rounded-lg border-[#00D9F5]/45 px-3 py-1.5 text-xs font-medium text-[#00D9F5]"
                      >
                        Keep Clause B
                      </button>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        value={customNote}
                        onChange={(e) => setCustomNote(e.target.value)}
                        placeholder="Or enter a custom resolution decision..."
                        className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)]"
                      />
                      <button
                        type="button"
                        onClick={() => handleResolve(conflict, 'custom')}
                        className="cs-btn-primary whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold"
                      >
                        Apply Resolution
                      </button>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
