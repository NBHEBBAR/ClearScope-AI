import type { ScopeProject } from '../core/types';

export interface WorkspaceResponse {
  updatedAt: string;
  projects: ScopeProject[];
}

export async function fetchWorkspaceProjects(): Promise<WorkspaceResponse | null> {
  try {
    const res = await fetch('/api/projects', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as WorkspaceResponse;
    if (!Array.isArray(data?.projects) || data.projects.length === 0) return null;
    return data;
  } catch {
    return null;
  }
}

export async function syncWorkspaceProjects(projects: ScopeProject[]): Promise<boolean> {
  try {
    const res = await fetch('/api/projects', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projects }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
