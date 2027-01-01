import type { BriefItem, BriefVersion, ItemCategory } from './types.ts';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR';

export const CURRENCY_SYMBOL: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
};

export interface EstimateConfig {
  hourlyRate: number;
  currency: CurrencyCode;
}

export interface EstimateLineItem {
  id: string;
  title: string;
  category: ItemCategory;
  bucket: BriefItem['bucket'];
  hoursMin: number;
  hoursMax: number;
  costMin: number;
  costMax: number;
  rationale: string;
}

export interface MilestonePhase {
  phaseNumber: number;
  name: string;
  sharePct: number;
  hoursMin: number;
  hoursMax: number;
  costMin: number;
  costMax: number;
}

export type BudgetFitStatus = 'none' | 'within' | 'tight' | 'over';

export interface ScopeEstimate {
  lines: EstimateLineItem[];
  baseHoursMin: number;
  baseHoursMax: number;
  riskBufferPct: number;
  bufferHoursMin: number;
  bufferHoursMax: number;
  totalHoursMin: number;
  totalHoursMax: number;
  totalCostMin: number;
  totalCostMax: number;
  statedBudgetAmount: number | null;
  statedBudgetCurrency: CurrencyCode | null;
  statedBudgetQuote: string | null;
  budgetFit: BudgetFitStatus;
  budgetDelta: number | null;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  phases: MilestonePhase[];
  openDecisionCount: number;
  openConflictCount: number;
}

const BASE_HOURS_BY_CATEGORY: Record<ItemCategory, [number, number]> = {
  deliverable: [8, 14],
  feature: [5, 10],
  constraint: [2, 5],
  timeline: [0, 0],
  responsibility: [2, 4],
  style: [3, 7],
  budget: [0, 0],
  acceptance: [2, 5],
};

function computeItemHours(item: BriefItem): { min: number; max: number; rationale: string } {
  const text = `${item.title} ${item.detail} ${item.quote ?? ''}`.toLowerCase();

  // Check explicit page counts first
  const pageWordMap: Record<string, number> = {
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
  };
  const pageMatch = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+pages?\b/i.exec(text);
  if (pageMatch && item.category === 'deliverable') {
    const raw = pageMatch[1].toLowerCase();
    const count = pageWordMap[raw] ?? Math.min(20, Math.max(1, Number(raw) || 1));
    return {
      min: count * 3,
      max: count * 5,
      rationale: `${count} page${count === 1 ? '' : 's'} × 3–5 hrs`,
    };
  }

  if (/\b(?:mobile\s+app|ios\s+and\s+android)\b/i.test(text)) {
    return { min: 40, max: 72, rationale: 'Multi-screen mobile app scope' };
  }
  if (/\b(?:checkout|shopping\s+cart|payment\s+gateway|stripe|razorpay)\b/i.test(text)) {
    if (/\bno\s+(?:online\s+payments?|payment\s+gateway)\b/i.test(text)) {
      return { min: 1, max: 2, rationale: 'Offline payment note & setup' };
    }
    return { min: 8, max: 16, rationale: 'Cart, checkout & payment verification' };
  }
  if (/\b(?:login|member\s+portal|customer\s+portal|user\s+accounts?|auth)\b/i.test(text)) {
    return { min: 8, max: 14, rationale: 'Auth flow, sessions & access states' };
  }
  if (/\b(?:booking|scheduling|appointment)\b/i.test(text)) {
    return { min: 6, max: 12, rationale: 'Calendar form & confirmation flow' };
  }
  if (/\b(?:catalog|product\s+list|menu\s+items?)\b/i.test(text)) {
    return { min: 5, max: 10, rationale: 'Structured listing & detail views' };
  }
  if (/\bcontact\s+form\b/i.test(text)) {
    return { min: 2, max: 4, rationale: 'Validated form & delivery hook' };
  }
  if (/\b(?:blog|articles?|cms|news\s+feed)\b/i.test(text)) {
    return { min: 6, max: 11, rationale: 'Content listing, reader view & publishing' };
  }
  if (item.category === 'timeline' || item.category === 'budget') {
    return { min: 0, max: 0, rationale: 'Affects schedule/risk buffer' };
  }
  if (item.category === 'responsibility' && item.bucket === 'missing') {
    return { min: 3, max: 6, rationale: 'Assumed copy/asset prep until owner confirmed' };
  }

  const [min, max] = BASE_HOURS_BY_CATEGORY[item.category] ?? [3, 6];
  const label =
    item.bucket === 'confirmed'
      ? `Quoted ${item.category}`
      : item.bucket === 'unclear'
        ? `Unclear ${item.category}`
        : `Missing ${item.category}`;
  return { min, max, rationale: label };
}

/**
 * Extracts a numeric budget ceiling and currency if stated in any confirmed item or source text.
 */
export function extractStatedBudget(
  version: BriefVersion
): { amount: number; currency: CurrencyCode; quote: string } | null {
  const candidates: string[] = [];
  for (const item of version.items) {
    if (item.category === 'budget' && item.bucket === 'confirmed' && item.quote) {
      candidates.push(item.quote);
    }
  }
  if (version.replyText) candidates.push(version.replyText);
  if (version.sourceText) candidates.push(version.sourceText);

  for (const text of candidates) {
    const symMatch = /([$€£₹])\s?(\d[\d,]*(?:\.\d{1,2})?)(k)?/i.exec(text);
    if (symMatch) {
      const symbol = symMatch[1];
      let num = Number(symMatch[2].replace(/,/g, ''));
      if (symMatch[3]) num *= 1000;
      if (Number.isFinite(num) && num > 0) {
        const currency: CurrencyCode =
          symbol === '€' ? 'EUR' : symbol === '£' ? 'GBP' : symbol === '₹' ? 'INR' : 'USD';
        return { amount: Math.round(num), currency, quote: symMatch[0].trim() };
      }
    }
    const codeMatch = /\b(\d[\d,]*)\s*(usd|eur|gbp|inr)\b/i.exec(text);
    if (codeMatch) {
      const num = Number(codeMatch[1].replace(/,/g, ''));
      const currency = codeMatch[2].toUpperCase() as CurrencyCode;
      if (Number.isFinite(num) && num > 0) {
        return { amount: Math.round(num), currency, quote: codeMatch[0].trim() };
      }
    }
  }
  return null;
}

/**
 * Pure deterministic scope estimator driven strictly by real BriefVersion items and open decisions.
 */
export function computeScopeEstimate(
  version: BriefVersion,
  config: EstimateConfig
): ScopeEstimate {
  const rate = Math.max(0, Number.isFinite(config.hourlyRate) ? config.hourlyRate : 60);

  const lines: EstimateLineItem[] = [];
  let baseHoursMin = 0;
  let baseHoursMax = 0;

  for (const item of version.items) {
    const { min, max, rationale } = computeItemHours(item);
    if (min === 0 && max === 0) continue;
    baseHoursMin += min;
    baseHoursMax += max;
    lines.push({
      id: item.id,
      title: item.title,
      category: item.category,
      bucket: item.bucket,
      hoursMin: min,
      hoursMax: max,
      costMin: Math.round(min * rate),
      costMax: Math.round(max * rate),
      rationale,
    });
  }

  const unclearCount = version.items.filter((i) => i.bucket === 'unclear').length;
  const missingCount = version.items.filter((i) => i.bucket === 'missing').length;
  const openConflictCount = version.conflicts.filter((c) => !c.resolved).length;
  const openDecisionCount = unclearCount + missingCount;

  // Transparent risk contingency strictly derived from open items:
  // 5% per unclear, 4% per missing, 12% per unresolved conflict (capped at 50%)
  const riskBufferPct = Math.min(
    50,
    unclearCount * 5 + missingCount * 4 + openConflictCount * 12
  );

  const bufferHoursMin = Math.round((baseHoursMin * riskBufferPct) / 100);
  const bufferHoursMax = Math.round((baseHoursMax * riskBufferPct) / 100);
  const totalHoursMin = baseHoursMin + bufferHoursMin;
  const totalHoursMax = baseHoursMax + bufferHoursMax;
  const totalCostMin = Math.round(totalHoursMin * rate);
  const totalCostMax = Math.round(totalHoursMax * rate);

  const stated = extractStatedBudget(version);
  let budgetFit: BudgetFitStatus = 'none';
  let budgetDelta: number | null = null;
  if (stated) {
    budgetDelta = stated.amount - totalCostMax;
    if (stated.amount >= totalCostMax) {
      budgetFit = 'within';
    } else if (stated.amount >= totalCostMin) {
      budgetFit = 'tight';
    } else {
      budgetFit = 'over';
    }
  }

  // Assuming ~5 focused build hours per workday
  const estimatedDaysMin = totalHoursMin > 0 ? Math.max(1, Math.ceil(totalHoursMin / 5)) : 0;
  const estimatedDaysMax = totalHoursMax > 0 ? Math.max(estimatedDaysMin, Math.ceil(totalHoursMax / 5)) : 0;

  const phaseDefs: Array<{ phaseNumber: number; name: string; sharePct: number }> = [
    { phaseNumber: 1, name: 'Alignment & Wireframes', sharePct: 15 },
    { phaseNumber: 2, name: 'Visual Design', sharePct: 25 },
    { phaseNumber: 3, name: 'Build & Integrations', sharePct: 45 },
    { phaseNumber: 4, name: 'QA & Launch', sharePct: 15 },
  ];

  const phases: MilestonePhase[] = phaseDefs.map((p) => {
    const hMin = Math.round((totalHoursMin * p.sharePct) / 100);
    const hMax = Math.round((totalHoursMax * p.sharePct) / 100);
    return {
      ...p,
      hoursMin: hMin,
      hoursMax: hMax,
      costMin: Math.round(hMin * rate),
      costMax: Math.round(hMax * rate),
    };
  });

  return {
    lines,
    baseHoursMin,
    baseHoursMax,
    riskBufferPct,
    bufferHoursMin,
    bufferHoursMax,
    totalHoursMin,
    totalHoursMax,
    totalCostMin,
    totalCostMax,
    statedBudgetAmount: stated?.amount ?? null,
    statedBudgetCurrency: stated?.currency ?? null,
    statedBudgetQuote: stated?.quote ?? null,
    budgetFit,
    budgetDelta,
    estimatedDaysMin,
    estimatedDaysMax,
    phases,
    openDecisionCount,
    openConflictCount,
  };
}

export function formatEstimateMarkdown(
  projectName: string,
  version: BriefVersion,
  estimate: ScopeEstimate,
  config: EstimateConfig
): string {
  const sym = CURRENCY_SYMBOL[config.currency];
  const fmt = (n: number) => `${sym}${n.toLocaleString('en-US')}`;

  const lines: string[] = [
    `# ${projectName} — Scope Estimate (v${version.versionNumber})`,
    '',
    `- **Estimated effort:** ${estimate.totalHoursMin}–${estimate.totalHoursMax} hours (${estimate.estimatedDaysMin}–${estimate.estimatedDaysMax} build days)`,
    `- **Quote range:** ${fmt(estimate.totalCostMin)}–${fmt(estimate.totalCostMax)} at ${fmt(config.hourlyRate)}/hr`,
    `- **Uncertainty buffer:** +${estimate.riskBufferPct}% (${estimate.openDecisionCount} open item${estimate.openDecisionCount === 1 ? '' : 's'}, ${estimate.openConflictCount} conflict${estimate.openConflictCount === 1 ? '' : 's'})`,
  ];

  if (estimate.statedBudgetAmount !== null) {
    lines.push(
      `- **Stated budget:** ${estimate.statedBudgetQuote ?? fmt(estimate.statedBudgetAmount)} (${estimate.budgetFit.toUpperCase()})`
    );
  }

  lines.push('', '## Line Items');
  for (const l of estimate.lines) {
    lines.push(`- **${l.title}** (${l.bucket}): ${l.hoursMin}–${l.hoursMax} hrs · ${fmt(l.costMin)}–${fmt(l.costMax)}`);
  }

  lines.push('', '## Delivery Phases');
  for (const p of estimate.phases) {
    lines.push(`- **0${p.phaseNumber}. ${p.name}** (${p.sharePct}%): ${p.hoursMin}–${p.hoursMax} hrs · ${fmt(p.costMin)}–${fmt(p.costMax)}`);
  }

  return lines.join('\n');
}
