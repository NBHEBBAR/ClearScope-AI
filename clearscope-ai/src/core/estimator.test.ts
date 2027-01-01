import test from 'node:test';
import assert from 'node:assert/strict';
import { computeScopeEstimate, extractStatedBudget, formatEstimateMarkdown } from './estimator';
import { extractBriefRuleBased, mergeClientReplyRuleBased } from './engine';
import type { BriefVersion } from './types';

function makeVersion(sourceText: string, replyText?: string): BriefVersion {
  const extracted = extractBriefRuleBased(sourceText);
  const v1: BriefVersion = {
    id: 'ver_test_1',
    versionNumber: 1,
    label: 'Initial',
    createdAt: '2027-01-01T09:00:00.000Z',
    sourceText,
    engine: 'rule-based',
    items: extracted.items,
    conflicts: extracted.conflicts,
    injectionAlert: extracted.injectionAlert,
  };
  if (!replyText) return v1;
  const merged = mergeClientReplyRuleBased(v1, replyText);
  return {
    ...v1,
    id: 'ver_test_2',
    versionNumber: 2,
    replyText,
    items: merged.nextItems,
    conflicts: merged.nextConflicts,
  };
}

test('computeScopeEstimate computes risk buffer strictly from open decisions and conflicts', () => {
  const v1 = makeVersion('We need a clean landing page with a contact form soon.');
  const est1 = computeScopeEstimate(v1, { hourlyRate: 50, currency: 'USD' });

  assert.ok(est1.baseHoursMin > 0);
  assert.ok(est1.totalHoursMax >= est1.totalHoursMin);
  assert.ok(est1.riskBufferPct > 0);
  assert.equal(est1.phases.length, 4);
  assert.equal(est1.phases.reduce((sum, p) => sum + p.sharePct, 0), 100);

  // Resolving items in a reply must lower the risk buffer percentage
  const v2 = makeVersion(
    'We need a clean landing page with a contact form soon.',
    '5 pages by March 15. Minimalist style. We will provide all copy and photos. Budget is $4,000. Sign-off when mobile responsive.'
  );
  const est2 = computeScopeEstimate(v2, { hourlyRate: 50, currency: 'USD' });
  assert.ok(est2.riskBufferPct < est1.riskBufferPct);
  assert.equal(est2.statedBudgetAmount, 4000);
  assert.equal(est2.statedBudgetCurrency, 'USD');
});

test('extractStatedBudget supports multiple currencies and k-suffix', () => {
  const eurVer = makeVersion('Website with contact form. Budget is €3,500.');
  const eur = extractStatedBudget(eurVer);
  assert.equal(eur?.currency, 'EUR');
  assert.equal(eur?.amount, 3500);

  const inrVer = makeVersion('Website with contact form. Budget is ₹80k.');
  const inr = extractStatedBudget(inrVer);
  assert.equal(inr?.currency, 'INR');
  assert.equal(inr?.amount, 80000);
});

test('computeScopeEstimate detects conflicts and raises contingency buffer', () => {
  const conflictVer = makeVersion(
    'Online store with shopping cart. No online payments. Also pay at checkout by card.'
  );
  const est = computeScopeEstimate(conflictVer, { hourlyRate: 60, currency: 'USD' });
  assert.ok(est.openConflictCount >= 1);
  assert.ok(est.riskBufferPct >= 12);
});

test('formatEstimateMarkdown outputs clean proposal summary', () => {
  const v = makeVersion('Website with 4 pages and contact form. Budget is $3,000.');
  const est = computeScopeEstimate(v, { hourlyRate: 60, currency: 'USD' });
  const md = formatEstimateMarkdown('Demo Site', v, est, { hourlyRate: 60, currency: 'USD' });
  assert.ok(md.includes('Demo Site — Scope Estimate'));
  assert.ok(md.includes('Line Items'));
  assert.ok(md.includes('Delivery Phases'));
});
