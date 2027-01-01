import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Scale,
  Plus,
  Trash2,
  Check,
  ArrowDown,
  ArrowUp,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Edit3,
  ShieldCheck,
  Search,
  Compass,
  X,
} from 'lucide-react';
import type { BriefItem, BucketKind, ConflictEntry, ItemCategory } from '../core/types';

interface BriefBucketPanelProps {
  items: BriefItem[];
  conflicts: ConflictEntry[];
  filter: 'all' | 'confirmed' | 'unclear' | 'missing' | 'conflicts';
  categoryFilter: ItemCategory | null;
  onChangeFilter: (filter: 'all' | 'confirmed' | 'unclear' | 'missing' | 'conflicts') => void;
  onClearCategoryFilter: () => void;
  activeItemId: string | null;
  activeConflictId: string | null;
  onSelectItem: (itemId: string | null) => void;
  onSelectConflict: (conflictId: string | null) => void;
  onJumpToSource: () => void;
  onUpdateItem: (itemId: string, patch: Partial<BriefItem>) => void;
  onDeleteItem: (itemId: string) => void;
  onAddItem: (item: {
    title: string;
    detail: string;
    bucket: BucketKind;
    category: ItemCategory;
    quote?: string;
    question?: string;
  }) => void;
  onToggleConflictResolved: (conflictId: string) => void;
  onCheckAllConfirmed: () => void;
}

type BucketFilter = 'all' | 'confirmed' | 'unclear' | 'missing' | 'conflicts';

const BUCKET_META: Record<
  BucketKind,
  {
    label: string;
    icon: typeof CheckCircle2;
    textClass: string;
    subtleBg: string;
    borderClass: string;
  }
> = {
  confirmed: {
    label: 'Confirmed',
    icon: CheckCircle2,
    textClass: 'text-emerald-700 dark:text-emerald-400',
    subtleBg: 'bg-teal-50/55 dark:bg-teal-950/20',
    borderClass: 'border-teal-200/80 dark:border-teal-900/60',
  },
  unclear: {
    label: 'Unclear',
    icon: AlertTriangle,
    textClass: 'text-amber-700 dark:text-amber-300',
    subtleBg: 'bg-amber-50/55 dark:bg-amber-950/20',
    borderClass: 'border-amber-200/80 dark:border-amber-900/60',
  },
  missing: {
    label: 'Missing',
    icon: HelpCircle,
    textClass: 'text-rose-700 dark:text-rose-300',
    subtleBg: 'bg-rose-50/55 dark:bg-rose-950/20',
    borderClass: 'border-rose-200/80 dark:border-rose-900/60',
  },
};

const CATEGORY_NAME: Record<ItemCategory, string> = {
  deliverable: 'Deliverables',
  feature: 'Features',
  constraint: 'Constraints',
  timeline: 'Timeline',
  responsibility: 'Responsibilities',
  style: 'Visual Style',
  budget: 'Budget',
  acceptance: 'Sign-off Criteria',
};

export function BriefBucketPanel({
  items,
  conflicts,
  filter,
  categoryFilter,
  onChangeFilter,
  onClearCategoryFilter,
  activeItemId,
  activeConflictId,
  onSelectItem,
  onSelectConflict,
  onJumpToSource,
  onUpdateItem,
  onDeleteItem,
  onAddItem,
  onToggleConflictResolved,
  onCheckAllConfirmed,
}: BriefBucketPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedContextIds, setExpandedContextIds] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{ title: string; detail: string; question: string }>({
    title: '',
    detail: '',
    question: '',
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState<{
    title: string;
    detail: string;
    bucket: BucketKind;
    category: ItemCategory;
    quote: string;
    question: string;
  }>({
    title: '',
    detail: '',
    bucket: 'missing',
    category: 'feature',
    quote: '',
    question: '',
  });
  const [addError, setAddError] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return items.filter((i) => {
      if (categoryFilter && i.category !== categoryFilter) return false;
      if (!normalizedQuery) return true;
      return (
        i.title.toLowerCase().includes(normalizedQuery) ||
        i.detail.toLowerCase().includes(normalizedQuery) ||
        (i.quote?.toLowerCase().includes(normalizedQuery) ?? false) ||
        i.category.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [items, categoryFilter, normalizedQuery]);

  const filteredConflicts = useMemo(() => {
    if (categoryFilter) return [];
    if (!normalizedQuery) return conflicts;
    return conflicts.filter(
      (c) =>
        c.summary.toLowerCase().includes(normalizedQuery) ||
        c.statementA.quote.toLowerCase().includes(normalizedQuery) ||
        c.statementB.quote.toLowerCase().includes(normalizedQuery)
    );
  }, [conflicts, categoryFilter, normalizedQuery]);

  const confirmed = filteredItems.filter((i) => i.bucket === 'confirmed');
  const unclear = filteredItems.filter((i) => i.bucket === 'unclear');
  const missing = filteredItems.filter((i) => i.bucket === 'missing');
  const openConflicts = filteredConflicts.filter((c) => !c.resolved);

  const allConfirmed = items.filter((i) => i.bucket === 'confirmed');
  const allUnclear = items.filter((i) => i.bucket === 'unclear');
  const allMissing = items.filter((i) => i.bucket === 'missing');
  const allOpenConflicts = conflicts.filter((c) => !c.resolved);

  const handleNextOpen = () => {
    if (allOpenConflicts.length > 0) {
      const idx = allOpenConflicts.findIndex((c) => c.id === activeConflictId);
      const next = allOpenConflicts[(idx + 1) % allOpenConflicts.length];
      onChangeFilter('all');
      onClearCategoryFilter();
      onSelectConflict(next.id);
      return;
    }
    const openItems = [...allUnclear, ...allMissing];
    if (openItems.length === 0) return;
    const idx = openItems.findIndex((i) => i.id === activeItemId);
    const next = openItems[(idx + 1) % openItems.length];
    onChangeFilter('all');
    onClearCategoryFilter();
    onSelectItem(next.id);
  };

  const toggleContext = (id: string) => {
    setExpandedContextIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const startEdit = (item: BriefItem) => {
    setEditingId(item.id);
    setEditDraft({
      title: item.title,
      detail: item.detail,
      question: item.question || '',
    });
  };

  const saveEdit = (itemId: string) => {
    if (!editDraft.title.trim()) return;
    onUpdateItem(itemId, {
      title: editDraft.title.trim(),
      detail: editDraft.detail.trim(),
      question: editDraft.question.trim() || undefined,
    });
    setEditingId(null);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.title.trim()) {
      setAddError('Enter a short title for this item.');
      return;
    }
    setAddError(null);
    onAddItem({
      title: newItem.title.trim(),
      detail: newItem.detail.trim() || 'Added manually during brief review.',
      bucket: newItem.bucket,
      category: newItem.category,
      quote: newItem.quote.trim() || undefined,
      question: newItem.question.trim() || undefined,
    });
    setNewItem({
      title: '',
      detail: '',
      bucket: 'missing',
      category: 'feature',
      quote: '',
      question: '',
    });
    setShowAddForm(false);
  };

  const showConflictsSection =
    (filter === 'all' || filter === 'conflicts') && filteredConflicts.length > 0;
  const visibleBuckets: BucketKind[] =
    filter === 'all'
      ? ['confirmed', 'unclear', 'missing']
      : filter === 'conflicts'
        ? []
        : [filter];

  const totalOpenCount = allOpenConflicts.length + allUnclear.length + allMissing.length;

  return (
    <section
      aria-label="Structured brief buckets"
      className="studio-panel flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]"
    >
      {/* Header & quick actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Verified Brief
          </h2>
          {categoryFilter && (
            <button
              type="button"
              onClick={onClearCategoryFilter}
              className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-blue-700 hover:bg-slate-200 dark:bg-blue-900/40 dark:text-blue-300"
            >
              {CATEGORY_NAME[categoryFilter]}
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {totalOpenCount > 0 && (
            <button
              type="button"
              onClick={handleNextOpen}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:border-blue-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Next Open
            </button>
          )}
          {allConfirmed.some((i) => !i.checked) && (
            <button
              type="button"
              onClick={onCheckAllConfirmed}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-teal-300 bg-teal-50/70 px-3 py-1.5 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-100 dark:border-teal-800/80 dark:bg-teal-950/35 dark:text-emerald-400 dark:hover:bg-teal-950/60"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Check All
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-500 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-blue-500"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Item
          </button>
        </div>
      </div>

      {/* Filter segmented bar + instant search */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-5 py-2.5 dark:border-slate-800">
        <div className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'all', label: `All (${items.length + allOpenConflicts.length})` },
              { id: 'confirmed', label: `Confirmed (${allConfirmed.length})` },
              { id: 'unclear', label: `Unclear (${allUnclear.length})` },
              { id: 'missing', label: `Missing (${allMissing.length})` },
              ...(conflicts.length > 0
                ? [{ id: 'conflicts', label: `Conflicts (${conflicts.length})` }]
                : []),
            ] as Array<{ id: BucketFilter; label: string }>
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeFilter(tab.id)}
                className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                  active
                    ? 'bg-blue-600 text-white dark:bg-blue-500 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-300'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-48">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filter brief items"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter items…"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1 pl-8 pr-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100"
          />
        </div>
      </div>

      {/* Inline Add Item form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="pop-in space-y-3 border-b border-slate-200/80 bg-slate-50/80 px-5 py-4 dark:border-slate-800 dark:bg-slate-900/60"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-item-title"
                className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Title
              </label>
              <input
                id="new-item-title"
                type="text"
                value={newItem.title}
                onChange={(e) => setNewItem((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Accessibility audit"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="new-item-bucket"
                  className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Bucket
                </label>
                <select
                  id="new-item-bucket"
                  value={newItem.bucket}
                  onChange={(e) =>
                    setNewItem((p) => ({ ...p, bucket: e.target.value as BucketKind }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100"
                >
                  <option value="confirmed">Confirmed</option>
                  <option value="unclear">Unclear</option>
                  <option value="missing">Missing</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="new-item-category"
                  className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Category
                </label>
                <select
                  id="new-item-category"
                  value={newItem.category}
                  onChange={(e) =>
                    setNewItem((p) => ({ ...p, category: e.target.value as ItemCategory }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100"
                >
                  <option value="deliverable">Deliverable</option>
                  <option value="feature">Feature</option>
                  <option value="constraint">Constraint</option>
                  <option value="timeline">Timeline</option>
                  <option value="responsibility">Responsibility</option>
                  <option value="style">Style</option>
                  <option value="budget">Budget</option>
                  <option value="acceptance">Acceptance</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-item-detail"
                className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Detail
              </label>
              <input
                id="new-item-detail"
                type="text"
                value={newItem.detail}
                onChange={(e) => setNewItem((p) => ({ ...p, detail: e.target.value }))}
                placeholder="Short factual note"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="new-item-quote"
                className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                {newItem.bucket === 'confirmed' ? 'Verbatim quote' : 'Open question'}
              </label>
              <input
                id="new-item-quote"
                type="text"
                value={newItem.bucket === 'confirmed' ? newItem.quote : newItem.question}
                onChange={(e) =>
                  setNewItem((p) =>
                    p.bucket === 'confirmed'
                      ? { ...p, quote: e.target.value }
                      : { ...p, question: e.target.value }
                  )
                }
                placeholder={
                  newItem.bucket === 'confirmed' ? 'Exact phrase from source' : 'Question for client'
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-100"
              />
            </div>
          </div>

          {addError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{addError}</p>}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setAddError(null);
              }}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:text-white"
            >
              Save Item
            </button>
          </div>
        </form>
      )}

      {/* Content */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {/* Conflicts Section */}
        {showConflictsSection && (
          <div className="px-5 py-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-violet-700 dark:text-violet-400">
              <Scale className="h-4 w-4" aria-hidden="true" />
              <span>Conflicts ({openConflicts.length} open)</span>
            </div>
            <div className="space-y-2.5">
              {filteredConflicts.map((conflict) => {
                const active = activeConflictId === conflict.id;
                return (
                  <div
                    key={conflict.id}
                    id={`conflict-card-${conflict.id}`}
                    onClick={() => onSelectConflict(active ? null : conflict.id)}
                    className={`rounded-xl border p-3.5 transition-colors cursor-pointer ${
                      conflict.resolved
                        ? 'border-slate-200 bg-slate-50/70 opacity-75 dark:border-slate-800 dark:bg-slate-900/40'
                        : active
                          ? 'border-violet-500 bg-violet-50 dark:border-indigo-400 dark:bg-indigo-950/35 focus-flash'
                          : 'border-indigo-200 bg-indigo-50/50 hover:border-indigo-300 dark:border-indigo-900/70 dark:bg-indigo-950/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {conflict.summary}
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleConflictResolved(conflict.id);
                        }}
                        className="shrink-0 whitespace-nowrap rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-medium text-indigo-800 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-200"
                      >
                        {conflict.resolved ? 'Reopen' : 'Mark Resolved'}
                      </button>
                    </div>

                    <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                      <div className="rounded-lg bg-white/90 px-2.5 py-2 dark:bg-slate-900/70">
                        <span className="text-slate-500 dark:text-slate-400">
                          {conflict.statementA.label}:{' '}
                        </span>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          “{conflict.statementA.quote}”
                        </span>
                      </div>
                      <div className="rounded-lg bg-white/90 px-2.5 py-2 dark:bg-slate-900/70">
                        <span className="text-slate-500 dark:text-slate-400">
                          {conflict.statementB.label}:{' '}
                        </span>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          “{conflict.statementB.quote}”
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 text-xs text-slate-700 dark:text-slate-300">
                      {conflict.question}
                    </p>
                    {conflict.resolutionNote && (
                      <p className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                        {conflict.resolutionNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Buckets */}
        {visibleBuckets.map((bucket) => {
          const meta = BUCKET_META[bucket];
          const Icon = meta.icon;
          const bucketItems =
            bucket === 'confirmed' ? confirmed : bucket === 'unclear' ? unclear : missing;

          return (
            <div key={bucket} className="px-5 py-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className={`flex items-center gap-2 text-xs font-semibold ${meta.textClass}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {meta.label} ({bucketItems.length})
                  </span>
                </div>
                {bucket === 'confirmed' && bucketItems.length > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    {bucketItems.filter((i) => i.quoteStatus === 'verified').length}/{bucketItems.length} verified
                  </span>
                )}
              </div>

              {bucketItems.length === 0 ? (
                <p className="py-1.5 text-xs text-slate-400 dark:text-slate-500">
                  {normalizedQuery || categoryFilter ? 'No matching items.' : `No ${bucket} items.`}
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {bucketItems.map((item) => {
                    const isActive = activeItemId === item.id;
                    const isEditing = editingId === item.id;
                    const isExpanded = Boolean(expandedContextIds[item.id]);

                    return (
                      <li
                        key={item.id}
                        id={`brief-item-${item.id}`}
                        className={`interactive-card rounded-xl border transition-colors ${
                          isActive
                            ? 'border-blue-600 bg-blue-50/80 dark:border-blue-500 dark:bg-blue-950/35 focus-flash'
                            : `${meta.borderClass} ${meta.subtleBg}`
                        }`}
                      >
                        {isEditing ? (
                          <div className="space-y-2.5 p-3.5">
                            <input
                              type="text"
                              aria-label="Edit item title"
                              value={editDraft.title}
                              onChange={(e) =>
                                setEditDraft((p) => ({ ...p, title: e.target.value }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-[#0D1320] dark:text-slate-100"
                            />
                            <textarea
                              aria-label="Edit item detail"
                              rows={2}
                              value={editDraft.detail}
                              onChange={(e) =>
                                setEditDraft((p) => ({ ...p, detail: e.target.value }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#0D1320] dark:text-slate-200"
                            />
                            {item.bucket !== 'confirmed' && (
                              <input
                                type="text"
                                aria-label="Edit clarification question"
                                placeholder="Open question"
                                value={editDraft.question}
                                onChange={(e) =>
                                  setEditDraft((p) => ({ ...p, question: e.target.value }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#0D1320] dark:text-slate-200"
                              />
                            )}
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="rounded-md px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => saveEdit(item.id)}
                                className="rounded-md bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:text-white"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="p-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex min-w-0 items-start gap-2.5">
                                {bucket === 'confirmed' && (
                                  <input
                                    type="checkbox"
                                    checked={Boolean(item.checked)}
                                    onChange={() =>
                                      onUpdateItem(item.id, { checked: !item.checked })
                                    }
                                    aria-label={`Mark "${item.title}" complete`}
                                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-teal-600"
                                  />
                                )}
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => onSelectItem(isActive ? null : item.id)}
                                    className={`text-left text-sm font-semibold transition-colors hover:text-blue-700 dark:hover:text-slate-300 ${
                                      item.checked
                                        ? 'text-slate-500 line-through dark:text-slate-400'
                                        : 'text-slate-900 dark:text-slate-100'
                                    }`}
                                  >
                                    {item.title}
                                  </button>
                                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                    <span className="capitalize">{item.category}</span>
                                    <span aria-hidden="true"> · </span>
                                    <span>{item.originLabel || 'Original request'}</span>
                                    {item.quoteStatus === 'verified' &&
                                      typeof item.quoteStart === 'number' && (
                                        <>
                                          <span aria-hidden="true"> · </span>
                                          <span className="font-mono tabular-nums">
                                            {item.quoteStart}–{item.quoteEnd}
                                          </span>
                                        </>
                                      )}
                                  </p>
                                </div>
                              </div>

                              {/* Item actions */}
                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  aria-label={`Edit "${item.title}"`}
                                  onClick={() => startEdit(item)}
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-blue-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-300"
                                >
                                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete "${item.title}"`}
                                  onClick={() => onDeleteItem(item.id)}
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-rose-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            <p className="mt-2 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
                              {item.detail}
                            </p>

                            {/* Quote provenance line */}
                            {item.quote && (
                              <p className="mt-2 text-xs text-slate-700 dark:text-slate-300">
                                <span className="text-slate-500 dark:text-slate-400">
                                  {item.quoteStatus === 'verified' ? 'Quote: ' : 'Unmatched: '}
                                </span>
                                <span className="font-medium">“{item.quote}”</span>
                              </p>
                            )}

                            {/* Auto-demoted warning */}
                            {item.autoDemoted && (
                              <p className="mt-1.5 text-xs font-medium text-rose-700 dark:text-rose-400">
                                Auto-demoted: quote not found verbatim.
                              </p>
                            )}

                            {/* Negation guard warning */}
                            {item.negationWarning && (
                              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                                <span>
                                  Negation detected:{' '}
                                  <span className="font-mono font-semibold">
                                    {item.negationTerms?.join(', ')}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateItem(item.id, {
                                      approved: true,
                                      negationWarning: false,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-amber-700"
                                >
                                  <Check className="h-3 w-3" aria-hidden="true" />
                                  Approve
                                </button>
                              </div>
                            )}

                            {/* Open question */}
                            {item.question && bucket !== 'confirmed' && (
                              <p className="mt-2 text-xs text-slate-800 dark:text-slate-200">
                                <span className="font-medium text-blue-700 dark:text-slate-300">
                                  Question:{' '}
                                </span>
                                {item.question}
                              </p>
                            )}

                            {/* Footer controls */}
                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-3">
                                {item.contextSentence && (
                                  <button
                                    type="button"
                                    aria-expanded={isExpanded}
                                    onClick={() => toggleContext(item.id)}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-blue-700 dark:text-slate-400 dark:hover:text-slate-300"
                                  >
                                    {isExpanded ? (
                                      <ChevronUp className="h-3 w-3" aria-hidden="true" />
                                    ) : (
                                      <ChevronDown className="h-3 w-3" aria-hidden="true" />
                                    )}
                                    Context
                                  </button>
                                )}
                                {isActive && item.quoteStatus === 'verified' && (
                                  <button
                                    type="button"
                                    onClick={onJumpToSource}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:underline dark:text-slate-300"
                                  >
                                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                                    Show in message
                                  </button>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                {bucket !== 'confirmed' && item.quoteStatus === 'verified' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateItem(item.id, {
                                        bucket: 'confirmed',
                                        approved: true,
                                        negationWarning: false,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                                  >
                                    <ArrowUp className="h-3 w-3" aria-hidden="true" />
                                    Confirm
                                  </button>
                                )}
                                {bucket === 'confirmed' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateItem(item.id, {
                                        bucket: 'unclear',
                                        approved: false,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 hover:underline dark:text-amber-300"
                                  >
                                    <ArrowDown className="h-3 w-3" aria-hidden="true" />
                                    Flag Unclear
                                  </button>
                                )}
                              </div>
                            </div>

                            {isExpanded && item.contextSentence && (
                              <div className="mt-2 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-300">
                                “{item.contextSentence}”
                              </div>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}

        {items.length === 0 && conflicts.length === 0 && (
          <div className="px-5 py-14 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No items yet
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
