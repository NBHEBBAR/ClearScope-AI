import type { CategoryMetric } from '../core/engine';
import type { ItemCategory } from '../core/types';

interface CategoryCoveragePanelProps {
  categories: CategoryMetric[];
  activeCategory: ItemCategory | null;
  onSelectCategory: (category: ItemCategory | null) => void;
}

export function CategoryCoveragePanel({
  categories,
  activeCategory,
  onSelectCategory,
}: CategoryCoveragePanelProps) {
  if (categories.length === 0) return null;

  return (
    <section
      aria-label="Category coverage breakdown"
      className="studio-panel rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          Categories
        </h2>
        {activeCategory ? (
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            className="text-xs font-medium text-blue-700 hover:underline dark:text-slate-300"
          >
            Show all
          </button>
        ) : (
          <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
            {categories.length} groups
          </span>
        )}
      </div>

      <ul className="space-y-1.5">
        {categories.map((cat) => {
          const confirmedPct = (cat.confirmed / cat.total) * 100;
          const unclearPct = (cat.unclear / cat.total) * 100;
          const missingPct = (cat.missing / cat.total) * 100;
          const isActive = activeCategory === cat.category;

          return (
            <li key={cat.category}>
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectCategory(isActive ? null : cat.category)}
                className={`w-full space-y-1.5 rounded-xl border px-3 py-2 text-left transition-all ${
                  isActive
                    ? 'border-blue-600 bg-blue-50 dark:border-blue-500 dark:bg-blue-950/40'
                    : 'border-transparent hover:border-slate-200 hover:bg-slate-50/70 dark:hover:border-slate-700 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`font-medium ${
                      isActive
                        ? 'text-blue-700 dark:text-blue-300'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {cat.label}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    {cat.confirmed}/{cat.total}
                  </span>
                </div>
                <div
                  className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                  aria-label={`${cat.label}: ${cat.confirmed} confirmed, ${cat.unclear} unclear, ${cat.missing} missing`}
                >
                  {cat.confirmed > 0 && (
                    <div
                      className="progress-fill h-full bg-emerald-500"
                      style={{ width: `${confirmedPct}%` }}
                    />
                  )}
                  {cat.unclear > 0 && (
                    <div
                      className="progress-fill h-full bg-amber-400"
                      style={{ width: `${unclearPct}%` }}
                    />
                  )}
                  {cat.missing > 0 && (
                    <div
                      className="progress-fill h-full bg-rose-500"
                      style={{ width: `${missingPct}%` }}
                    />
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
