import fs from 'fs';
import path from 'path';
import { createInitialProjects } from '../src/core/samples.ts';
import type { ScopeProject } from '../src/core/types.ts';
import { isValidProjectId } from './security.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'workspace.json');

interface WorkspacePayload {
  updatedAt: string;
  projects: ScopeProject[];
}

const REMOVED_SEED_SENTENCE = 'Build a modern website quickly with a contact form.';

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function writeAtomic(payload: WorkspacePayload): void {
  ensureDir();
  const tmpFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STORE_FILE);
}

function readStore(): WorkspacePayload {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      const seeded: WorkspacePayload = {
        updatedAt: new Date().toISOString(),
        projects: createInitialProjects(),
      };
      writeAtomic(seeded);
      return seeded;
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<WorkspacePayload>;
    if (!Array.isArray(parsed.projects) || parsed.projects.length === 0) {
      const seeded: WorkspacePayload = {
        updatedAt: new Date().toISOString(),
        projects: createInitialProjects(),
      };
      writeAtomic(seeded);
      return seeded;
    }
    const fallbackSeeds = createInitialProjects();
    const cleaned = (parsed.projects as ScopeProject[]).map((proj) => {
      if (
        proj.id === 'proj_harbor_bakery' &&
        proj.versions.some((v) => v.sourceText.trim() === REMOVED_SEED_SENTENCE)
      ) {
        return fallbackSeeds[0];
      }
      return proj;
    });
    return {
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      projects: cleaned,
    };
  } catch {
    return {
      updatedAt: new Date().toISOString(),
      projects: createInitialProjects(),
    };
  }
}

export function listProjects(): WorkspacePayload {
  return readStore();
}

export function upsertProject(project: ScopeProject): WorkspacePayload {
  if (!project || typeof project !== 'object' || !isValidProjectId(project.id)) {
    throw new Error('Invalid project id.');
  }
  if (typeof project.name !== 'string' || !Array.isArray(project.versions)) {
    throw new Error('Invalid project payload.');
  }
  const store = readStore();
  const now = new Date().toISOString();
  const normalized: ScopeProject = {
    ...project,
    name: project.name.trim().slice(0, 120) || 'Untitled Brief',
    updatedAt: now,
  };
  const idx = store.projects.findIndex((p) => p.id === normalized.id);
  const nextProjects =
    idx >= 0
      ? store.projects.map((p, i) => (i === idx ? normalized : p))
      : [normalized, ...store.projects];

  const payload: WorkspacePayload = { updatedAt: now, projects: nextProjects };
  writeAtomic(payload);
  return payload;
}

export function deleteProject(projectId: string): WorkspacePayload {
  if (!isValidProjectId(projectId)) {
    throw new Error('Invalid project id.');
  }
  const store = readStore();
  if (store.projects.length <= 1) {
    throw new Error('At least one project must remain in the workspace.');
  }
  const nextProjects = store.projects.filter((p) => p.id !== projectId);
  const payload: WorkspacePayload = {
    updatedAt: new Date().toISOString(),
    projects: nextProjects,
  };
  writeAtomic(payload);
  return payload;
}

export function replaceAllProjects(projects: ScopeProject[]): WorkspacePayload {
  if (!Array.isArray(projects) || projects.length === 0) {
    throw new Error('Projects list cannot be empty.');
  }
  for (const p of projects) {
    if (!p || !isValidProjectId(p.id) || typeof p.name !== 'string' || !Array.isArray(p.versions)) {
      throw new Error('One or more projects in sync payload are invalid.');
    }
  }
  const payload: WorkspacePayload = {
    updatedAt: new Date().toISOString(),
    projects,
  };
  writeAtomic(payload);
  return payload;
}
