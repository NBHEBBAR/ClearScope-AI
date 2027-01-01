import { ScopeProject } from './types';
import { createInitialProjects } from './samples';

const PROJECTS_KEY = 'clearscope_projects_v1';
const THEME_KEY = 'clearscope_theme_v3';

const REMOVED_SEED_SENTENCE = 'Build a modern website quickly with a contact form.';

export function loadProjects(): ScopeProject[] {
  try {
    const raw = globalThis.localStorage?.getItem(PROJECTS_KEY);
    if (!raw) return createInitialProjects();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return createInitialProjects();
    }
    const seeded = createInitialProjects();
    return (parsed as ScopeProject[]).map((proj) => {
      if (
        proj.id === 'proj_harbor_bakery' &&
        proj.versions.some((v) => v.sourceText.trim() === REMOVED_SEED_SENTENCE)
      ) {
        return seeded[0];
      }
      return proj;
    });
  } catch {
    return createInitialProjects();
  }
}

export function saveProjects(projects: ScopeProject[]): void {
  try {
    globalThis.localStorage?.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = globalThis.localStorage?.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // fallback
  }
  // Default to friendly Sky Daylight desktop canvas
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    globalThis.localStorage?.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}
