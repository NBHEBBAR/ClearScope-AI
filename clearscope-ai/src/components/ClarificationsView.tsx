import { useState } from 'react';
import {
  Copy,
  Check,
  Sparkles,
  MessageSquareText,
  CheckCircle2,
  Plus,
  Trash2,
} from 'lucide-react';
import type { ClarificationQuestion, StudioProject } from '../core/studioData';

interface ClarificationsViewProps {
  project: StudioProject;
  onUpdateQuestion: (id: string, text: string) => void;
  onAddQuestion: (topic: string, question: string) => void;
  onDeleteQuestion: (id: string) => void;
  onApplyClientReply: (replyText: string) => void;
  onNotify: (msg: string) => void;
}

export function ClarificationsView({
  project,
  onUpdateQuestion,
  onAddQuestion,
  onDeleteQuestion,
  onApplyClientReply,
  onNotify,
}: ClarificationsViewProps) {
  const [replyText, setReplyText] = useState('');
  const [copied, setCopied] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newTopic, setNewTopic] = useState('');
  const [newQuestion, setNewQuestion] = useState('');

  const handleCopyQuestions = async () => {
    const lines = project.questions.map(
      (q, idx) => `${idx + 1}. [${q.topic}] ${q.question}`
    );
    const payload = `Questions to finalize ${project.name}:\n\n${lines.join('\n')}`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      onNotify('Copied clarification questions.');
    } catch {
      onNotify('Unable to copy automatically.');
    }
  };

  const handleUpdateRequirements = () => {
    if (!replyText.trim()) {
      onNotify('Paste a client reply first.');
      return;
    }
    onApplyClientReply(replyText.trim());
    setReplyText('');
    onNotify('Requirements and version history updated.');
  };

  const handleCreateQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    onAddQuestion(newTopic.trim() || 'Scope Detail', newQuestion.trim());
    setNewTopic('');
    setNewQuestion('');
    setAdding(false);
    onNotify('Question added.');
  };

  return (
    <div className="cs-view-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Client Clarifications
          </h1>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
            {project.name} · {project.questions.filter((q) => q.status === 'open').length} open questions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="cs-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
            Add Question
          </button>
          <button
            type="button"
            onClick={handleCopyQuestions}
            className="cs-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Questions
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Editable Question Cards */}
        <section className="space-y-4 xl:col-span-7">
          {adding && (
            <form
              onSubmit={handleCreateQuestion}
              className="cs-glass cs-view-enter space-y-3 rounded-2xl border border-[#00D9F5]/40 p-4"
            >
              <input
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                placeholder="Topic (e.g. Timeline, Security, Ownership)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <textarea
                rows={2}
                required
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="Write a clear clarification question..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="cs-btn-ghost rounded-lg px-3 py-1.5 text-xs"
                >
                  Cancel
                </button>
                <button type="submit" className="cs-btn-primary rounded-lg px-4 py-1.5 text-xs font-semibold">
                  Save
                </button>
              </div>
            </form>
          )}

          {project.questions.length === 0 ? (
            <div className="cs-glass flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
              <CheckCircle2 className="h-8 w-8 text-[#34D399]" aria-hidden="true" />
              <p className="font-display mt-3 text-base font-semibold text-[var(--text-primary)]">
                No Pending Questions
              </p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                All clarification items for this project are resolved.
              </p>
            </div>
          ) : (
            project.questions.map((q: ClarificationQuestion, idx) => (
              <article
                key={q.id}
                className="cs-glass rounded-2xl p-5"
                style={{
                  borderColor:
                    q.status === 'answered'
                      ? 'rgba(52, 211, 153, 0.35)'
                      : 'var(--border-subtle)',
                }}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-[#00D9F5]/20 to-[#A855F7]/20 font-mono text-[11px] font-semibold text-[#00D9F5]">
                      {idx + 1}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#00D9F5]">
                      {q.topic}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      · {q.linkedReqTitle}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className="font-mono text-[10px] font-semibold uppercase"
                      style={{ color: q.status === 'answered' ? '#34D399' : '#FBBF24' }}
                    >
                      {q.status}
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete question ${idx + 1}`}
                      onClick={() => onDeleteQuestion(q.id)}
                      className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[#FB7185]/15 hover:text-[#FB7185]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={q.question}
                  aria-label={`Question ${idx + 1}`}
                  onChange={(e) => onUpdateQuestion(q.id, e.target.value)}
                  className="w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-cyan)] focus:outline-none"
                />

                {q.answer && (
                  <div className="mt-3 rounded-xl border border-[#34D399]/30 bg-[#34D399]/10 px-3.5 py-2 text-xs text-[#34D399]">
                    Client answer: {q.answer}
                  </div>
                )}
              </article>
            ))
          )}
        </section>

        {/* Client Reply Assistant Input */}
        <aside className="cs-glass flex flex-col rounded-2xl border border-[#A855F7]/35 p-5 xl:sticky xl:top-24 xl:col-span-5">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#A855F7]/40 bg-[#A855F7]/15">
              <MessageSquareText className="h-4 w-4 text-[#C084FC]" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Client Reply
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Paste answers to promote open items
              </p>
            </div>
          </div>

          <textarea
            rows={9}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Example: Let's launch on May 15. Keep Stripe checkout in phase two. Design team delivers brand tokens next Monday."
            aria-label="Client reply input"
            className="w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#A855F7] focus:outline-none"
          />

          <button
            type="button"
            onClick={() =>
              setReplyText(
                'Launch cutoff is May 15 with UAT sign-off on May 8. Keep Stripe checkout in phase two and use manual invoice upgrades for phase one. Brand tokens will be delivered by Design Operations next Monday.'
              )
            }
            className="cs-btn-ghost mt-3 rounded-lg px-3 py-2 text-xs font-medium"
          >
            Insert Sample Reply
          </button>

          <button
            type="button"
            onClick={handleUpdateRequirements}
            className="cs-btn-primary mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Update Requirements
          </button>
        </aside>
      </div>
    </div>
  );
}
