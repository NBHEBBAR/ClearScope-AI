import { Sparkles, CheckCircle2, AlertTriangle, HelpCircle, Zap } from 'lucide-react';

interface HolographicScannerProps {
  mode?: 'hero' | 'scanning';
  progress?: number;
  activeStage?: string;
  highlightedCount?: number;
}

const PARTICLES = [
  { left: '8%', top: '18%', delay: '0s', size: 4, color: '#00D9F5' },
  { left: '88%', top: '14%', delay: '0.8s', size: 5, color: '#A855F7' },
  { left: '16%', top: '78%', delay: '1.4s', size: 3, color: '#34D399' },
  { left: '84%', top: '72%', delay: '0.4s', size: 4, color: '#00D9F5' },
  { left: '52%', top: '6%', delay: '2s', size: 3, color: '#A855F7' },
  { left: '92%', top: '45%', delay: '1.2s', size: 3, color: '#FBBF24' },
];

export function HolographicScanner({
  mode = 'hero',
  progress = 68,
  activeStage = 'Mapping clauses and detecting contradictions...',
  highlightedCount = 4,
}: HolographicScannerProps) {
  return (
    <div className="relative mx-auto w-full max-w-[540px] select-none">
      {/* Ambient glowing halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-2 rounded-[2rem] opacity-55 blur-3xl sm:-inset-6"
        style={{
          background:
            'radial-gradient(circle at 25% 30%, rgba(0,217,245,0.28), transparent 55%), radial-gradient(circle at 75% 70%, rgba(168,85,247,0.28), transparent 55%)',
        }}
      />

      {/* Floating particles */}
      {PARTICLES.map((p, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="cs-particle pointer-events-none absolute rounded-full"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            boxShadow: `0 0 10px ${p.color}`,
            animationDelay: p.delay,
          }}
        />
      ))}

      {/* Main holographic document container */}
      <div className="cs-glass cs-float-slow relative overflow-hidden rounded-2xl border border-[#00D9F5]/35 p-5 sm:p-6">
        {/* Corner telemetry frame ticks */}
        <span aria-hidden="true" className="absolute top-3 left-3 h-3 w-3 border-t-2 border-l-2 border-[#00D9F5]" />
        <span aria-hidden="true" className="absolute top-3 right-3 h-3 w-3 border-t-2 border-r-2 border-[#A855F7]" />
        <span aria-hidden="true" className="absolute bottom-3 left-3 h-3 w-3 border-b-2 border-l-2 border-[#A855F7]" />
        <span aria-hidden="true" className="absolute right-3 bottom-3 h-3 w-3 border-r-2 border-b-2 border-[#00D9F5]" />

        {/* Header bar */}
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-500/20 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#00D9F5]/20 to-[#A855F7]/25 ring-1 ring-[#00D9F5]/40">
              <span className="cs-pulse-ring absolute inset-0 rounded-lg border border-[#00D9F5]/50" />
              <Sparkles className="h-4 w-4 text-[#00D9F5]" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-[11px] font-medium text-[#00D9F5]">
                {mode === 'scanning' ? 'ANALYZING_REQUEST.DOC' : 'CLIENT_REQUEST_V2.DOC'}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {mode === 'scanning' ? activeStage : '4 requirement categories detected'}
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#A855F7]">
            {Math.round(progress)}%
          </span>
        </div>

        {/* Simulated glowing document lines with laser sweep */}
        <div className="relative space-y-3 rounded-xl border border-slate-500/20 bg-[var(--bg-input)] p-4">
          {/* Moving laser scanning beam */}
          <div
            aria-hidden="true"
            className="cs-laser pointer-events-none absolute inset-x-0 z-10 h-[2px]"
            style={{
              background: 'linear-gradient(90deg, transparent 0%, #00D9F5 20%, #ffffff 50%, #A855F7 80%, transparent 100%)',
              boxShadow: '0 0 18px 4px rgba(0,217,245,0.55), 0 0 32px 6px rgba(168,85,247,0.35)',
            }}
          />

          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Launch an{' '}
            <span className="rounded bg-[#34D399]/20 px-1.5 py-0.5 font-medium text-[#34D399] ring-1 ring-[#34D399]/35">
              analytics dashboard
            </span>{' '}
            with{' '}
            <span className="rounded bg-[#34D399]/20 px-1.5 py-0.5 font-medium text-[#34D399] ring-1 ring-[#34D399]/35">
              role-based access
            </span>{' '}
            and deliver it{' '}
            <span className="rounded bg-[#FBBF24]/20 px-1.5 py-0.5 font-medium text-[#FBBF24] ring-1 ring-[#FBBF24]/35">
              ahead of Q3
            </span>
            .
          </p>

          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Exclude{' '}
            <span className="rounded bg-[#A855F7]/25 px-1.5 py-0.5 font-medium text-[#C084FC] ring-1 ring-[#A855F7]/45">
              online payments
            </span>{' '}
            in phase one, while supporting{' '}
            <span className="rounded bg-[#A855F7]/25 px-1.5 py-0.5 font-medium text-[#C084FC] ring-1 ring-[#A855F7]/45">
              instant card checkout
            </span>
            .
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="h-2 rounded-full bg-slate-500/20" />
            <div className="h-2 w-3/4 rounded-full bg-[#00D9F5]/25" />
            <div className="h-2 w-5/6 rounded-full bg-[#A855F7]/25" />
            <div className="h-2 w-2/3 rounded-full bg-slate-500/20" />
          </div>
        </div>

        {/* Live detection readout strip */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="flex items-center gap-1.5 rounded-lg border border-[#34D399]/30 bg-[#34D399]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#34D399]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{mode === 'scanning' ? Math.max(1, highlightedCount) : 5} Clear</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-[#FBBF24]/30 bg-[#FBBF24]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#FBBF24]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">2 Unclear</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-[#FB7185]/30 bg-[#FB7185]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#FB7185]">
            <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">3 Missing</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-[#A855F7]/35 bg-[#A855F7]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#C084FC]">
            <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">1 Conflict</span>
          </div>
        </div>

        {/* Scanning progress track */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-500/20">
          <div
            className="cs-progress-glow h-full rounded-full"
            style={{
              width: `${Math.min(100, Math.max(6, progress))}%`,
              background: 'linear-gradient(90deg, #00D9F5 0%, #6366F1 55%, #A855F7 100%)',
              boxShadow: '0 0 12px rgba(0,217,245,0.6)',
            }}
          />
        </div>
      </div>

      {/* Subtle floating metric badge */}
      {mode === 'hero' && (
        <div
          aria-hidden="true"
          className="cs-glass absolute -right-3 -bottom-4 hidden items-center gap-2 rounded-xl border border-[#34D399]/35 px-3.5 py-2 sm:flex"
        >
          <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
          <div>
            <p className="font-mono text-[10px] text-[var(--text-muted)]">READINESS</p>
            <p className="font-display text-sm font-bold tabular-nums text-[#34D399]">84%</p>
          </div>
        </div>
      )}
    </div>
  );
}
