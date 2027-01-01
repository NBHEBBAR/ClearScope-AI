import { ArrowUpRight } from 'lucide-react';
import { SAMPLE_BRIEFS, SampleBrief } from '../core/samples';

interface SamplesLibraryViewProps {
  onLoadSample: (sample: SampleBrief) => void;
}

export function SamplesLibraryView({ onLoadSample }: SamplesLibraryViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Sample Briefs
        </h1>
        <p className="text-xs font-medium text-blue-700 tabular-nums dark:text-slate-300">
          {SAMPLE_BRIEFS.length} test scenarios
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {SAMPLE_BRIEFS.map((sample) => (
          <article
            key={sample.id}
            className="studio-panel interactive-card flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 hover:border-blue-500 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-blue-600/70"
          >
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-blue-700 dark:text-slate-300">
                  {sample.category}
                </span>
                <span aria-hidden="true"> · </span>
                <span>{sample.clientName}</span>
                <span aria-hidden="true"> · </span>
                <span>{sample.tags.join(', ')}</span>
              </p>

              <h2 className="font-display mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                {sample.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {sample.description}
              </p>

              <blockquote className="mt-4 whitespace-pre-wrap rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0D1320] dark:text-slate-300">
                {sample.sourceText}
              </blockquote>
            </div>

            <div className="mt-5 flex items-center justify-end">
              <button
                type="button"
                onClick={() => onLoadSample(sample)}
                className="sky-cta inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold text-white"
              >
                Load Brief
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
