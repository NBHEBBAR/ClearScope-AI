import { useMemo, useState } from 'react';
import { Search, Plus, ArrowUpRight, AlertOctagon, CheckCircle2, Cloud, LogIn, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import { computeReadiness, type StudioProject } from '../core/studioData';

interface ProjectsHistoryViewProps {
  projects: StudioProject[];
  user: User | null;
  onOpenProject: (id: string) => void;
  onCreateProject: () => void;
  onDeleteProject: (id: string) => void;
  onOpenAuth: () => void;
}

const STATUS_FILTERS = ['All', 'Conflicts Found', 'In Review', 'Ready for Build', 'Draft'] as const;

export function ProjectsHistoryView({
  projects,
  user,
  onOpenProject,
  onCreateProject,
  onDeleteProject,
  onOpenAuth,
}: ProjectsHistoryViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.overview.toLowerCase().includes(q);
    });
  }, [projects, search, statusFilter]);

  const statusColor = (status: StudioProject['status']) =>
    status === 'Ready for Build'
      ? '#34D399'
      : status === 'Conflicts Found'
        ? '#C084FC'
        : status === 'In Review'
          ? '#FBBF24'
          : '#00D9F5';

  return (
    <div className="cs-view-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            My Projects
          </h1>
          <p className="mt-1 font-mono text-xs tabular-nums text-[var(--text-muted)]">
            {projects.length} total projects
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateProject}
          className="cs-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Project
        </button>
      </div>

      {/* Guest Cloud Save Banner */}
      {!user && (
        <div className="cs-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#00D9F5]/35 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00D9F5]/14 text-[var(--accent-cyan)]">
              <Cloud className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Save your projects across devices
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Sign in with Google to back up your briefs privately and enable security audit logs.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="cs-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            Sign In
          </button>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="cs-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            aria-label="Search projects"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-2 pr-3 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(st)}
                className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? 'cs-nav-active'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent-cyan)]'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>
      </div>

      {/* Project Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {filtered.map((project) => {
          const readiness = computeReadiness(project);
          const openConflicts = project.conflicts.filter((c) => !c.resolved).length;
          const color = statusColor(project.status);
          const radius = 20;
          const circ = 2 * Math.PI * radius;
          const offset = circ - (readiness.overall / 100) * circ;

          return (
            <div
              key={project.id}
              onClick={() => onOpenProject(project.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenProject(project.id);
                }
              }}
              role="button"
              tabIndex={0}
              className="cs-glass cs-glow-card flex cursor-pointer flex-col justify-between rounded-2xl p-6 text-left focus-visible:outline-2"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <span
                      className="font-mono text-[11px] font-semibold uppercase"
                      style={{ color }}
                    >
                      {project.status}
                    </span>
                    <h2 className="font-display mt-1 truncate text-xl font-bold text-[var(--text-primary)]">
                      {project.name}
                    </h2>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                      Created {project.createdAt}
                    </p>
                  </div>

                  {/* Mini circular readiness */}
                  <div className="relative h-12 w-12 shrink-0">
                    <svg viewBox="0 0 48 48" className="h-full w-full -rotate-90" aria-hidden="true">
                      <circle cx="24" cy="24" r={radius} fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="4" />
                      <circle
                        cx="24"
                        cy="24"
                        r={radius}
                        fill="none"
                        stroke={color}
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        strokeDashoffset={offset}
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-bold tabular-nums text-[var(--text-primary)]">
                      {readiness.overall}%
                    </span>
                  </div>
                </div>

                <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {project.overview}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 font-mono text-xs tabular-nums">
                <div className="flex items-center gap-4 text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                    {project.requirements.length} reqs
                  </span>
                  <span className="inline-flex items-center gap-1.5" style={{ color: openConflicts > 0 ? '#C084FC' : 'var(--text-muted)' }}>
                    <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                    {openConflicts} conflicts
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {projects.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Delete ${project.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProject(project.id);
                      }}
                      className="rounded-lg p-1 text-[var(--text-muted)] transition-colors hover:bg-[#FB7185]/15 hover:text-[#FB7185]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <span className="inline-flex items-center gap-1 text-[var(--accent-cyan)]">
                    Open <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="cs-glass rounded-2xl p-10 text-center text-sm text-[var(--text-secondary)]">
          No matching projects.{' '}
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('All');
            }}
            className="font-semibold text-[var(--accent-cyan)] hover:underline"
          >
            Reset filters
          </button>
        </div>
      )}
    </div>
  );
}
