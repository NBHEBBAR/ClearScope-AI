import { Moon, Sun, Contrast, RotateCcw, Sparkles, PanelLeft } from 'lucide-react';
import type { ThemeMode } from '../core/studioData';

interface SettingsViewProps {
  theme: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  scanSpeed: 'fast' | 'cinematic';
  onChangeScanSpeed: (speed: 'fast' | 'cinematic') => void;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onResetSamples: () => void;
}

const THEME_OPTIONS: Array<{
  id: ThemeMode;
  label: string;
  description: string;
  icon: typeof Moon;
  previewBg: string;
  accent: string;
}> = [
  {
    id: 'dark',
    label: 'Dark Mode',
    description: 'Deep navy glassmorphism with neon cyan and purple glow.',
    icon: Moon,
    previewBg: '#080D1A',
    accent: '#00D9F5',
  },
  {
    id: 'light',
    label: 'Light Mode',
    description: 'Bright ice-slate daylight canvas with clean contrast.',
    icon: Sun,
    previewBg: '#F4F7FC',
    accent: '#0097B2',
  },
  {
    id: 'high-contrast',
    label: 'High-Contrast Mode',
    description: 'Pure black surfaces with crisp borders and maximum legibility.',
    icon: Contrast,
    previewBg: '#000000',
    accent: '#00F0FF',
  },
];

export function SettingsView({
  theme,
  onChangeTheme,
  scanSpeed,
  onChangeScanSpeed,
  sidebarCollapsed,
  onToggleSidebar,
  onResetSamples,
}: SettingsViewProps) {
  return (
    <div className="cs-view-enter space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Settings
        </h1>
      </div>

      {/* Theme Mode Selector */}
      <section className="cs-glass rounded-2xl p-6">
        <h2 className="font-display mb-4 text-base font-semibold text-[var(--text-primary)]">
          Appearance
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeTheme(opt.id)}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? 'cs-nav-active'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-input)] hover:border-[var(--accent-cyan)]'
                }`}
              >
                <div
                  className="mb-3 flex h-16 items-center justify-center rounded-xl border border-slate-500/30"
                  style={{ backgroundColor: opt.previewBg }}
                >
                  <Icon className="h-6 w-6" style={{ color: opt.accent }} aria-hidden="true" />
                </div>
                <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {opt.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {opt.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interface Preferences */}
      <section className="cs-glass divide-y divide-[var(--border-subtle)] rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <Sparkles className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Scanning Animation Speed</p>
              <p className="text-xs text-[var(--text-muted)]">Adjust laser scanning transition pacing</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-1">
            {(['fast', 'cinematic'] as const).map((speed) => (
              <button
                key={speed}
                type="button"
                aria-pressed={scanSpeed === speed}
                onClick={() => onChangeScanSpeed(speed)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-all ${
                  scanSpeed === speed
                    ? 'cs-btn-primary font-semibold'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {speed}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <PanelLeft className="h-4 w-4 text-[var(--accent-purple)]" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Sidebar Layout</p>
              <p className="text-xs text-[var(--text-muted)]">
                {sidebarCollapsed ? 'Compact icon rail' : 'Expanded navigation labels'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSidebar}
            className="cs-btn-ghost rounded-xl px-4 py-2 text-xs font-medium"
          >
            {sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <RotateCcw className="h-4 w-4 text-[#FB7185]" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Reset Sample Workspace</p>
              <p className="text-xs text-[var(--text-muted)]">Restore default demo projects and conflicts</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetSamples}
            className="cs-btn-ghost rounded-xl border-[#FB7185]/40 px-4 py-2 text-xs font-medium text-[#FB7185]"
          >
            Reset Data
          </button>
        </div>
      </section>
    </div>
  );
}
