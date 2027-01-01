import { useId } from 'react';
import type { ReadinessBreakdown } from '../core/studioData';

interface ProjectReadinessGaugeProps {
  readiness: ReadinessBreakdown;
}

export function ProjectReadinessGauge({ readiness }: ProjectReadinessGaugeProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `rg-${uid}`;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (readiness.overall / 100) * circumference;

  const metrics = [
    { label: 'Feature completeness', value: readiness.featureCompleteness, color: '#00D9F5' },
    { label: 'Deadline completeness', value: readiness.deadlineCompleteness, color: '#FBBF24' },
    { label: 'Deliverables', value: readiness.deliverables, color: '#34D399' },
    { label: 'Responsibilities', value: readiness.responsibilities, color: '#A855F7' },
    { label: 'Acceptance criteria', value: readiness.acceptanceCriteria, color: '#FB7185' },
  ];

  return (
    <section className="cs-glass rounded-2xl p-6">
      <h2 className="font-display mb-5 text-base font-semibold text-[var(--text-primary)]">
        Project Readiness
      </h2>

      <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
        {/* Futuristic Circular Gauge */}
        <div className="flex justify-center md:col-span-4">
          <div className="relative h-44 w-44">
            <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" role="img" aria-label={`Project readiness ${readiness.overall}%`}>
              <defs>
                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00D9F5" />
                  <stop offset="50%" stopColor="#6366F1" />
                  <stop offset="100%" stopColor="#A855F7" />
                </linearGradient>
              </defs>

              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="rgba(148,163,184,0.18)"
                strokeWidth="12"
              />
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{
                  transition: 'stroke-dashoffset 650ms cubic-bezier(0.16, 1, 0.3, 1)',
                  filter: 'drop-shadow(0 0 8px rgba(0, 217, 245, 0.55))',
                }}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-4xl font-bold tabular-nums text-[var(--text-primary)]">
                {readiness.overall}%
              </span>
              <span className="font-mono text-[10px] font-medium uppercase text-[var(--accent-cyan)]">
                Ready
              </span>
            </div>
          </div>
        </div>

        {/* Glowing Metric Bars */}
        <div className="space-y-3.5 md:col-span-8">
          {metrics.map((m) => (
            <div key={m.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">{m.label}</span>
                <span className="font-mono font-semibold tabular-nums" style={{ color: m.color }}>
                  {m.value}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-500/20">
                <div
                  className="cs-progress-glow h-full rounded-full"
                  style={{
                    width: `${m.value}%`,
                    backgroundColor: m.color,
                    boxShadow: `0 0 12px ${m.color}`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
