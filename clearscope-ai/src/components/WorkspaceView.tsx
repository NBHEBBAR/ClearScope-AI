import { useState } from 'react';
import {
  ClipboardPaste,
  Trash2,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Zap,
  Pencil,
  Check,
  X,
  Plus,
  ShieldCheck,
  ShieldAlert,
  EyeOff,
} from 'lucide-react';
import { HolographicScanner } from './HolographicScanner';
import {
  redactSensitiveText,
  scanInputSecurity,
  type SecurityEventType,
  type SecuritySeverity,
} from '../core/security';
import {
  SAMPLE_REQUESTS,
  type ReqCategory,
  type RequirementCard,
  type StudioProject,
} from '../core/studioData';

interface WorkspaceViewProps {
  project: StudioProject;
  scanSpeed: 'fast' | 'cinematic';
  autoRedactPii: boolean;
  strictInjectionGuard: boolean;
  onUpdateSource: (text: string) => void;
  onRunScan: (text: string) => void;
  onUpdateRequirement: (id: string, patch: Partial<RequirementCard>) => void;
  onDeleteRequirement: (id: string) => void;
  onAddRequirement: (req: Omit<RequirementCard, 'id'>) => void;
  onSecurityEvent: (type: SecurityEventType, summary: string, severity: SecuritySeverity) => void;
  onNotify: (msg: string) => void;
}

const CATEGORY_META: Record<
  ReqCategory,
  {
    label: string;
    color: string;
    bg: string;
    border: string;
    icon: typeof CheckCircle2;
  }
> = {
  confirmed: {
    label: 'Confirmed',
    color: '#34D399',
    bg: 'rgba(52, 211, 153, 0.1)',
    border: 'rgba(52, 211, 153, 0.35)',
    icon: CheckCircle2,
  },
  unclear: {
    label: 'Unclear',
    color: '#FBBF24',
    bg: 'rgba(251, 191, 36, 0.1)',
    border: 'rgba(251, 191, 36, 0.35)',
    icon: AlertTriangle,
  },
  missing: {
    label: 'Missing',
    color: '#FB7185',
    bg: 'rgba(251, 113, 133, 0.1)',
    border: 'rgba(251, 113, 133, 0.35)',
    icon: HelpCircle,
  },
  conflicting: {
    label: 'Conflicting',
    color: '#C084FC',
    bg: 'rgba(168, 85, 247, 0.12)',
    border: 'rgba(168, 85, 247, 0.4)',
    icon: Zap,
  },
};

const SCAN_STAGES = [
  'Reading original client request...',
  'Extracting features and deliverables...',
  'Flagging vague wording and missing clauses...',
  'Cross-checking for scope contradictions...',
  'Finalizing requirement cards...',
];

export function WorkspaceView({
  project,
  scanSpeed,
  autoRedactPii,
  strictInjectionGuard,
  onUpdateSource,
  onRunScan,
  onUpdateRequirement,
  onDeleteRequirement,
  onAddRequirement,
  onSecurityEvent,
  onNotify,
}: WorkspaceViewProps) {
  const [draft, setDraft] = useState(project.sourceRequest);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStage, setScanStage] = useState(SCAN_STAGES[0]);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [activeFilter, setActiveFilter] = useState<'all' | ReqCategory>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{ title: string; explanation: string; quote: string; category: ReqCategory }>({
    title: '',
    explanation: '',
    quote: '',
    category: 'confirmed',
  });
  const [adding, setAdding] = useState(false);
  const [newReq, setNewReq] = useState<{
    title: string;
    explanation: string;
    quote: string;
    category: ReqCategory;
    domain: RequirementCard['domain'];
  }>({
    title: '',
    explanation: '',
    quote: '',
    category: 'confirmed',
    domain: 'Feature',
  });

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        setDraft(text);
        onUpdateSource(text);
        onNotify('Pasted from clipboard.');
      }
    } catch {
      onNotify('Clipboard unavailable. Press Ctrl/Cmd+V inside the box.');
    }
  };

  const handleClear = () => {
    setDraft('');
    onUpdateSource('');
    onNotify('Cleared input.');
  };

  const handleLoadSample = () => {
    const next = SAMPLE_REQUESTS[sampleIdx % SAMPLE_REQUESTS.length];
    setSampleIdx((prev) => prev + 1);
    setDraft(next.text);
    onUpdateSource(next.text);
    onNotify(`Loaded sample: ${next.title}`);
  };

  const securityScan = scanInputSecurity(draft);

  const handleRedactDraft = () => {
    const { redacted, count } = redactSensitiveText(draft);
    setDraft(redacted);
    onUpdateSource(redacted);
    if (count > 0) {
      onSecurityEvent('pii_redacted', `Redacted ${count} sensitive item${count === 1 ? '' : 's'} in "${project.name}".`, 'protected');
      onNotify(`Redacted ${count} sensitive item${count === 1 ? '' : 's'}.`);
    } else {
      onNotify('No sensitive patterns found.');
    }
  };

  const handleAnalyze = () => {
    if (!draft.trim()) {
      onNotify('Enter or load a client request first.');
      return;
    }

    let textToScan = draft.trim();
    const check = scanInputSecurity(textToScan);

    if (strictInjectionGuard && check.hasThreat) {
      const cleaned = redactSensitiveText(textToScan);
      textToScan = cleaned.redacted;
      setDraft(textToScan);
      onUpdateSource(textToScan);
      onSecurityEvent(
        'injection_blocked',
        `Flagged and sanitized suspicious markup/phrase in "${project.name}".`,
        'warning'
      );
      onNotify('Unsafe pattern detected and sanitized before analysis.');
    } else if (autoRedactPii && check.hasPii) {
      const cleaned = redactSensitiveText(textToScan);
      textToScan = cleaned.redacted;
      setDraft(textToScan);
      onUpdateSource(textToScan);
      onSecurityEvent(
        'pii_redacted',
        `Auto-redacted ${cleaned.count} personal/secret pattern${cleaned.count === 1 ? '' : 's'} before scan.`,
        'protected'
      );
    }

    setIsScanning(true);
    setScanProgress(10);
    setScanStage(SCAN_STAGES[0]);

    const stepMs = scanSpeed === 'fast' ? 240 : 480;
    let step = 0;

    const timer = window.setInterval(() => {
      step += 1;
      const pct = Math.min(100, 12 + step * 22);
      setScanProgress(pct);
      setScanStage(SCAN_STAGES[Math.min(SCAN_STAGES.length - 1, step)]);

      if (step >= 4) {
        window.clearInterval(timer);
        window.setTimeout(() => {
          onRunScan(textToScan);
          setIsScanning(false);
          onNotify('Analysis complete.');
        }, 220);
      }
    }, stepMs);
  };

  const startEdit = (req: RequirementCard) => {
    setEditingId(req.id);
    setEditDraft({
      title: req.title,
      explanation: req.explanation,
      quote: req.quote,
      category: req.category,
    });
  };

  const saveEdit = (id: string) => {
    onUpdateRequirement(id, editDraft);
    setEditingId(null);
    onNotify('Requirement updated.');
  };

  const submitNewReq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReq.title.trim()) return;
    onAddRequirement({
      title: newReq.title.trim(),
      explanation: newReq.explanation.trim() || 'Added manually in workspace.',
      quote: newReq.quote.trim() || newReq.title.trim(),
      category: newReq.category,
      domain: newReq.domain,
    });
    setNewReq({ title: '', explanation: '', quote: '', category: 'confirmed', domain: 'Feature' });
    setAdding(false);
    onNotify('Requirement added.');
  };

  const counts: Record<ReqCategory, number> = {
    confirmed: project.requirements.filter((r) => r.category === 'confirmed').length,
    unclear: project.requirements.filter((r) => r.category === 'unclear').length,
    missing: project.requirements.filter((r) => r.category === 'missing').length,
    conflicting: project.requirements.filter((r) => r.category === 'conflicting').length,
  };

  const visibleReqs =
    activeFilter === 'all'
      ? project.requirements
      : project.requirements.filter((r) => r.category === activeFilter);

  return (
    <div className="cs-view-enter space-y-6">
      {/* Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {project.name}
          </h1>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
            Created {project.createdAt} · {project.requirements.length} requirements · {project.conflicts.filter((c) => !c.resolved).length} open conflicts
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="cs-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
        >
          <Plus className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
          Add Requirement
        </button>
      </div>

      {/* Split-Screen Workspace */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* LEFT PANEL: Original Client Request */}
        <section className="cs-glass flex flex-col rounded-2xl p-5 xl:sticky xl:top-24 xl:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Original Client Request
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
              {draft.trim().split(/\s+/).filter(Boolean).length} words
            </span>
          </div>

          <textarea
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              onUpdateSource(e.target.value);
            }}
            rows={12}
            aria-label="Original client request"
            placeholder="Paste a client email, message, or specification draft..."
            className="w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
          />

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePaste}
              className="cs-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium"
            >
              <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
              Paste
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="cs-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="cs-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Load Sample
            </button>
            <button
              type="button"
              onClick={handleRedactDraft}
              className="cs-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium"
            >
              <EyeOff className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
              Redact PII
            </button>
          </div>

          <div
            className={`mt-3 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
              securityScan.clean
                ? 'border-[#34D399]/30 bg-[#34D399]/8 text-[#34D399]'
                : 'border-[#FBBF24]/40 bg-[#FBBF24]/10 text-[#FBBF24]'
            }`}
          >
            <span className="flex items-center gap-2 font-medium">
              {securityScan.clean ? (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              {securityScan.clean
                ? 'Privacy check clear'
                : `${securityScan.findings.length} sensitive/risky pattern${securityScan.findings.length === 1 ? '' : 's'} detected`}
            </span>
            {!securityScan.clean && (
              <button
                type="button"
                onClick={handleRedactDraft}
                className="font-mono text-[10px] font-semibold underline underline-offset-2"
              >
                Clean now
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={isScanning}
            onClick={handleAnalyze}
            className="cs-btn-primary mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {isScanning ? 'Scanning Request...' : 'Analyze Request'}
          </button>
        </section>

        {/* RIGHT PANEL: Four Color-Coded Categories or Live AI Scanning */}
        <section className="space-y-4 xl:col-span-7">
          {isScanning ? (
            <div className="py-6">
              <HolographicScanner
                mode="scanning"
                progress={scanProgress}
                activeStage={scanStage}
                highlightedCount={Math.ceil((scanProgress / 100) * 6)}
              />
            </div>
          ) : (
            <>
              {/* Category Filter Chips */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={activeFilter === 'all'}
                  onClick={() => setActiveFilter('all')}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                    activeFilter === 'all'
                      ? 'cs-nav-active'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-cyan)]'
                  }`}
                >
                  All ({project.requirements.length})
                </button>
                {(Object.keys(CATEGORY_META) as ReqCategory[]).map((cat) => {
                  const meta = CATEGORY_META[cat];
                  const Icon = meta.icon;
                  const active = activeFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActiveFilter(active ? 'all' : cat)}
                      className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all"
                      style={{
                        borderColor: active ? meta.color : 'var(--border-subtle)',
                        backgroundColor: active ? meta.bg : 'var(--bg-card)',
                        color: active ? meta.color : 'var(--text-secondary)',
                        boxShadow: active ? `0 0 18px -6px ${meta.color}` : 'none',
                      }}
                    >
                      <Icon className="h-3.5 w-3.5" style={{ color: meta.color }} aria-hidden="true" />
                      {meta.label} ({counts[cat]})
                    </button>
                  );
                })}
              </div>

              {/* Add Requirement Form */}
              {adding && (
                <form
                  onSubmit={submitNewReq}
                  className="cs-glass cs-view-enter space-y-3 rounded-2xl border border-[#00D9F5]/40 p-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      New Requirement Card
                    </h3>
                    <button
                      type="button"
                      onClick={() => setAdding(false)}
                      className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      required
                      value={newReq.title}
                      onChange={(e) => setNewReq({ ...newReq, title: e.target.value })}
                      placeholder="Requirement title"
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={newReq.category}
                        onChange={(e) => setNewReq({ ...newReq, category: e.target.value as ReqCategory })}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
                      >
                        <option value="confirmed">Confirmed</option>
                        <option value="unclear">Unclear</option>
                        <option value="missing">Missing</option>
                        <option value="conflicting">Conflicting</option>
                      </select>
                      <select
                        value={newReq.domain}
                        onChange={(e) => setNewReq({ ...newReq, domain: e.target.value as RequirementCard['domain'] })}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
                      >
                        <option value="Feature">Feature</option>
                        <option value="Deliverable">Deliverable</option>
                        <option value="Deadline">Deadline</option>
                        <option value="Constraint">Constraint</option>
                        <option value="Responsibility">Responsibility</option>
                        <option value="Acceptance">Acceptance</option>
                      </select>
                    </div>
                  </div>
                  <input
                    value={newReq.explanation}
                    onChange={(e) => setNewReq({ ...newReq, explanation: e.target.value })}
                    placeholder="Explanation"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                  <input
                    value={newReq.quote}
                    onChange={(e) => setNewReq({ ...newReq, quote: e.target.value })}
                    placeholder="Source quotation"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAdding(false)}
                      className="cs-btn-ghost rounded-lg px-3 py-1.5 text-xs font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="cs-btn-primary rounded-lg px-4 py-1.5 text-xs font-semibold"
                    >
                      Save Card
                    </button>
                  </div>
                </form>
              )}

              {/* Requirement Cards */}
              <div className="grid grid-cols-1 gap-4">
                {visibleReqs.map((req) => {
                  const meta = CATEGORY_META[req.category];
                  const Icon = meta.icon;
                  const isEditing = editingId === req.id;

                  return (
                    <article
                      key={req.id}
                      className="cs-glass rounded-2xl p-5 transition-all"
                      style={{
                        borderColor: meta.border,
                        boxShadow: `0 0 24px -14px ${meta.color}`,
                      }}
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <input
                              value={editDraft.title}
                              onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-sm font-medium text-[var(--text-primary)] sm:col-span-2"
                            />
                            <select
                              value={editDraft.category}
                              onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value as ReqCategory })}
                              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                            >
                              <option value="confirmed">Confirmed</option>
                              <option value="unclear">Unclear</option>
                              <option value="missing">Missing</option>
                              <option value="conflicting">Conflicting</option>
                            </select>
                          </div>
                          <textarea
                            rows={2}
                            value={editDraft.explanation}
                            onChange={(e) => setEditDraft({ ...editDraft, explanation: e.target.value })}
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
                          />
                          <input
                            value={editDraft.quote}
                            onChange={(e) => setEditDraft({ ...editDraft, quote: e.target.value })}
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="cs-btn-ghost rounded-lg px-3 py-1.5 text-xs"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => saveEdit(req.id)}
                              className="cs-btn-primary inline-flex items-center gap-1 rounded-lg px-3.5 py-1.5 text-xs font-semibold"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-start gap-3">
                              <div
                                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                                style={{ borderColor: meta.border, backgroundColor: meta.bg }}
                              >
                                <Icon className="h-4 w-4" style={{ color: meta.color }} aria-hidden="true" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className="font-mono text-[10px] font-semibold uppercase"
                                    style={{ color: meta.color }}
                                  >
                                    {meta.label}
                                  </span>
                                  <span className="text-[11px] text-[var(--text-muted)]">· {req.domain}</span>
                                </div>
                                <h3 className="font-display mt-0.5 text-base font-semibold text-[var(--text-primary)]">
                                  {req.title}
                                </h3>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Edit ${req.title}`}
                                onClick={() => startEdit(req)}
                                className="rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-white/10 hover:text-[var(--accent-cyan)]"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${req.title}`}
                                onClick={() => {
                                  onDeleteRequirement(req.id);
                                  onNotify('Requirement removed.');
                                }}
                                className="rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[#FB7185]/15 hover:text-[#FB7185]"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                            {req.explanation}
                          </p>

                          <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5">
                            <p className="font-mono text-[10px] text-[var(--text-muted)]">SOURCE QUOTATION</p>
                            <p className="mt-1 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
                              “{req.quote}”
                            </p>
                          </div>
                        </>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
