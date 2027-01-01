import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { StudioShell } from './components/StudioShell';
import { LandingView } from './components/LandingView';
import { WorkspaceView } from './components/WorkspaceView';
import { ProjectsHistoryView } from './components/ProjectsHistoryView';
import { VersionComparisonView } from './components/VersionComparisonView';
import { ConflictDetectionView } from './components/ConflictDetectionView';
import { ClarificationsView } from './components/ClarificationsView';
import { ProjectBriefView } from './components/ProjectBriefView';
import { SecurityCenterView } from './components/SecurityCenterView';
import { SettingsView } from './components/SettingsView';
import { AuthModal } from './components/AuthModal';
import { LockScreenOverlay } from './components/LockScreenOverlay';
import { extractBriefRuleBased } from './core/engine';
import {
  auth,
  appendSecurityLog,
  clearUserSecurityLogs,
  deleteAllUserCloudData,
  deleteUserProject,
  loadSecurityLogs,
  loadUserPreferences,
  loadUserProjects,
  saveUserPreferences,
  saveUserProject,
  signInWithGoogle,
  signOutAccount,
  upsertUserProfile,
} from './core/firebase';
import {
  DEFAULT_SECURITY_PREFERENCES,
  neutraliseExportValue,
  type SecurityEventType,
  type SecurityLogEntry,
  type SecurityPreferences,
  type SecuritySeverity,
} from './core/security';
import {
  INITIAL_STUDIO_PROJECTS,
  SAMPLE_REQUESTS,
  type NavRoute,
  type RequirementCard,
  type StudioProject,
  type ThemeMode,
} from './core/studioData';

const STORAGE_PROJECTS_KEY = 'clearscope_studio_projects_v1';
const STORAGE_THEME_KEY = 'clearscope_studio_theme_v1';
const STORAGE_PREFS_KEY = 'clearscope_security_prefs_v1';

function loadInitialProjects(): StudioProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECTS_KEY);
    if (!raw) return INITIAL_STUDIO_PROJECTS;
    const parsed = JSON.parse(raw) as StudioProject[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // ignore storage errors
  }
  return INITIAL_STUDIO_PROJECTS;
}

function loadInitialPreferences(): SecurityPreferences {
  try {
    const savedTheme = localStorage.getItem(STORAGE_THEME_KEY);
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<SecurityPreferences>) : {};
    const theme: ThemeMode =
      savedTheme === 'dark' || savedTheme === 'light' || savedTheme === 'high-contrast'
        ? savedTheme
        : parsed.theme === 'dark' || parsed.theme === 'light' || parsed.theme === 'high-contrast'
          ? parsed.theme
          : DEFAULT_SECURITY_PREFERENCES.theme;

    return {
      theme,
      scanSpeed: parsed.scanSpeed === 'cinematic' ? 'cinematic' : 'fast',
      autoRedactPii:
        typeof parsed.autoRedactPii === 'boolean'
          ? parsed.autoRedactPii
          : DEFAULT_SECURITY_PREFERENCES.autoRedactPii,
      strictInjectionGuard:
        typeof parsed.strictInjectionGuard === 'boolean'
          ? parsed.strictInjectionGuard
          : DEFAULT_SECURITY_PREFERENCES.strictInjectionGuard,
      idleLockMinutes:
        typeof parsed.idleLockMinutes === 'number' &&
        parsed.idleLockMinutes >= 0 &&
        parsed.idleLockMinutes <= 120
          ? parsed.idleLockMinutes
          : DEFAULT_SECURITY_PREFERENCES.idleLockMinutes,
    };
  } catch {
    return DEFAULT_SECURITY_PREFERENCES;
  }
}

function mapCategory(bucket: 'confirmed' | 'unclear' | 'missing'): RequirementCard['category'] {
  return bucket;
}

function mapDomain(cat: string): RequirementCard['domain'] {
  if (cat === 'feature') return 'Feature';
  if (cat === 'timeline') return 'Deadline';
  if (cat === 'responsibility') return 'Responsibility';
  if (cat === 'acceptance') return 'Acceptance';
  if (cat === 'constraint' || cat === 'budget') return 'Constraint';
  return 'Deliverable';
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [projects, setProjects] = useState<StudioProject[]>(() => loadInitialProjects());
  const [activeProjectId, setActiveProjectId] = useState<string>(
    () => loadInitialProjects()[0]?.id ?? INITIAL_STUDIO_PROJECTS[0].id
  );
  const [route, setRoute] = useState<NavRoute>('home');
  const [preferences, setPreferences] = useState<SecurityPreferences>(() => loadInitialPreferences());
  const [collapsed, setCollapsed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Auth & Cloud Sync State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'local' | 'saving' | 'synced' | 'error'>('local');
  const [securityLogs, setSecurityLogs] = useState<SecurityLogEntry[]>([
    {
      id: 'session-init',
      eventType: 'settings_updated',
      summary: 'Privacy shield and strict validation active.',
      severity: 'protected',
      timestampIso: new Date().toISOString(),
    },
  ]);

  // Idle Auto-Lock State
  const [locked, setLocked] = useState(false);
  const lastActivityRef = useRef<number>(Date.now());
  const saveTimersRef = useRef<Record<string, number>>({});
  const prefTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => setToast(msg), []);

  const recordSecurityEvent = useCallback(
    (eventType: SecurityEventType, summary: string, severity: SecuritySeverity = 'info') => {
      const localEntry: SecurityLogEntry = {
        id: makeId('log'),
        eventType,
        summary,
        severity,
        timestampIso: new Date().toISOString(),
      };
      setSecurityLogs((prev) => [localEntry, ...prev].slice(0, 40));

      const currentUser = auth.currentUser;
      if (currentUser && currentUser.emailVerified) {
        void appendSecurityLog(currentUser.uid, eventType, summary, severity).catch(() => {
          // structured error already logged inside handleFirestoreError
        });
      }
    },
    []
  );

  // Apply theme CSS class & persist local preferences
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'high-contrast');
    if (preferences.theme === 'dark') root.classList.add('dark');
    else if (preferences.theme === 'high-contrast') root.classList.add('high-contrast');
    try {
      localStorage.setItem(STORAGE_THEME_KEY, preferences.theme);
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(preferences));
    } catch {
      // ignore
    }
  }, [preferences]);

  // Persist local guest projects only when signed out
  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects));
    } catch {
      // ignore
    }
  }, [projects, user]);

  // Toast auto-dismiss
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Idle auto-lock monitor
  useEffect(() => {
    if (preferences.idleLockMinutes <= 0 || locked) return;
    const timeoutMs = preferences.idleLockMinutes * 60 * 1000;

    const bump = () => {
      lastActivityRef.current = Date.now();
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'] as const;
    events.forEach((ev) => window.addEventListener(ev, bump, { passive: true }));

    const checker = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current >= timeoutMs) {
        setLocked(true);
      }
    }, 15000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, bump));
      window.clearInterval(checker);
    };
  }, [preferences.idleLockMinutes, locked]);

  // Auth Readiness Gate & Cloud Hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setSyncStatus('local');
        return;
      }

      if (!nextUser.emailVerified) {
        setSyncStatus('error');
        notify('Please verify your email address to enable cloud sync.');
        return;
      }

      setSyncStatus('saving');
      try {
        await upsertUserProfile(nextUser);

        const [cloudPrefs, cloudProjects, cloudLogs] = await Promise.all([
          loadUserPreferences(nextUser.uid),
          loadUserProjects(nextUser.uid),
          loadSecurityLogs(nextUser.uid),
        ]);

        if (cloudPrefs) {
          setPreferences(cloudPrefs);
        } else {
          await saveUserPreferences(nextUser.uid, loadInitialPreferences());
        }

        if (cloudProjects.length > 0) {
          setProjects(cloudProjects);
          setActiveProjectId(cloudProjects[0].id);
        } else {
          // Seed signed-in user's starter workspace once from local state
          const localSeed = loadInitialProjects().slice(0, 4);
          await Promise.all(localSeed.map((p) => saveUserProject(nextUser.uid, p)));
          setProjects(localSeed);
          setActiveProjectId(localSeed[0]?.id ?? INITIAL_STUDIO_PROJECTS[0].id);
        }

        const signInLog = await appendSecurityLog(
          nextUser.uid,
          'sign_in',
          `Signed in securely as ${nextUser.email || 'verified user'}.`,
          'protected'
        );
        setSecurityLogs([signInLog, ...cloudLogs].slice(0, 40));
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
        notify('Cloud sync could not finish. Working in safe local mode.');
      }
    });

    return () => unsubscribe();
  }, [notify]);

  // Cleanup pending debounce timers on unmount
  useEffect(() => {
    const timers = saveTimersRef.current;
    return () => {
      Object.values(timers).forEach((id) => window.clearTimeout(id));
      if (prefTimerRef.current) window.clearTimeout(prefTimerRef.current);
    };
  }, []);

  const scheduleProjectCloudSave = useCallback(
    (projectToSave: StudioProject) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) return;

      setSyncStatus('saving');
      const existingTimer = saveTimersRef.current[projectToSave.id];
      if (existingTimer) window.clearTimeout(existingTimer);

      saveTimersRef.current[projectToSave.id] = window.setTimeout(() => {
        void saveUserProject(currentUser.uid, projectToSave)
          .then(() => {
            setSyncStatus('synced');
          })
          .catch(() => {
            setSyncStatus('error');
          });
      }, 1200);
    },
    []
  );

  const handleUpdatePreferences = useCallback(
    (patch: Partial<SecurityPreferences>) => {
      setPreferences((prev) => {
        const next = { ...prev, ...patch };
        const currentUser = auth.currentUser;
        if (currentUser && currentUser.emailVerified) {
          setSyncStatus('saving');
          if (prefTimerRef.current) window.clearTimeout(prefTimerRef.current);
          prefTimerRef.current = window.setTimeout(() => {
            void saveUserPreferences(currentUser.uid, next)
              .then(() => setSyncStatus('synced'))
              .catch(() => setSyncStatus('error'));
          }, 800);
        }
        return next;
      });

      if ('autoRedactPii' in patch || 'strictInjectionGuard' in patch || 'idleLockMinutes' in patch) {
        recordSecurityEvent('settings_updated', 'Updated workspace security settings.', 'protected');
      }
    },
    [recordSecurityEvent]
  );

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId]
  );

  const updateActiveProject = (updater: (p: StudioProject) => StudioProject) => {
    if (!activeProject) return;
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== activeProject.id) return p;
        const updated = updater(p);
        scheduleProjectCloudSave(updated);
        return updated;
      })
    );
  };

  const handleGoogleSignIn = async () => {
    await signInWithGoogle();
    notify('Signed in — cloud save is now active.');
  };

  const handleSignOut = async () => {
    const uid = auth.currentUser?.uid;
    if (uid && auth.currentUser?.emailVerified) {
      try {
        await appendSecurityLog(uid, 'sign_out', 'Signed out of cloud workspace.', 'info');
      } catch {
        // continue sign out
      }
    }
    await signOutAccount();
    setLocked(false);
    setProjects(loadInitialProjects());
    setActiveProjectId(loadInitialProjects()[0]?.id ?? INITIAL_STUDIO_PROJECTS[0].id);
    setSecurityLogs([
      {
        id: makeId('log'),
        eventType: 'sign_out',
        summary: 'Signed out. Switched back to local mode.',
        severity: 'info',
        timestampIso: new Date().toISOString(),
      },
    ]);
    setSyncStatus('local');
    notify('Signed out. Private cloud data cleared from view.');
  };

  const handleSyncLocalToCloud = async () => {
    if (!user || !user.emailVerified) {
      setAuthModalOpen(true);
      return;
    }
    setSyncStatus('saving');
    try {
      await Promise.all(projects.map((p) => saveUserProject(user.uid, p)));
      await saveUserPreferences(user.uid, preferences);
      const entry = await appendSecurityLog(
        user.uid,
        'cloud_sync',
        `Synced ${projects.length} project${projects.length === 1 ? '' : 's'} to private cloud storage.`,
        'protected'
      );
      setSecurityLogs((prev) => [entry, ...prev].slice(0, 40));
      setSyncStatus('synced');
      notify('All projects synced to your private cloud.');
    } catch {
      setSyncStatus('error');
      notify('Sync failed. Please try again.');
    }
  };

  const handleCreateProject = () => {
    const today = new Date().toISOString().slice(0, 10);
    const id = makeId('proj');
    const newProj: StudioProject = {
      id,
      name: `New Project ${projects.length + 1}`,
      createdAt: today,
      status: 'Draft',
      overview: 'Draft client brief awaiting initial requirement scan.',
      sourceRequest: SAMPLE_REQUESTS[1].text,
      deliverables: ['Requirements summary pending scan'],
      constraints: ['Target scope pending review'],
      deadlines: ['Launch date not confirmed'],
      responsibilities: ['Asset ownership pending confirmation'],
      acceptanceCriteria: ['Sign-off checks pending review'],
      requirements: [],
      conflicts: [],
      versions: [
        {
          id: makeId('ver'),
          number: 1,
          label: 'Initial draft',
          date: today,
          authorNote: 'Created',
          summary: 'Blank brief ready for analysis.',
          documentText: SAMPLE_REQUESTS[1].text,
          diff: [{ id: makeId('d'), status: 'added', section: 'Draft', afterText: 'Project initialized' }],
        },
      ],
      questions: [],
    };
    setProjects((prev) => [newProj, ...prev]);
    setActiveProjectId(id);
    scheduleProjectCloudSave(newProj);
    recordSecurityEvent('project_saved', `Created "${newProj.name}".`, 'info');
    setRoute('analyze');
    notify('Created new project.');
  };

  const handleDeleteProject = (id: string) => {
    if (projects.length <= 1) return;
    const target = projects.find((p) => p.id === id);
    const nextList = projects.filter((p) => p.id !== id);
    setProjects(nextList);
    if (activeProjectId === id) {
      setActiveProjectId(nextList[0].id);
    }
    if (user && user.emailVerified) {
      setSyncStatus('saving');
      void deleteUserProject(user.uid, id)
        .then(() => setSyncStatus('synced'))
        .catch(() => setSyncStatus('error'));
    }
    recordSecurityEvent('project_deleted', `Deleted "${target?.name || id}".`, 'warning');
    notify('Project deleted.');
  };

  const handleRunScan = (text: string) => {
    const extracted = extractBriefRuleBased(text);
    const today = new Date().toISOString().slice(0, 10);

    const reqCards: RequirementCard[] = extracted.items.map((item) => ({
      id: makeId('req'),
      category: mapCategory(item.bucket),
      title: item.title,
      explanation: item.detail,
      quote: item.quote || item.title,
      domain: mapDomain(item.category),
      suggestedQuestion: item.question,
    }));

    const conflictCards = extracted.conflicts.map((c) => ({
      id: makeId('cf'),
      title: c.summary,
      warning: 'Contradiction detected',
      explanation: c.question,
      leftLabel: c.statementA.label,
      leftQuote: c.statementA.quote,
      rightLabel: c.statementB.label,
      rightQuote: c.statementB.quote,
      resolutionQuestion: c.question,
      resolved: false,
    }));

    conflictCards.forEach((c) => {
      reqCards.push({
        id: makeId('req'),
        category: 'conflicting',
        title: c.title,
        explanation: c.explanation,
        quote: `${c.leftQuote} vs. ${c.rightQuote}`,
        domain: 'Constraint',
        suggestedQuestion: c.resolutionQuestion,
      });
    });

    const nextQuestions = reqCards
      .filter((r) => r.category !== 'confirmed')
      .slice(0, 6)
      .map((r) => ({
        id: makeId('q'),
        topic: r.domain,
        question: r.suggestedQuestion || `Can you clarify "${r.title}" before kickoff?`,
        linkedReqTitle: r.title,
        status: 'open' as const,
      }));

    updateActiveProject((proj) => {
      const nextNum = proj.versions.length + 1;
      const nextStatus: StudioProject['status'] =
        conflictCards.length > 0
          ? 'Conflicts Found'
          : reqCards.some((r) => r.category !== 'confirmed')
            ? 'In Review'
            : 'Ready for Build';

      return {
        ...proj,
        status: nextStatus,
        sourceRequest: text,
        requirements: reqCards,
        conflicts: conflictCards,
        questions: nextQuestions,
        versions: [
          ...proj.versions,
          {
            id: makeId('ver'),
            number: nextNum,
            label: 'Analyzed revision',
            date: today,
            authorNote: 'Workspace scan',
            summary: `Identified ${reqCards.length} requirements and ${conflictCards.length} conflicts.`,
            documentText: text,
            diff: [
              { id: makeId('d'), status: 'modified', section: 'Source Request', beforeText: proj.sourceRequest.slice(0, 80), afterText: text.slice(0, 80) },
              { id: makeId('d'), status: 'added', section: 'Analysis', afterText: `${reqCards.filter((r) => r.category === 'confirmed').length} confirmed, ${conflictCards.length} conflicts flagged` },
            ],
          },
        ],
      };
    });
    recordSecurityEvent('project_saved', `Analyzed and saved "${activeProject.name}".`, 'info');
  };

  const handleResolveConflict = (
    conflictId: string,
    choice: 'left' | 'right' | 'custom',
    note: string
  ) => {
    updateActiveProject((proj) => {
      const updatedConflicts = proj.conflicts.map((c) =>
        c.id === conflictId ? { ...c, resolved: true, resolutionChoice: choice, resolutionNote: note } : c
      );
      const stillOpen = updatedConflicts.some((c) => !c.resolved);
      return {
        ...proj,
        conflicts: updatedConflicts,
        status: stillOpen ? 'Conflicts Found' : 'In Review',
      };
    });
    notify('Conflict marked resolved.');
  };

  const handleReopenConflict = (conflictId: string) => {
    updateActiveProject((proj) => ({
      ...proj,
      status: 'Conflicts Found',
      conflicts: proj.conflicts.map((c) =>
        c.id === conflictId ? { ...c, resolved: false, resolutionNote: undefined } : c
      ),
    }));
    notify('Conflict reopened.');
  };

  const handleApplyClientReply = (replyText: string) => {
    const today = new Date().toISOString().slice(0, 10);
    updateActiveProject((proj) => {
      const answeredQuestions = proj.questions.map((q) =>
        q.status === 'open'
          ? { ...q, status: 'answered' as const, answer: replyText.slice(0, 140) }
          : q
      );

      const promotedReqs = proj.requirements.map((r) =>
        r.category === 'unclear' || r.category === 'missing'
          ? { ...r, category: 'confirmed' as const, explanation: `Updated via client reply: ${replyText.slice(0, 90)}...` }
          : r
      );

      const nextNum = proj.versions.length + 1;
      return {
        ...proj,
        status: proj.conflicts.some((c) => !c.resolved) ? 'Conflicts Found' : 'Ready for Build',
        questions: answeredQuestions,
        requirements: promotedReqs,
        versions: [
          ...proj.versions,
          {
            id: makeId('ver'),
            number: nextNum,
            label: 'Client reply merged',
            date: today,
            authorNote: 'Clarification update',
            summary: 'Updated open requirements from client response.',
            documentText: `${proj.sourceRequest}\n\n--- Client Reply ---\n${replyText}`,
            diff: [
              { id: makeId('d'), status: 'added', section: 'Client Reply', afterText: replyText.slice(0, 140) },
              { id: makeId('d'), status: 'modified', section: 'Open Items', beforeText: 'Pending stakeholder confirmation', afterText: 'Promoted to Confirmed requirements' },
            ],
          },
        ],
      };
    });
  };

  const handleExportBackup = () => {
    const safeBackup = {
      exportedAt: new Date().toISOString(),
      account: user?.email ? neutraliseExportValue(user.email) : 'local-guest',
      preferences,
      projects: projects.map((p) => ({
        ...p,
        name: neutraliseExportValue(p.name),
        overview: neutraliseExportValue(p.overview),
        sourceRequest: neutraliseExportValue(p.sourceRequest),
      })),
    };
    const blob = new Blob([JSON.stringify(safeBackup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clearscope-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    recordSecurityEvent('export_downloaded', `Exported safe JSON backup (${projects.length} projects).`, 'protected');
    notify('Backup downloaded securely.');
  };

  const handleClearLogs = async () => {
    setSecurityLogs([]);
    if (user && user.emailVerified) {
      try {
        await clearUserSecurityLogs(user.uid);
      } catch {
        notify('Could not clear cloud audit logs.');
        return;
      }
    }
    notify('Security activity log cleared.');
  };

  const handleDeleteAllCloudData = async () => {
    if (!user) return;
    setSyncStatus('saving');
    try {
      await deleteAllUserCloudData(user.uid);
      await signOutAccount();
      setProjects(INITIAL_STUDIO_PROJECTS);
      setActiveProjectId(INITIAL_STUDIO_PROJECTS[0].id);
      setSecurityLogs([
        {
          id: makeId('log'),
          eventType: 'data_cleared',
          summary: 'All cloud account records permanently deleted.',
          severity: 'warning',
          timestampIso: new Date().toISOString(),
        },
      ]);
      setSyncStatus('local');
      notify('All cloud data deleted and signed out.');
    } catch {
      setSyncStatus('error');
      notify('Failed to erase cloud data. Please try again.');
    }
  };

  const handleResetSamples = () => {
    setProjects(INITIAL_STUDIO_PROJECTS);
    setActiveProjectId(INITIAL_STUDIO_PROJECTS[0].id);
    setRoute('home');
    try {
      localStorage.removeItem(STORAGE_PROJECTS_KEY);
    } catch {
      // ignore
    }
    recordSecurityEvent('data_cleared', 'Restored default sample workspace.', 'info');
    notify('Sample workspace restored.');
  };

  if (!activeProject || !authReady) {
    return (
      <div className="cs-canvas flex min-h-screen items-center justify-center">
        <div className="font-mono text-xs text-[var(--accent-cyan)]">Initializing workspace...</div>
      </div>
    );
  }

  return (
    <>
      <StudioShell
        route={route}
        onNavigate={setRoute}
        projects={projects}
        activeProject={activeProject}
        onSelectProject={(id) => {
          setActiveProjectId(id);
          notify('Switched active project.');
        }}
        theme={preferences.theme}
        onChangeTheme={(theme) => handleUpdatePreferences({ theme })}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
        user={user}
        syncStatus={syncStatus}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLockNow={() => setLocked(true)}
        toast={toast}
      >
        {route === 'home' && (
          <LandingView
            onStartAnalysis={() => setRoute('analyze')}
            onTryDemo={() => {
              setActiveProjectId(projects[0].id);
              setRoute('conflicts');
            }}
            onNavigate={setRoute}
          />
        )}

        {route === 'analyze' && (
          <WorkspaceView
            key={activeProject.id}
            project={activeProject}
            scanSpeed={preferences.scanSpeed}
            autoRedactPii={preferences.autoRedactPii}
            strictInjectionGuard={preferences.strictInjectionGuard}
            onUpdateSource={(text) =>
              updateActiveProject((p) => ({ ...p, sourceRequest: text }))
            }
            onRunScan={handleRunScan}
            onUpdateRequirement={(id, patch) =>
              updateActiveProject((p) => ({
                ...p,
                requirements: p.requirements.map((r) => (r.id === id ? { ...r, ...patch } : r)),
              }))
            }
            onDeleteRequirement={(id) =>
              updateActiveProject((p) => ({
                ...p,
                requirements: p.requirements.filter((r) => r.id !== id),
              }))
            }
            onAddRequirement={(req) =>
              updateActiveProject((p) => ({
                ...p,
                requirements: [{ id: makeId('req'), ...req }, ...p.requirements],
              }))
            }
            onSecurityEvent={recordSecurityEvent}
            onNotify={notify}
          />
        )}

        {route === 'projects' && (
          <ProjectsHistoryView
            projects={projects}
            user={user}
            onOpenProject={(id) => {
              setActiveProjectId(id);
              setRoute('analyze');
            }}
            onCreateProject={handleCreateProject}
            onDeleteProject={handleDeleteProject}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {route === 'versions' && (
          <VersionComparisonView key={activeProject.id} project={activeProject} />
        )}

        {route === 'conflicts' && (
          <ConflictDetectionView
            project={activeProject}
            onResolveConflict={handleResolveConflict}
            onReopenConflict={handleReopenConflict}
          />
        )}

        {route === 'clarifications' && (
          <ClarificationsView
            project={activeProject}
            onUpdateQuestion={(id, text) =>
              updateActiveProject((p) => ({
                ...p,
                questions: p.questions.map((q) => (q.id === id ? { ...q, question: text } : q)),
              }))
            }
            onAddQuestion={(topic, question) =>
              updateActiveProject((p) => ({
                ...p,
                questions: [
                  ...p.questions,
                  { id: makeId('q'), topic, question, linkedReqTitle: 'Manual', status: 'open' },
                ],
              }))
            }
            onDeleteQuestion={(id) =>
              updateActiveProject((p) => ({
                ...p,
                questions: p.questions.filter((q) => q.id !== id),
              }))
            }
            onApplyClientReply={handleApplyClientReply}
            onNotify={notify}
          />
        )}

        {route === 'brief' && (
          <ProjectBriefView
            key={activeProject.id}
            project={activeProject}
            onUpdateOverview={(overview) =>
              updateActiveProject((p) => ({ ...p, overview }))
            }
            onNotify={notify}
          />
        )}

        {route === 'security' && (
          <SecurityCenterView
            user={user}
            syncStatus={syncStatus}
            preferences={preferences}
            logs={securityLogs}
            projectCount={projects.length}
            onUpdatePreferences={handleUpdatePreferences}
            onOpenAuth={() => setAuthModalOpen(true)}
            onSignOut={() => void handleSignOut()}
            onSyncLocalToCloud={() => void handleSyncLocalToCloud()}
            onLockNow={() => setLocked(true)}
            onExportBackup={handleExportBackup}
            onClearLogs={() => void handleClearLogs()}
            onDeleteAllCloudData={() => void handleDeleteAllCloudData()}
            onNotify={notify}
          />
        )}

        {route === 'settings' && (
          <SettingsView
            theme={preferences.theme}
            onChangeTheme={(theme) => handleUpdatePreferences({ theme })}
            scanSpeed={preferences.scanSpeed}
            onChangeScanSpeed={(scanSpeed) => handleUpdatePreferences({ scanSpeed })}
            sidebarCollapsed={collapsed}
            onToggleSidebar={() => setCollapsed((v) => !v)}
            onResetSamples={handleResetSamples}
          />
        )}
      </StudioShell>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
      />

      <LockScreenOverlay
        locked={locked}
        userEmail={user?.email}
        onUnlock={() => {
          lastActivityRef.current = Date.now();
          setLocked(false);
        }}
        onSignOut={user ? () => void handleSignOut() : undefined}
      />
    </>
  );
}
