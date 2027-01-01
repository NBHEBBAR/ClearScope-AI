import { useMemo, useState } from 'react';
import { Copy, Check, ArrowRight, Sparkles } from 'lucide-react';
import { formatClarificationMessage, MAX_REQUEST_CHARS, MessageTone } from '../core/engine';
import { SAMPLE_BRIEFS } from '../core/samples';
import type { BriefVersion } from '../core/types';

interface ReplyLoopViewProps {
  projectName: string;
  currentVersion: BriefVersion;
  onMergeReplyGemini: (replyText: string) => Promise<void>;
  onMergeReplyRules: (replyText: string) => void;
  isMerging: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
}

const TONE_OPTIONS: Array<{ id: MessageTone; label: string }> = [
  { id: 'friendly', label: 'Friendly' },
  { id: 'direct', label: 'Direct' },
  { id: 'baseline', label: 'Firm Baseline' },
];

export function ReplyLoopView({
  projectName,
  currentVersion,
  onMergeReplyGemini,
  onMergeReplyRules,
  isMerging,
  errorMessage,
  onDismissError,
}: ReplyLoopViewProps) {
  const [replyText, setReplyText] = useState('');
  const [tone, setTone] = useState<MessageTone>('friendly');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const draftMessage = useMemo(
    () => formatClarificationMessage(projectName, currentVersion, tone),
    [projectName, currentVersion, tone]
  );

  const openItems = currentVersion.items.filter((i) => i.bucket !== 'confirmed');
  const openConflicts = currentVersion.conflicts.filter((c) => !c.resolved);

  const matchingSample = useMemo(
    () =>
      SAMPLE_BRIEFS.find(
        (s) => s.sourceText.trim().toLowerCase() === currentVersion.sourceText.trim().toLowerCase()
      ) || SAMPLE_BRIEFS[0],
    [currentVersion.sourceText]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftMessage);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="view-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Client Reply Loop
        </h1>
        <p className="text-xs font-medium text-blue-700 tabular-nums dark:text-slate-300">
          {openItems.length} open · {openConflicts.length} conflict{openConflicts.length === 1 ? '' : 's'} · v{currentVersion.versionNumber} → v{currentVersion.versionNumber + 1}
        </p>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2">
        {/* Step 1: Questions to send */}
        <section className="studio-panel flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              1. Client Questions
            </h2>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-medium text-blue-700 hover:border-blue-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-blue-950/40 dark:text-blue-300"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1 border-b border-slate-200/80 px-5 py-2.5 dark:border-slate-800">
            {TONE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={tone === opt.id}
                onClick={() => setTone(opt.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                  tone === opt.id
                    ? 'bg-blue-600 text-white dark:bg-blue-500 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex-1 p-5">
            <pre className="whitespace-pre-wrap rounded-xl border border-slate-200/80 bg-slate-50 p-4 font-sans text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-200">
              {draftMessage}
            </pre>
          </div>
        </section>

        {/* Step 2: Paste reply & update */}
        <section className="studio-panel flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              2. Client Reply
            </h2>
            <button
              type="button"
              onClick={() => setReplyText(matchingSample.suggestedReply)}
              className="whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-violet-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-violet-950/40 dark:text-indigo-200 dark:hover:bg-indigo-950/70"
            >
              Load Example
            </button>
          </div>

          <div className="flex flex-1 flex-col gap-3 p-5">
            <label htmlFor="client-reply-textarea" className="sr-only">
              Client reply
            </label>
            <textarea
              id="client-reply-textarea"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              rows={9}
              maxLength={MAX_REQUEST_CHARS}
              placeholder="Paste reply to promote open items…"
              className="w-full flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100 dark:placeholder:text-slate-500"
            />

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
              >
                <span>{errorMessage}</span>
                <button
                  type="button"
                  onClick={onDismissError}
                  className="shrink-0 font-medium underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isMerging || !replyText.trim()}
                onClick={() => onMergeReplyRules(replyText)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-blue-500 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Merge with Rule Engine
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={isMerging || !replyText.trim()}
                onClick={() => onMergeReplyGemini(replyText)}
                className="sky-cta inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {isMerging ? 'Updating…' : 'Update with Gemini'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
