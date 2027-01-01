import { useState } from 'react';
import { Pencil, Copy, Check, Save, Download } from 'lucide-react';
import { ProjectReadinessGauge } from './ProjectReadinessGauge';
import { computeReadiness, type StudioProject } from '../core/studioData';

interface ProjectBriefViewProps {
  project: StudioProject;
  onUpdateOverview: (overview: string) => void;
  onNotify: (msg: string) => void;
}

export function ProjectBriefView({
  project,
  onUpdateOverview,
  onNotify,
}: ProjectBriefViewProps) {
  const [editing, setEditing] = useState(false);
  const [overviewDraft, setOverviewDraft] = useState(project.overview);
  const [copied, setCopied] = useState(false);

  const readiness = computeReadiness(project);
  const confirmedReqs = project.requirements.filter((r) => r.category === 'confirmed');
  const pendingDecisions = project.requirements.filter((r) => r.category !== 'confirmed');

  const buildMarkdown = () =>
    [
      `# ${project.name}`,
      `Readiness: ${readiness.overall}%`,
      '',
      '## Project Overview',
      project.overview,
      '',
      '## Confirmed Requirements',
      ...confirmedReqs.map((r) => `- **${r.title}**: ${r.explanation}`),
      '',
      '## Deliverables',
      ...project.deliverables.map((d) => `- ${d}`),
      '',
      '## Constraints',
      ...project.constraints.map((c) => `- ${c}`),
      '',
      '## Deadlines',
      ...project.deadlines.map((d) => `- ${d}`),
      '',
      '## Responsibilities',
      ...project.responsibilities.map((r) => `- ${r}`),
      '',
      '## Pending Decisions',
      ...pendingDecisions.map((p) => `- [${p.category}] ${p.title}: ${p.explanation}`),
      '',
      '## Acceptance Criteria',
      ...project.acceptanceCriteria.map((a) => `- ${a}`),
    ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdown());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      onNotify('Brief copied as Markdown.');
    } catch {
      onNotify('Clipboard unavailable.');
    }
  };

  const handleSave = () => {
    onUpdateOverview(overviewDraft.trim() || project.overview);
    setEditing(false);
    onNotify('Project brief saved.');
  };

  const handleExport = () => {
    const blob = new Blob([buildMarkdown()], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `${slug}-brief.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify('Exported Markdown brief.');
  };

  const docSections = [
    { title: 'Deliverables', items: project.deliverables, color: '#00D9F5' },
    { title: 'Constraints', items: project.constraints, color: '#A855F7' },
    { title: 'Deadlines', items: project.deadlines, color: '#FBBF24' },
    { title: 'Responsibilities', items: project.responsibilities, color: '#34D399' },
    { title: 'Acceptance Criteria', items: project.acceptanceCriteria, color: '#00D9F5' },
  ];

  return (
    <div className="cs-view-enter space-y-6">
      {/* Header + Document Action Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Project Brief
          </h1>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
            {project.name} · Updated {project.createdAt}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setOverviewDraft(project.overview);
              setEditing((v) => !v);
            }}
            className="cs-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="cs-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#34D399]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="cs-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="cs-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export
          </button>
        </div>
      </div>

      {/* Circular Project Readiness Gauge */}
      <ProjectReadinessGauge readiness={readiness} />

      {/* Document Body */}
      <article className="cs-glass space-y-8 rounded-2xl p-6 sm:p-8">
        {/* Project Overview */}
        <section>
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Project Overview
          </h2>
          {editing ? (
            <textarea
              rows={3}
              value={overviewDraft}
              onChange={(e) => setOverviewDraft(e.target.value)}
              className="mt-3 w-full rounded-xl border border-[var(--accent-cyan)] bg-[var(--bg-input)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)] focus:outline-none"
            />
          ) : (
            <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {project.overview}
            </p>
          )}
        </section>

        {/* Confirmed Requirements */}
        <section className="border-t border-[var(--border-subtle)] pt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#34D399]">
              Confirmed Requirements
            </h2>
            <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
              {confirmedReqs.length} items
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {confirmedReqs.map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-[#34D399]/30 bg-[#34D399]/8 p-4"
              >
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {req.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {req.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Structured Lists */}
        <section className="grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] pt-6 md:grid-cols-2">
          {docSections.map((sec) => (
            <div key={sec.title}>
              <h3
                className="font-display text-sm font-semibold"
                style={{ color: sec.color }}
              >
                {sec.title}
              </h3>
              <ul className="mt-2.5 space-y-2 text-sm text-[var(--text-secondary)]">
                {sec.items.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2 text-xs leading-relaxed"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* Pending Decisions */}
        <section className="border-t border-[var(--border-subtle)] pt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#FBBF24]">
              Pending Decisions
            </h2>
            <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
              {pendingDecisions.length} open
            </span>
          </div>
          {pendingDecisions.length === 0 ? (
            <p className="text-sm text-[#34D399]">All decisions finalized.</p>
          ) : (
            <div className="space-y-2.5">
              {pendingDecisions.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">{req.title}</p>
                    <p className="text-xs text-[var(--text-muted)]">{req.explanation}</p>
                  </div>
                  <span className="font-mono text-[10px] font-semibold uppercase text-[#FBBF24]">
                    {req.category}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </article>
    </div>
  );
}
