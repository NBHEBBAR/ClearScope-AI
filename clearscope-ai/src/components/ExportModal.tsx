import { useState } from 'react';
import { X, Copy, Check, Download } from 'lucide-react';
import { formatBriefMarkdown, formatClarificationMessage, MessageTone } from '../core/engine';
import type { BriefVersion } from '../core/types';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  projectName: string;
  version: BriefVersion;
}

export function ExportModal({ open, onClose, projectName, version }: ExportModalProps) {
  const [tab, setTab] = useState<'brief' | 'questions' | 'json'>('brief');
  const [tone, setTone] = useState<MessageTone>('friendly');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const content =
    tab === 'brief'
      ? formatBriefMarkdown(projectName, version)
      : tab === 'questions'
        ? formatClarificationMessage(projectName, version, tone)
        : JSON.stringify({ projectName, version }, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = () => {
    const ext = tab === 'json' ? 'json' : 'md';
    const mime = tab === 'json' ? 'application/json' : 'text/markdown';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    a.href = url;
    a.download = `${safeName || 'clearscope'}-v${version.versionNumber}-${tab}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="pop-in flex max-h-[85vh] w-full max-w-2xl flex-col rounded-lg border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111827]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
          <div>
            <h2
              id="export-modal-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Export Brief
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {projectName} · v{version.versionNumber}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close export modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-50 hover:text-blue-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-5 py-2.5 dark:border-slate-800">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'brief', label: 'Markdown' },
                { id: 'questions', label: 'Client Email' },
                { id: 'json', label: 'JSON' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tab === t.id}
                onClick={() => {
                  setTab(t.id);
                  setCopied(false);
                }}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === t.id
                    ? 'bg-blue-600 text-white dark:bg-blue-500 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'questions' && (
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'friendly', label: 'Friendly' },
                  { id: 'direct', label: 'Direct' },
                  { id: 'baseline', label: 'Baseline' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={tone === opt.id}
                  onClick={() => setTone(opt.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                    tone === opt.id
                      ? 'bg-indigo-100 text-indigo-800 dark:bg-violet-500/25 dark:text-indigo-200'
                      : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto p-5">
          <pre className="whitespace-pre-wrap rounded-xl border border-slate-200/80 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-200">
            {content}
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="sky-cta inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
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
      </div>
    </div>
  );
}
