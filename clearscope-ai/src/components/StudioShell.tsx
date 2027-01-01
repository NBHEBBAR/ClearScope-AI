import { useState } from 'react';
import {
  Home,
  ScanSearch,
  FolderKanban,
  GitBranch,
  AlertOctagon,
  MessageSquareText,
  FileCheck2,
  Settings,
  ShieldCheck,
  LogIn,
  Lock,
  Cloud,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Sun,
  Moon,
  Contrast,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ClearScopeLogo } from './ClearScopeLogo';
import { isSafeHttpsUrl } from '../core/security';
import type { NavRoute, StudioProject, ThemeMode } from '../core/studioData';

interface StudioShellProps {
  route: NavRoute;
  onNavigate: (route: NavRoute) => void;
  projects: StudioProject[];
  activeProject: StudioProject;
  onSelectProject: (id: string) => void;
  theme: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  user: User | null;
  syncStatus: 'local' | 'saving' | 'synced' | 'error';
  onOpenAuth: () => void;
  onLockNow: () => void;
  toast: string | null;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavRoute;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'analyze', label: 'New Analysis', icon: ScanSearch },
  { id: 'projects', label: 'My Projects', icon: FolderKanban },
  { id: 'versions', label: 'Version History', icon: GitBranch },
  { id: 'conflicts', label: 'Conflict Detection', icon: AlertOctagon },
  { id: 'clarifications', label: 'Client Clarifications', icon: MessageSquareText },
  { id: 'brief', label: 'Project Briefs', icon: FileCheck2 },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<NavRoute, string> = {
  home: 'Home',
  analyze: 'New Analysis',
  projects: 'My Projects',
  versions: 'Version History',
  conflicts: 'Conflict Detection',
  clarifications: 'Client Clarifications',
  brief: 'Project Briefs',
  security: 'Security Center',
  settings: 'Settings',
};

export function StudioShell({
  route,
  onNavigate,
  projects,
  activeProject,
  onSelectProject,
  theme,
  onChangeTheme,
  collapsed,
  onToggleCollapse,
  user,
  syncStatus,
  onOpenAuth,
  onLockNow,
  toast,
  children,
}: StudioShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const openConflicts = activeProject.conflicts.filter((c) => !c.resolved).length;
  const openQuestions = activeProject.questions.filter((q) => q.status === 'open').length;

  const cycleTheme = () => {
    const next: ThemeMode =
      theme === 'dark' ? 'light' : theme === 'light' ? 'high-contrast' : 'dark';
    onChangeTheme(next);
  };

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Contrast;
  const themeLabel =
    theme === 'dark' ? 'Dark' : theme === 'light' ? 'Light' : 'Contrast';

  const handleNav = (id: NavRoute) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const renderSidebarContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col">
      {/* Logo Header */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-[var(--border-subtle)] ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center rounded-lg focus-visible:outline-2"
          aria-label="ClearScope AI Home"
        >
          <ClearScopeLogo size={32} showText={!isCollapsed} />
        </button>

        {!isCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="hidden rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-white/10 hover:text-[var(--text-primary)] lg:inline-flex"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {isCollapsed && (
        <div className="hidden justify-center pt-3 lg:flex">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="rounded-lg p-2 text-[var(--text-muted)] transition-colors hover:bg-white/10 hover:text-[#00D9F5]"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Primary Nav */}
      <nav aria-label="Sidebar navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          const badge =
            item.id === 'conflicts' && openConflicts > 0
              ? openConflicts
              : item.id === 'clarifications' && openQuestions > 0
                ? openQuestions
                : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              aria-current={active ? 'page' : undefined}
              title={isCollapsed ? item.label : undefined}
              className={`group relative flex w-full items-center rounded-xl transition-all duration-150 ${
                isCollapsed ? 'justify-center p-2.5' : 'justify-between gap-2.5 px-3 py-2.5'
              } ${
                active
                  ? 'cs-nav-active font-semibold'
                  : 'border border-transparent text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]'
              }`}
            >
              {active && !isCollapsed && (
                <span
                  aria-hidden="true"
                  className="h-5 w-1 shrink-0 rounded-full"
                  style={{ background: 'linear-gradient(180deg, #00D9F5, #A855F7)' }}
                />
              )}
              <span className={`flex min-w-0 items-center gap-3 ${isCollapsed ? '' : 'flex-1'}`}>
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    active
                      ? 'text-[var(--accent-cyan)]'
                      : 'text-[var(--text-muted)] group-hover:text-[var(--accent-cyan)]'
                  }`}
                  aria-hidden="true"
                />
                {!isCollapsed && (
                  <span className="truncate whitespace-nowrap text-sm">{item.label}</span>
                )}
              </span>

              {!isCollapsed && badge !== null && (
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                    item.id === 'conflicts'
                      ? 'bg-[#A855F7]/20 text-[#C084FC]'
                      : 'bg-[#00D9F5]/15 text-[#00D9F5]'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Account & Theme Controls */}
      <div className="space-y-2 border-t border-[var(--border-subtle)] p-3">
        {user ? (
          <button
            type="button"
            onClick={() => handleNav('security')}
            title={user.email || 'Account'}
            className={`cs-btn-ghost flex w-full items-center rounded-xl text-xs font-medium ${
              isCollapsed ? 'justify-center p-2' : 'justify-between gap-2 px-2.5 py-2'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {isSafeHttpsUrl(user.photoURL) ? (
                <img
                  src={user.photoURL!}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 shrink-0 rounded-full border border-[#00D9F5]/40 object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00D9F5]/20 font-mono text-[10px] font-bold text-[var(--accent-cyan)]">
                  {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                </span>
              )}
              {!isCollapsed && (
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-xs font-semibold text-[var(--text-primary)]">
                    {user.displayName || 'Account'}
                  </span>
                  <span className="block truncate font-mono text-[10px] text-[#34D399]">
                    {syncStatus === 'saving'
                      ? 'Saving...'
                      : syncStatus === 'error'
                        ? 'Sync issue'
                        : 'Cloud synced'}
                  </span>
                </span>
              )}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            title="Sign in to save data"
            className={`cs-btn-ghost flex w-full items-center rounded-xl border-[#00D9F5]/35 text-xs font-medium ${
              isCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Cloud className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
              {!isCollapsed && <span>Sign In to Save</span>}
            </span>
            {!isCollapsed && (
              <LogIn className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={cycleTheme}
          aria-label={`Theme: ${themeLabel}. Click to switch.`}
          title={`Theme: ${themeLabel}`}
          className={`cs-btn-ghost flex w-full items-center rounded-xl text-xs font-medium ${
            isCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <ThemeIcon className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
            {!isCollapsed && <span>{themeLabel} Mode</span>}
          </span>
          {!isCollapsed && (
            <span className="font-mono text-[10px] text-[var(--text-muted)]">Switch</span>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div id="top" className="cs-canvas flex min-h-screen overflow-x-clip">
      {/* Desktop Glass Sidebar */}
      <aside
        className={`cs-glass fixed inset-y-0 left-0 z-30 hidden flex-col border-r transition-[width] duration-200 lg:flex ${
          collapsed ? 'w-[74px]' : 'w-[264px]'
        }`}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {/* Mobile Slide-out Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="cs-glass relative z-10 flex w-[280px] max-w-[85vw] flex-col">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Content Column */}
      <div
        className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ${
          collapsed ? 'lg:pl-[74px]' : 'lg:pl-[264px]'
        }`}
      >
        {/* Top Bar */}
        <header className="cs-glass sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-t-0 border-r-0 border-l-0 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="cs-btn-ghost rounded-lg p-2 lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <span className="lg:hidden">
              <ClearScopeLogo size={28} />
            </span>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden truncate font-mono text-xs text-[var(--text-muted)] sm:inline">
                ClearScope AI
              </span>
              <span aria-hidden="true" className="hidden text-[var(--text-muted)] sm:inline">
                /
              </span>
              <span className="font-display truncate font-semibold text-[var(--text-primary)]">
                {ROUTE_TITLES[route]}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {route !== 'home' && route !== 'projects' && route !== 'settings' && (
              <div className="hidden sm:block">
                <label htmlFor="active-project-switch" className="sr-only">
                  Select project
                </label>
                <select
                  id="active-project-switch"
                  value={activeProject.id}
                  onChange={(e) => onSelectProject(e.target.value)}
                  className="max-w-[210px] truncate rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-cyan)] focus:outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={cycleTheme}
              className="cs-btn-ghost inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium sm:hidden"
              aria-label={`Switch theme from ${themeLabel}`}
            >
              <ThemeIcon className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onLockNow}
              aria-label="Lock workspace"
              title="Lock workspace"
              className="cs-btn-ghost hidden items-center justify-center rounded-lg p-1.5 text-[var(--text-muted)] hover:text-[var(--accent-cyan)] sm:inline-flex"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => onNavigate('security')}
                className="cs-btn-ghost hidden items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium md:inline-flex"
                title={`Signed in as ${user.email}`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    syncStatus === 'saving'
                      ? 'bg-[#00D9F5] animate-pulse'
                      : syncStatus === 'error'
                        ? 'bg-[#FB7185]'
                        : 'bg-[#34D399]'
                  }`}
                  aria-hidden="true"
                />
                <span className="max-w-[110px] truncate">{user.displayName?.split(' ')[0] || 'Saved'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="cs-btn-ghost inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border-[#00D9F5]/40 px-3 py-1.5 text-xs font-medium text-[var(--accent-cyan)]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('analyze')}
              className="cs-btn-primary whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold"
            >
              Analyze Request
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="cs-glass cs-view-enter fixed right-5 bottom-5 z-50 rounded-xl border border-[#00D9F5]/45 px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] shadow-2xl"
          >
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
