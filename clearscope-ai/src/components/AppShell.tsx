import { useState } from 'react';
import {
  LayoutDashboard,
  FileSearch,
  GitCompareArrows,
  MessageSquareReply,
  Calculator,
  BookOpen,
  Plus,
  Trash2,
  Sun,
  Moon,
  Menu,
  X,
  Copy,
  History,
} from 'lucide-react';
import type { AppView, BriefVersion, ScopeProject } from '../core/types';

interface AppShellProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  projects: ScopeProject[];
  activeProject: ScopeProject;
  currentVersion: BriefVersion;
  onSelectProject: (projectId: string) => void;
  onSelectVersion: (versionId: string) => void;
  onNewProject: () => void;
  onDeleteProject: (projectId: string) => void;
  onOpenExport: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  statusNotice: string | null;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', shortcut: '1', icon: LayoutDashboard },
  { id: 'workbench', label: 'Workbench', shortcut: '2', icon: FileSearch },
  { id: 'compare', label: 'Compare', shortcut: '3', icon: GitCompareArrows },
  { id: 'reply', label: 'Reply Loop', shortcut: '4', icon: MessageSquareReply },
  { id: 'estimate', label: 'Estimate', shortcut: '5', icon: Calculator },
  { id: 'samples', label: 'Samples', shortcut: '6', icon: BookOpen },
];

const VIEW_TITLES: Record<AppView, string> = {
  dashboard: 'Dashboard',
  workbench: 'Workbench',
  compare: 'Compare',
  reply: 'Reply Loop',
  estimate: 'Estimate',
  samples: 'Samples',
};

export function AppShell({
  activeView,
  onSelectView,
  projects,
  activeProject,
  currentVersion,
  onSelectProject,
  onSelectVersion,
  onNewProject,
  onDeleteProject,
  onOpenExport,
  theme,
  onToggleTheme,
  statusNotice,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navigate = (view: AppView) => {
    onSelectView(view);
    setDrawerOpen(false);
  };

  const renderSidebarBody = () => (
    <div className="flex h-full flex-col">
      {/* Brand mark */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            navigate('dashboard');
          }}
          className="font-display whitespace-nowrap text-base font-bold tracking-tight text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
        >
          ClearScope AI
        </a>
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setDrawerOpen(false)}
          className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary" className="px-3 pt-4 pb-3">
        <p className="px-2.5 pb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Workspace
        </p>
        <div className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => navigate(item.id)}
                className={`group flex w-full items-center justify-between rounded-md px-2.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-slate-100 text-blue-700 dark:bg-slate-800/90 dark:text-blue-400'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/50 dark:hover:text-white'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5 whitespace-nowrap">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                  {item.label}
                </span>
                <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                  {item.shortcut}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Divider */}
      <div className="mx-3 border-t border-slate-200 dark:border-slate-800" />

      {/* Projects list */}
      <div className="flex min-h-0 flex-1 flex-col px-3 py-3">
        <div className="flex items-center justify-between px-2.5 pb-2">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Briefs
          </span>
          <button
            type="button"
            onClick={() => {
              onNewProject();
              setDrawerOpen(false);
            }}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            New
          </button>
        </div>

        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-0.5">
          {projects.map((proj) => {
            const isActive = proj.id === activeProject.id;
            const lastVer = proj.versions[proj.versions.length - 1];
            const openCount = lastVer
              ? lastVer.items.filter((i) => i.bucket !== 'confirmed').length +
                lastVer.conflicts.filter((c) => !c.resolved).length
              : 0;
            return (
              <li key={proj.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onSelectProject(proj.id);
                    if (activeView === 'dashboard' || activeView === 'samples') {
                      onSelectView('workbench');
                    }
                    setDrawerOpen(false);
                  }}
                  className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                    isActive
                      ? 'bg-blue-50 font-semibold text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span className="truncate">{proj.name}</span>
                  <span className="shrink-0 font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
                    {openCount > 0 ? openCount : 'OK'}
                  </span>
                </button>
                {projects.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Delete project "${proj.name}"`}
                    onClick={() => onDeleteProject(proj.id)}
                    className="shrink-0 rounded p-1 text-slate-400 opacity-0 transition-opacity hover:bg-rose-50 hover:text-rose-600 focus:opacity-100 group-hover:opacity-100 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Bottom utility strip */}
      <div className="flex shrink-0 items-center justify-between border-t border-slate-200 px-4 py-3 dark:border-slate-800">
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Workspace synced
        </span>
        <button
          type="button"
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          onClick={onToggleTheme}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {theme === 'light' ? (
            <>
              <Moon className="h-3 w-3" aria-hidden="true" />
              Dark
            </>
          ) : (
            <>
              <Sun className="h-3 w-3" aria-hidden="true" />
              Light
            </>
          )}
        </button>
      </div>
    </div>
  );

  const showProjectContext =
    activeView !== 'dashboard' && activeView !== 'samples';

  return (
    <div id="top" className="studio-canvas flex min-h-screen text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[252px] shrink-0 border-r border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block dark:border-slate-800 dark:bg-[#111827]">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-[272px] max-w-[85vw] flex-col bg-white shadow-xl dark:bg-[#111827]">
            {renderSidebarBody()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-[252px]">
        {/* Top contextual breadcrumb bar */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-[#111827]/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setDrawerOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden truncate text-slate-500 sm:inline dark:text-slate-400">
                {showProjectContext ? activeProject.name : 'Workspace'}
              </span>
              <span aria-hidden="true" className="hidden text-slate-300 sm:inline dark:text-slate-700">
                /
              </span>
              <span className="font-display truncate font-semibold text-slate-900 dark:text-white">
                {VIEW_TITLES[activeView]}
              </span>
            </div>

            {showProjectContext && (
              <div className="ml-2 hidden items-center gap-1.5 md:flex">
                <History className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <label htmlFor="version-select" className="sr-only">
                  Select version
                </label>
                <select
                  id="version-select"
                  value={currentVersion.id}
                  onChange={(e) => onSelectVersion(e.target.value)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium tabular-nums text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {activeProject.versions.map((v) => (
                    <option key={v.id} value={v.id}>
                      v{v.versionNumber} · {v.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {statusNotice && (
              <span
                role="status"
                className="hidden text-xs font-medium text-emerald-700 sm:inline dark:text-emerald-400"
              >
                {statusNotice}
              </span>
            )}
            <button
              type="button"
              onClick={onOpenExport}
              className="sky-cta inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Brief
            </button>
          </div>
        </header>

        {/* Main View */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </main>

        {/* Minimal quiet footer */}
        <footer className="border-t border-slate-200/80 px-4 py-4 sm:px-6 lg:px-8 dark:border-slate-800/80">
          <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>ClearScope AI</span>
            <span className="tabular-nums">{projects.length} active brief{projects.length === 1 ? '' : 's'}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
