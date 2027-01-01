import { Router } from 'express';
import { MAX_REQUEST_CHARS } from '../src/core/engine.ts';
import { computeScopeEstimate } from '../src/core/estimator.ts';
import type { CurrencyCode } from '../src/core/estimator.ts';
import type { BriefItem, BriefVersion, ScopeProject } from '../src/core/types.ts';
import {
  formatGeminiError,
  isGeminiConfigured,
  runGeminiExtraction,
  runGeminiReplyMerge,
} from './geminiService.ts';
import { createRateLimiter } from './security.ts';
import {
  deleteProject,
  listProjects,
  replaceAllProjects,
  upsertProject,
} from './workspaceStore.ts';

const aiRateLimit = createRateLimiter(20, 60_000);

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    const store = listProjects();
    res.json({
      ok: true,
      storage: 'server-workspace-json',
      projectCount: store.projects.length,
      geminiConfigured: isGeminiConfigured(),
      updatedAt: store.updatedAt,
    });
  });

  // --- Workspace CRUD routes ---
  router.get('/projects', (_req, res) => {
    res.json(listProjects());
  });

  router.put('/projects', (req, res) => {
    try {
      const projects = req.body?.projects as ScopeProject[];
      res.json(replaceAllProjects(projects));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid payload.' });
    }
  });

  router.post('/projects', (req, res) => {
    try {
      const project = req.body?.project as ScopeProject;
      res.status(201).json(upsertProject(project));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid project.' });
    }
  });

  router.put('/projects/:id', (req, res) => {
    try {
      const project = req.body?.project as ScopeProject;
      if (!project || project.id !== req.params.id) {
        res.status(400).json({ error: 'Project ID mismatch.' });
        return;
      }
      res.json(upsertProject(project));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid project.' });
    }
  });

  router.delete('/projects/:id', (req, res) => {
    try {
      res.json(deleteProject(req.params.id));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Cannot delete project.' });
    }
  });

  // --- Deterministic Scope Estimator endpoint ---
  router.post('/estimate', (req, res) => {
    const version = req.body?.version as BriefVersion | undefined;
    const hourlyRate = Number(req.body?.hourlyRate);
    const currency = (['USD', 'EUR', 'GBP', 'INR'].includes(req.body?.currency)
      ? req.body.currency
      : 'USD') as CurrencyCode;

    if (!version || !Array.isArray(version.items)) {
      res.status(400).json({ error: 'Valid brief version required.' });
      return;
    }

    const estimate = computeScopeEstimate(version, {
      hourlyRate: Number.isFinite(hourlyRate) && hourlyRate >= 0 ? hourlyRate : 60,
      currency,
    });
    res.json({ estimate, currency });
  });

  // --- Gemini AI Extraction & Reply Merge (rate limited) ---
  router.post('/extract', aiRateLimit, async (req, res) => {
    const sourceText = typeof req.body?.sourceText === 'string' ? req.body.sourceText.trim() : '';
    if (!sourceText) {
      res.status(400).json({ error: 'Paste a client message first.' });
      return;
    }
    if (sourceText.length > MAX_REQUEST_CHARS) {
      res.status(400).json({
        error: `Request exceeds ${MAX_REQUEST_CHARS.toLocaleString()} characters.`,
      });
      return;
    }

    try {
      const result = await runGeminiExtraction(sourceText);
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.json(result.data);
    } catch (err) {
      const mapped = formatGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  router.post('/merge-reply', aiRateLimit, async (req, res) => {
    const sourceText = typeof req.body?.sourceText === 'string' ? req.body.sourceText.trim() : '';
    const replyText = typeof req.body?.replyText === 'string' ? req.body.replyText.trim() : '';
    const existingItems = Array.isArray(req.body?.existingItems)
      ? (req.body.existingItems as BriefItem[])
      : [];
    const nextVersionNumber = Number(req.body?.nextVersionNumber) || 2;

    if (!replyText) {
      res.status(400).json({ error: 'Paste a client reply message to merge.' });
      return;
    }
    if (sourceText.length + replyText.length > MAX_REQUEST_CHARS * 2) {
      res.status(400).json({ error: 'Combined text is too long.' });
      return;
    }

    try {
      const result = await runGeminiReplyMerge(
        sourceText,
        replyText,
        existingItems,
        nextVersionNumber
      );
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.json(result.data);
    } catch (err) {
      const mapped = formatGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  return router;
}
