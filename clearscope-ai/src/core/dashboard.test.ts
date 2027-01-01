import test from 'node:test';
import assert from 'node:assert/strict';
import { computeWorkspaceOverview } from './dashboard.ts';
import type { ScopeProject } from './types.ts';

function makeProject(overrides: Partial<ScopeProject> & Pick<ScopeProject, 'id' | 'name'>): ScopeProject {
  return {
    updatedAt: '2027-01-01T00:00:00.000Z',
    versions: [],
    ...overrides,
  };
}

test('computeWorkspaceOverview returns zeroes cleanly for empty workspace', () => {
  const overview = computeWorkspaceOverview([]);
  assert.equal(overview.totalProjects, 0);
  assert.equal(overview.avgAlignmentPct, 0);
  assert.equal(overview.pipelineCostMin, 0);
  assert.equal(overview.actionQueue.length, 0);
  assert.equal(overview.categoryGaps.length, 0);
});

test('computeWorkspaceOverview ranks conflicted projects first and aggregates pipeline totals', () => {
  const readyProject = makeProject({
    id: 'p_ready',
    name: 'Ready Brief',
    updatedAt: '2027-01-02T00:00:00.000Z',
    versions: [
      {
        id: 'v1',
        versionNumber: 1,
        label: 'Signed',
        createdAt: '2027-01-02T00:00:00.000Z',
        sourceText: 'We need a landing page.',
        engine: 'rule-based',
        items: [
          {
            id: 'i1',
            title: 'Landing page',
            detail: 'Single page',
            bucket: 'confirmed',
            category: 'deliverable',
            quote: 'landing page',
            origin: 'initial',
            quoteStatus: 'verified',
            approved: true,
          },
        ],
        conflicts: [],
        injectionAlert: { detected: false, matches: [], message: '' },
      },
    ],
  });

  const conflictProject = makeProject({
    id: 'p_conflict',
    name: 'Conflict Brief',
    updatedAt: '2027-01-01T00:00:00.000Z',
    versions: [
      {
        id: 'v1',
        versionNumber: 1,
        label: 'Draft',
        createdAt: '2027-01-01T00:00:00.000Z',
        sourceText: 'No online payments. Also pay at checkout.',
        engine: 'rule-based',
        items: [
          {
            id: 'i2',
            title: 'Timeline',
            detail: 'TBD',
            bucket: 'unclear',
            category: 'timeline',
            question: 'When should we launch?',
            origin: 'initial',
            quoteStatus: 'not_applicable',
            approved: false,
          },
          {
            id: 'i3',
            title: 'Budget range',
            detail: 'Missing',
            bucket: 'missing',
            category: 'budget',
            question: 'What is the budget?',
            origin: 'initial',
            quoteStatus: 'not_applicable',
            approved: false,
          },
        ],
        conflicts: [
          {
            id: 'c1',
            summary: 'Payments contradiction',
            question: 'Are online payments included?',
            statementA: { label: 'A', quote: 'No online payments', origin: 'initial' },
            statementB: { label: 'B', quote: 'pay at checkout', origin: 'initial' },
            resolved: false,
          },
        ],
        injectionAlert: { detected: false, matches: [], message: '' },
      },
    ],
  });

  const overview = computeWorkspaceOverview([readyProject, conflictProject], 100);
  assert.equal(overview.totalProjects, 2);
  assert.equal(overview.readyCount, 1);
  assert.equal(overview.inConflictCount, 1);
  assert.equal(overview.totalOpenConflicts, 1);
  assert.equal(overview.totalOpenDecisions, 3);
  assert.equal(overview.projectRows[0].id, 'p_conflict');
  assert.equal(overview.actionQueue[0].kind, 'conflict');
  assert.ok(overview.pipelineCostMax > overview.pipelineCostMin);
  assert.ok(overview.categoryGaps.length >= 2);
});
