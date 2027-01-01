/**
 * Pure portfolio analytics engine for the ClearScope AI Dashboard.
 * Every metric is derived strictly from real workspace projects and versions.
 */

import { computeBriefMetrics, CATEGORY_LABELS } from './engine';
import { computeScopeEstimate } from './estimator';
import type { ItemCategory, ScopeProject } from './types';

export type ProjectReadiness = 'conflict' | 'review' | 'ready';

export interface DashboardProjectRow {
  id: string;
  name: string;
  clientName?: string;
  latestVersionId: string;
  versionNumber: number;
  versionLabel: string;
  versionCount: number;
  updatedAt: string;
  alignmentPct: number;
  confirmed: number;
  unclear: number;
  missing: number;
  openConflicts: number;
  openDecisions: number;
  totalItems: number;
  status: ProjectReadiness;
  quoteMin: number;
  quoteMax: number;
  hoursMin: number;
  hoursMax: number;
  riskBufferPct: number;
}

export interface ActionQueueEntry {
  id: string;
  projectId: string;
  projectName: string;
  kind: 'conflict' | 'unclear' | 'missing';
  title: string;
  question: string;
  targetView: 'workbench' | 'reply';
}

export interface PortfolioCategoryGap {
  category: ItemCategory;
  label: string;
  confirmed: number;
  unclear: number;
  missing: number;
  total: number;
  openCount: number;
}

export interface WorkspaceOverview {
  totalProjects: number;
  totalVersions: number;
  avgAlignmentPct: number;
  totalConfirmed: number;
  totalUnclear: number;
  totalMissing: number;
  totalOpenConflicts: number;
  totalOpenDecisions: number;
  readyCount: number;
  needsReviewCount: number;
  inConflictCount: number;
  pipelineCostMin: number;
  pipelineCostMax: number;
  pipelineHoursMin: number;
  pipelineHoursMax: number;
  projectRows: DashboardProjectRow[];
  actionQueue: ActionQueueEntry[];
  categoryGaps: PortfolioCategoryGap[];
}

export function computeWorkspaceOverview(
  projects: ScopeProject[],
  hourlyRate = 60
): WorkspaceOverview {
  const safeRate = Number.isFinite(hourlyRate) && hourlyRate >= 0 ? hourlyRate : 60;

  let totalVersions = 0;
  let alignmentSum = 0;
  let totalConfirmed = 0;
  let totalUnclear = 0;
  let totalMissing = 0;
  let totalOpenConflicts = 0;
  let readyCount = 0;
  let needsReviewCount = 0;
  let inConflictCount = 0;
  let pipelineCostMin = 0;
  let pipelineCostMax = 0;
  let pipelineHoursMin = 0;
  let pipelineHoursMax = 0;

  const projectRows: DashboardProjectRow[] = [];
  const conflictQueue: ActionQueueEntry[] = [];
  const unclearQueue: ActionQueueEntry[] = [];
  const missingQueue: ActionQueueEntry[] = [];
  const catMap = new Map<ItemCategory, { confirmed: number; unclear: number; missing: number }>();

  for (const project of projects) {
    if (!project.versions.length) continue;
    const latest = project.versions[project.versions.length - 1];
    const metrics = computeBriefMetrics(latest, project.versions.length);
    const est = computeScopeEstimate(latest, { hourlyRate: safeRate, currency: 'USD' });

    const openDecisions = metrics.unclear + metrics.missing + metrics.openConflicts;
    const status: ProjectReadiness =
      metrics.openConflicts > 0
        ? 'conflict'
        : openDecisions > 0 || metrics.totalItems === 0
          ? 'review'
          : 'ready';

    if (status === 'conflict') inConflictCount += 1;
    else if (status === 'ready') readyCount += 1;
    else needsReviewCount += 1;

    totalVersions += project.versions.length;
    alignmentSum += metrics.clarityPct;
    totalConfirmed += metrics.confirmed;
    totalUnclear += metrics.unclear;
    totalMissing += metrics.missing;
    totalOpenConflicts += metrics.openConflicts;
    pipelineCostMin += est.totalCostMin;
    pipelineCostMax += est.totalCostMax;
    pipelineHoursMin += est.totalHoursMin;
    pipelineHoursMax += est.totalHoursMax;

    projectRows.push({
      id: project.id,
      name: project.name,
      clientName: project.clientName,
      latestVersionId: latest.id,
      versionNumber: latest.versionNumber,
      versionLabel: latest.label,
      versionCount: project.versions.length,
      updatedAt: project.updatedAt,
      alignmentPct: metrics.clarityPct,
      confirmed: metrics.confirmed,
      unclear: metrics.unclear,
      missing: metrics.missing,
      openConflicts: metrics.openConflicts,
      openDecisions,
      totalItems: metrics.totalItems,
      status,
      quoteMin: est.totalCostMin,
      quoteMax: est.totalCostMax,
      hoursMin: est.totalHoursMin,
      hoursMax: est.totalHoursMax,
      riskBufferPct: est.riskBufferPct,
    });

    for (const conflict of latest.conflicts) {
      if (!conflict.resolved) {
        conflictQueue.push({
          id: `${project.id}:${conflict.id}`,
          projectId: project.id,
          projectName: project.name,
          kind: 'conflict',
          title: conflict.summary,
          question: conflict.question,
          targetView: 'workbench',
        });
      }
    }

    for (const item of latest.items) {
      const bucket = catMap.get(item.category) ?? { confirmed: 0, unclear: 0, missing: 0 };
      bucket[item.bucket] += 1;
      catMap.set(item.category, bucket);

      if (item.bucket === 'unclear') {
        unclearQueue.push({
          id: `${project.id}:${item.id}`,
          projectId: project.id,
          projectName: project.name,
          kind: 'unclear',
          title: item.title,
          question: item.question || item.detail,
          targetView: 'reply',
        });
      } else if (item.bucket === 'missing') {
        missingQueue.push({
          id: `${project.id}:${item.id}`,
          projectId: project.id,
          projectName: project.name,
          kind: 'missing',
          title: item.title,
          question: item.question || item.detail,
          targetView: 'reply',
        });
      }
    }
  }

  projectRows.sort((a, b) => {
    const rank = (s: ProjectReadiness) => (s === 'conflict' ? 0 : s === 'review' ? 1 : 2);
    if (rank(a.status) !== rank(b.status)) return rank(a.status) - rank(b.status);
    if (a.openDecisions !== b.openDecisions) return b.openDecisions - a.openDecisions;
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  const categoryGaps: PortfolioCategoryGap[] = Array.from(catMap.entries())
    .map(([category, counts]) => ({
      category,
      label: CATEGORY_LABELS[category] ?? category,
      confirmed: counts.confirmed,
      unclear: counts.unclear,
      missing: counts.missing,
      total: counts.confirmed + counts.unclear + counts.missing,
      openCount: counts.unclear + counts.missing,
    }))
    .sort((a, b) => b.openCount - a.openCount || b.total - a.total);

  const count = projectRows.length;

  return {
    totalProjects: count,
    totalVersions,
    avgAlignmentPct: count > 0 ? Math.round(alignmentSum / count) : 0,
    totalConfirmed,
    totalUnclear,
    totalMissing,
    totalOpenConflicts,
    totalOpenDecisions: totalUnclear + totalMissing + totalOpenConflicts,
    readyCount,
    needsReviewCount,
    inConflictCount,
    pipelineCostMin,
    pipelineCostMax,
    pipelineHoursMin,
    pipelineHoursMax,
    projectRows,
    actionQueue: [...conflictQueue, ...unclearQueue, ...missingQueue].slice(0, 8),
    categoryGaps,
  };
}
