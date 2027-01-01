import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pencil,
  Eye,
  ShieldAlert,
  FileText,
  Pin,
  MessageSquarePlus,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { buildTextSegments, findVerbatimQuoteSpan, MAX_REQUEST_CHARS } from '../core/engine';
import type { BriefItem, BucketKind, ConflictEntry, InjectionAlert, ItemCategory } from '../core/types';

interface SourceHighlighterProps {
  sourceText: string;
  onChangeSourceText: (value: string) => void;
  items: BriefItem[];
  conflicts: ConflictEntry[];
  injectionAlert: InjectionAlert;
  activeItemId: string | null;
  activeConflictId: string | null;
  onSelectItem: (itemId: string) => void;
  onSelectConflict: (conflictId: string) => void;
  onExtractGemini: () => void;
  onExtractRules: () => void;
  onPinQuote: (payload: {
    title: string;
    detail: string;
    bucket: BucketKind;
    category: ItemCategory;
    quote: string;
    question?: string;
  }) => void;
  onQuickFollowUp: (replyText: string) => void;
  isExtracting: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  replyText?: string;
  versionLabel: string;
  versionNumber: number;
}

interface FloatingSelection {
  text: string;
  top: number;
  left: number;
}

export function SourceHighlighter({
  sourceText,
  onChangeSourceText,
  items,
  conflicts,
  injectionAlert,
  activeItemId,
  activeConflictId,
  onSelectItem,
  onSelectConflict,
  onExtractGemini,
  onExtractRules,
  onPinQuote,
  onQuickFollowUp,
  isExtracting,
  errorMessage,
  onDismissError,
  replyText,
  versionLabel,
  versionNumber,
}: SourceHighlighterProps) {
  const [mode, setMode] = useState<'inspect' | 'edit'>(items.length > 0 ? 'inspect' : 'edit');
  const [hoveredInfo, setHoveredInfo] = useState<{ label: string; span: string; kind: string } | null>(null);
  const [floatingSel, setFloatingSel] = useState<FloatingSelection | null>(null);
  const [showPinDrawer, setShowPinDrawer] = useState(false);
  const [pinPhrase, setPinPhrase] = useState('');
  const [pinTitle, setPinTitle] = useState('');
  const [pinBucket, setPinBucket] = useState<'confirmed' | 'unclear'>('confirmed');
  const [pinError, setPinError] = useState<string | null>(null);

  const [showFollowUp, setShowFollowUp] = useState(false);
  const [followUpText, setFollowUpText] = useState('');

  const evidenceContainerRef = useRef<HTMLDivElement | null>(null);

  const initialSegments = useMemo(
    () => buildTextSegments(sourceText, items, conflicts, 'initial'),
    [sourceText, items, conflicts]
  );

  const replySegments = useMemo(
    () => (replyText ? buildTextSegments(replyText, items, conflicts, 'reply') : []),
    [replyText, items, conflicts]
  );

  const charCount = sourceText.length;
  const wordCount = sourceText.trim() ? sourceText.trim().split(/\s+/).length : 0;

  const pinSpanPreview = useMemo(
    () => (pinPhrase.trim() ? findVerbatimQuoteSpan(sourceText, pinPhrase.trim()) : null),
    [sourceText, pinPhrase]
  );

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        floatingSel &&
        evidenceContainerRef.current &&
        !evidenceContainerRef.current.contains(e.target as Node)
      ) {
        setFloatingSel(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [floatingSel]);

  const pinImmediately = (phrase: string, bucket: 'confirmed' | 'unclear') => {
    const clean = phrase.trim();
    if (!clean) return;
    const label = clean.length > 42 ? `${clean.slice(0, 42).trim()}…` : clean;
    const title = label.charAt(0).toUpperCase() + label.slice(1);
    onPinQuote({
      title,
      detail:
        bucket === 'confirmed'
          ? `Directly quoted: "${clean}"`
          : `Flagged for clarification.`,
      bucket,
      category: bucket === 'confirmed' ? 'feature' : 'style',
      quote: clean,
      question: bucket === 'unclear' ? `What exactly should "${clean}" include?` : undefined,
    });
    setFloatingSel(null);
    globalThis.getSelection?.()?.removeAllRanges?.();
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const quote = pinPhrase.trim();
    const title = pinTitle.trim() || quote;
    if (!quote) {
      setPinError('Enter an exact phrase from the message.');
      return;
    }
    setPinError(null);
    onPinQuote({
      title,
      detail:
        pinBucket === 'confirmed'
          ? `Directly quoted: "${quote}"`
          : `Flagged for clarification.`,
      bucket: pinBucket,
      category: pinBucket === 'confirmed' ? 'feature' : 'style',
      quote,
      question:
        pinBucket === 'unclear' ? `What exactly should "${quote}" include?` : undefined,
    });
    setPinPhrase('');
    setPinTitle('');
    setShowPinDrawer(false);
  };

  const handleFollowUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpText.trim()) return;
    onQuickFollowUp(followUpText.trim());
    setFollowUpText('');
    setShowFollowUp(false);
  };

  const captureBrowserSelection = () => {
    const container = evidenceContainerRef.current;
    const selObj = globalThis.getSelection?.();
    const sel = selObj?.toString().trim() ?? '';
    if (!container || !selObj || selObj.rangeCount === 0 || sel.length < 2 || sel.length > 160) {
      setFloatingSel(null);
      return;
    }
    const range = selObj.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) {
      setFloatingSel(null);
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const rangeRect = range.getBoundingClientRect();
    const spaceAbove = rangeRect.top - containerRect.top;
    const top =
      spaceAbove >= 48
        ? spaceAbove - 44
        : rangeRect.bottom - containerRect.top + 8;
    const left = Math.min(
      Math.max(8, rangeRect.left - containerRect.left + rangeRect.width / 2 - 108),
      Math.max(8, containerRect.width - 224)
    );
    setFloatingSel({ text: sel, top, left });
  };

  return (
    <section
      id="source-request-panel"
      aria-label="Original client request"
      className="studio-panel flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]"
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Source Message
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            v{versionNumber} · {versionLabel} · {wordCount}w
          </p>
        </div>

        {/* Inspect vs Edit toggle */}
        <div
          role="tablist"
          aria-label="Source view mode"
          className="flex items-center gap-1 rounded-lg bg-slate-50 p-1 dark:bg-slate-900/90"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'inspect'}
            onClick={() => {
              setMode('inspect');
              setFloatingSel(null);
            }}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              mode === 'inspect'
                ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-800 dark:text-slate-300'
                : 'text-slate-600 hover:text-blue-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Highlights
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'edit'}
            onClick={() => {
              setMode('edit');
              setFloatingSel(null);
            }}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              mode === 'edit'
                ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-800 dark:text-slate-300'
                : 'text-slate-600 hover:text-blue-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </button>
        </div>
      </div>

      {/* Hostile input / prompt injection notice */}
      {injectionAlert.detected && (
        <div
          role="status"
          className="flex items-start gap-3 border-b border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Prompt-injection pattern isolated</p>
            <p className="leading-relaxed text-rose-800 dark:text-rose-200/90">
              {injectionAlert.message} Matched: <span className="font-mono">{injectionAlert.matches.join(', ')}</span>.
            </p>
          </div>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 px-5 py-5">
        {mode === 'edit' ? (
          <div className="flex flex-col gap-2">
            <label htmlFor="source-request-textarea" className="sr-only">
              Client message
            </label>
            <textarea
              id="source-request-textarea"
              value={sourceText}
              onChange={(e) => onChangeSourceText(e.target.value)}
              rows={9}
              maxLength={MAX_REQUEST_CHARS}
              placeholder="Paste client email, chat, or notes..."
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
            />
            <div className="flex items-center justify-end text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                {charCount.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()}
              </span>
            </div>
          </div>
        ) : sourceText.trim().length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="h-8 w-8 text-slate-300 dark:text-slate-700" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
              Empty draft
            </p>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className="mt-4 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-blue-950/50 dark:text-blue-300"
            >
              Add Message
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Evidence Map with live Floating Selection Action Bar */}
            <div ref={evidenceContainerRef} className="relative">
              {floatingSel && (
                <div
                  role="toolbar"
                  aria-label="Pin selected phrase"
                  style={{ top: floatingSel.top, left: floatingSel.left }}
                  className="pop-in absolute z-20 flex items-center gap-1 rounded-xl border border-slate-300 bg-white/95 p-1 shadow-lg backdrop-blur-md dark:border-slate-600 dark:bg-[#0A182D]/95"
                >
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pinImmediately(floatingSel.text, 'confirmed')}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-teal-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                  >
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Confirm
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pinImmediately(floatingSel.text, 'unclear')}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-400"
                  >
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    Unclear
                  </button>
                  <button
                    type="button"
                    aria-label="Dismiss selection toolbar"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setFloatingSel(null)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              )}

              <div
                data-testid="source-evidence-map"
                onMouseUp={captureBrowserSelection}
                onKeyUp={captureBrowserSelection}
                className="whitespace-pre-wrap rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-[16px] leading-[1.9] text-slate-900 selection:bg-blue-100 dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100 dark:selection:bg-blue-500/35"
              >
                {initialSegments.map((seg, i) => {
                  if (seg.kind === 'plain') {
                    return <span key={`${seg.start}-${i}`}>{seg.text}</span>;
                  }
                  const isActive =
                    (activeItemId && seg.itemIds.includes(activeItemId)) ||
                    (activeConflictId && seg.conflictIds.includes(activeConflictId));
                  const kindLabel =
                    seg.kind === 'confirmed'
                      ? 'Confirmed'
                      : seg.kind === 'conflict'
                        ? 'Conflict'
                        : 'Unclear';
                  return (
                    <button
                      key={`${seg.start}-${i}`}
                      type="button"
                      onClick={() => {
                        if (seg.conflictIds.length > 0) {
                          onSelectConflict(seg.conflictIds[0]);
                        } else if (seg.itemIds.length > 0) {
                          onSelectItem(seg.itemIds[0]);
                        }
                      }}
                      onMouseEnter={() =>
                        setHoveredInfo({
                          label: kindLabel,
                          span: `chars ${seg.start}–${seg.end}`,
                          kind: seg.kind,
                        })
                      }
                      onMouseLeave={() => setHoveredInfo(null)}
                      onFocus={() =>
                        setHoveredInfo({
                          label: kindLabel,
                          span: `chars ${seg.start}–${seg.end}`,
                          kind: seg.kind,
                        })
                      }
                      onBlur={() => setHoveredInfo(null)}
                      className={`proof-mark inline font-normal text-left proof-mark-${seg.kind} ${
                        isActive ? 'proof-mark-active' : ''
                      }`}
                    >
                      {seg.text}
                    </button>
                  );
                })}
              </div>
            </div>

            {replyText && replySegments.length > 0 && (
              <div className="border-t border-slate-200/80 pt-4 dark:border-slate-800">
                <p className="mb-2 text-xs font-medium text-blue-700 dark:text-slate-300">
                  Reply · v{versionNumber}
                </p>
                <div className="whitespace-pre-wrap rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-[15px] leading-[1.85] text-slate-900 dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100">
                  {replySegments.map((seg, i) => {
                    if (seg.kind === 'plain') {
                      return <span key={`r-${seg.start}-${i}`}>{seg.text}</span>;
                    }
                    const isActive =
                      (activeItemId && seg.itemIds.includes(activeItemId)) ||
                      (activeConflictId && seg.conflictIds.includes(activeConflictId));
                    return (
                      <button
                        key={`r-${seg.start}-${i}`}
                        type="button"
                        onClick={() => {
                          if (seg.conflictIds.length > 0) {
                            onSelectConflict(seg.conflictIds[0]);
                          } else if (seg.itemIds.length > 0) {
                            onSelectItem(seg.itemIds[0]);
                          }
                        }}
                        className={`proof-mark inline font-normal text-left proof-mark-${seg.kind} ${
                          isActive ? 'proof-mark-active' : ''
                        }`}
                      >
                        {seg.text}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Minimal Color Legend + Dynamic Hover Readout */}
            <div className="flex min-h-[20px] flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-3.5 rounded-xs border-b-2 border-teal-600 bg-emerald-500/20" />
                  Confirmed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-3.5 rounded-xs border-b-2 border-amber-500 bg-amber-500/25" />
                  Unclear
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-3.5 rounded-xs border-b-2 border-dotted border-violet-500 bg-violet-500/20" />
                  Conflict
                </span>
              </div>
              {hoveredInfo && (
                <span
                  className={`font-mono text-[11px] font-medium tabular-nums ${
                    hoveredInfo.kind === 'confirmed'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : hoveredInfo.kind === 'conflict'
                        ? 'text-violet-700 dark:text-violet-400'
                        : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {hoveredInfo.label} · {hoveredInfo.span}
                </span>
              )}
            </div>

            {/* Direct utility drawers */}
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
              <button
                type="button"
                aria-expanded={showPinDrawer}
                onClick={() => {
                  setShowPinDrawer((p) => !p);
                  setShowFollowUp(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  showPinDrawer
                    ? 'border-blue-600 bg-slate-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-500 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-blue-500'
                }`}
              >
                <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                Pin Quote
              </button>
              <button
                type="button"
                aria-expanded={showFollowUp}
                onClick={() => {
                  setShowFollowUp((p) => !p);
                  setShowPinDrawer(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  showFollowUp
                    ? 'border-violet-500 bg-indigo-50 text-indigo-800 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-200'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-400 hover:text-indigo-800 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-indigo-400'
                }`}
              >
                <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                Quick Reply
              </button>
            </div>

            {/* Pin Quote Drawer */}
            {showPinDrawer && (
              <form
                onSubmit={handlePinSubmit}
                className="pop-in space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-700 dark:bg-slate-900/60"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    Pin quote
                  </span>
                  {pinPhrase.trim() && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        pinSpanPreview
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {pinSpanPreview
                        ? `Matched ${pinSpanPreview.start}–${pinSpanPreview.end}`
                        : 'No exact match'}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  aria-label="Phrase to pin from source"
                  value={pinPhrase}
                  onChange={(e) => setPinPhrase(e.target.value)}
                  placeholder='Exact quote, e.g. "menu"'
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    aria-label="Brief label for pinned quote"
                    value={pinTitle}
                    onChange={(e) => setPinTitle(e.target.value)}
                    placeholder="Label"
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100"
                  />
                  <select
                    aria-label="Target bucket for pinned quote"
                    value={pinBucket}
                    onChange={(e) => setPinBucket(e.target.value as 'confirmed' | 'unclear')}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100"
                  >
                    <option value="confirmed">Confirmed</option>
                    <option value="unclear">Unclear</option>
                  </select>
                </div>
                {pinError && <p className="text-xs text-rose-600 dark:text-rose-400">{pinError}</p>}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPinDrawer(false)}
                    className="rounded-md px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:text-white"
                  >
                    Pin
                  </button>
                </div>
              </form>
            )}

            {/* Quick Reply Drawer */}
            {showFollowUp && (
              <form
                onSubmit={handleFollowUpSubmit}
                className="pop-in space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 dark:border-indigo-800/70 dark:bg-indigo-950/25"
              >
                <label
                  htmlFor="quick-followup-input"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  Merge into v{versionNumber + 1}
                </label>
                <textarea
                  id="quick-followup-input"
                  rows={3}
                  value={followUpText}
                  onChange={(e) => setFollowUpText(e.target.value)}
                  placeholder="e.g. 5 pages by March 15. Budget is $3,000."
                  className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-500 focus:outline-none dark:border-indigo-900 dark:bg-[#0D1320] dark:text-slate-100"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFollowUp(false)}
                    className="rounded-md px-2.5 py-1 text-xs text-slate-600 hover:bg-indigo-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!followUpText.trim()}
                    className="rounded-md bg-violet-600 px-3 py-1 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50 dark:bg-violet-500 dark:text-white"
                  >
                    Save v{versionNumber + 1}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Error banner */}
      {errorMessage && (
        <div
          role="alert"
          className="mx-5 mb-3 flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onDismissError}
            className="shrink-0 font-medium underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Clean Action Footer */}
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200/80 bg-slate-50/70 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900/70">
        <button
          type="button"
          disabled={isExtracting}
          onClick={() => {
            onExtractRules();
            setMode('inspect');
          }}
          className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-blue-500 hover:bg-slate-50 hover:text-blue-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500"
        >
          Rule Engine
        </button>
        <button
          type="button"
          disabled={isExtracting}
          onClick={() => {
            onExtractGemini();
            setMode('inspect');
          }}
          className="sky-cta whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          {isExtracting ? 'Analyzing…' : 'Extract with Gemini'}
        </button>
      </div>
    </section>
  );
}
