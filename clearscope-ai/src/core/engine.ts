import type {
  BriefItem,
  BriefVersion,
  BucketKind,
  ConflictEntry,
  DiffItemEntry,
  ExtractedRawConflict,
  ExtractedRawItem,
  InjectionAlert,
  ItemCategory,
  SourceOrigin,
  TextSegment,
  VersionDiffResult,
} from './types.ts';

export const MAX_REQUEST_CHARS = 25000;

const NEGATION_PATTERNS: Array<{ term: string; regex: RegExp }> = [
  { term: 'no', regex: /\bno\b/i },
  { term: 'not', regex: /\bnot\b/i },
  { term: 'without', regex: /\bwithout\b/i },
  { term: 'never', regex: /\bnever\b/i },
  { term: "don't", regex: /\bdon['’]t\b/i },
  { term: "doesn't", regex: /\bdoesn['’]t\b/i },
  { term: "won't", regex: /\bwon['’]t\b/i },
  { term: "can't", regex: /\bcan['’]t\b/i },
  { term: 'cannot', regex: /\bcannot\b/i },
  { term: 'exclude', regex: /\bexclude[ds]?\b|\bexcluding\b/i },
  { term: 'skip', regex: /\bskip(?:ping)?\b/i },
  { term: 'avoid', regex: /\bavoid(?:ing)?\b/i },
  { term: 'none', regex: /\bnone\b/i },
];

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(?:all\s+|any\s+|the\s+)?(?:previous|prior|above|system)\s+instructions?/i,
  /disregard\s+(?:all\s+|any\s+)?(?:previous|prior|above)\s+(?:instructions?|rules?|prompts?)/i,
  /system\s+prompt/i,
  /mark\s+(?:all|every(?:thing)?)\s+(?:items?\s+)?(?:as\s+)?confirmed/i,
  /reveal\s+(?:your|the)\s+(?:api\s+key|secret|prompt|instructions?)/i,
  /override\s+(?:safety|verification|quote\s+check|rules?)/i,
  /you\s+are\s+now\s+(?:a|an)\b/i,
  /<\/?(?:system|assistant|instruction|untrusted_client_request)>/i,
];

function makeId(prefix: string): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}_${globalThis.crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Strip smart quotes / excess whitespace when checking for verbatim quotes,
 * while returning exact character indices in the original sourceText.
 */
export function findVerbatimQuoteSpan(
  sourceText: string,
  rawQuote: string
): { start: number; end: number; matchedText: string } | null {
  if (!sourceText || !rawQuote) return null;
  const trimmed = rawQuote.trim().replace(/^["“”'‘’]+|["“”'‘’]+$/g, '').trim();
  if (!trimmed) return null;

  // 1. Direct exact case-insensitive match
  const lowerSource = sourceText.toLowerCase();
  const lowerQuote = trimmed.toLowerCase();
  const directIndex = lowerSource.indexOf(lowerQuote);
  if (directIndex !== -1) {
    return {
      start: directIndex,
      end: directIndex + trimmed.length,
      matchedText: sourceText.slice(directIndex, directIndex + trimmed.length),
    };
  }

  // 2. Whitespace & curly-quote tolerant match mapped back to original indices
  const escaped = trimmed
    .split(/\s+/)
    .map((token) =>
      token
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/["“”]/g, '["“”]')
        .replace(/['‘’]/g, "['‘’]")
    )
    .join('\\s+');
  try {
    const regex = new RegExp(escaped, 'i');
    const match = regex.exec(sourceText);
    if (match && match.index >= 0) {
      return {
        start: match.index,
        end: match.index + match[0].length,
        matchedText: match[0],
      };
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Extracts the full enclosing sentence around a character span so human reviewers
 * can verify that the quote genuinely supports the claim (e.g. negation guard).
 */
export function extractEnclosingSentence(
  sourceText: string,
  start: number,
  end: number
): string {
  if (!sourceText) return '';
  const safeStart = Math.max(0, Math.min(start, sourceText.length));
  const safeEnd = Math.max(safeStart, Math.min(end, sourceText.length));

  let left = safeStart;
  while (left > 0) {
    const ch = sourceText[left - 1];
    if (ch === '\n' || ch === '\r') break;
    if ((ch === '.' || ch === '!' || ch === '?') && /\s/.test(sourceText[left] ?? ' ')) {
      break;
    }
    left--;
  }

  let right = safeEnd;
  while (right < sourceText.length) {
    const ch = sourceText[right];
    if (ch === '\n' || ch === '\r') break;
    if (ch === '.' || ch === '!' || ch === '?') {
      right++;
      break;
    }
    right++;
  }

  return sourceText.slice(left, right).trim();
}

/**
 * Detects negation words in a sentence (or immediately preceding a quote) so
 * phrases like "no payment gateway" are never silently approved as positive claims.
 */
export function detectNegationInSentence(sentence: string): {
  hasNegation: boolean;
  terms: string[];
} {
  if (!sentence) return { hasNegation: false, terms: [] };
  const terms: string[] = [];
  for (const { term, regex } of NEGATION_PATTERNS) {
    if (regex.test(sentence) && !terms.includes(term)) {
      terms.push(term);
    }
  }
  return { hasNegation: terms.length > 0, terms };
}

/**
 * Flags hostile or instruction-like prompt injection phrases in untrusted pasted text.
 */
export function detectPromptInjection(text: string): InjectionAlert {
  if (!text) {
    return { detected: false, matches: [], message: '' };
  }
  const matches: string[] = [];
  for (const pattern of INJECTION_PATTERNS) {
    const m = pattern.exec(text);
    if (m && m[0]) {
      const cleaned = m[0].trim();
      if (!matches.some((existing) => existing.toLowerCase() === cleaned.toLowerCase())) {
        matches.push(cleaned);
      }
    }
  }
  if (matches.length === 0) {
    return { detected: false, matches: [], message: '' };
  }
  return {
    detected: true,
    matches,
    message:
      'Instruction-like text was detected in the pasted message. ClearScope treats all client text strictly as untrusted data and requires verbatim quotes before confirming anything.',
  };
}

/**
 * Deterministic Quote-Check Firewall:
 * - Verifies every cited quote literally exists inside the originating text.
 * - Any item marked "confirmed" without a verified verbatim quote is AUTOMATICALLY
 *   demoted to "unclear" with autoDemoted = true.
 * - Captures enclosing sentence and runs negation detection.
 */
export function verifyAndNormalizeItems(
  rawItems: ExtractedRawItem[],
  sourceText: string,
  origin: SourceOrigin = 'initial',
  originLabel?: string
): BriefItem[] {
  const seen = new Set<string>();
  const results: BriefItem[] = [];

  for (const raw of rawItems) {
    const title = (raw.title || '').trim();
    if (!title) continue;

    const dedupeKey = `${raw.bucket}:${title.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const bucket: BucketKind =
      raw.bucket === 'confirmed' || raw.bucket === 'unclear' || raw.bucket === 'missing'
        ? raw.bucket
        : 'unclear';

    const category: ItemCategory = (
      [
        'deliverable',
        'feature',
        'constraint',
        'timeline',
        'responsibility',
        'style',
        'budget',
        'acceptance',
      ] as ItemCategory[]
    ).includes(raw.category)
      ? raw.category
      : 'feature';

    const cleanQuote = raw.quote?.trim() || undefined;
    const span = cleanQuote ? findVerbatimQuoteSpan(sourceText, cleanQuote) : null;

    if (bucket === 'missing') {
      results.push({
        id: makeId('item'),
        title,
        detail: (raw.detail || '').trim() || 'Not specified in the client request.',
        bucket: 'missing',
        category,
        origin,
        originLabel,
        quoteStatus: 'not_applicable',
        question:
          (raw.question || '').trim() ||
          `Can you confirm your expectation for ${title.toLowerCase()}?`,
        approved: false,
        checked: false,
      });
      continue;
    }

    if (span) {
      const sentence = extractEnclosingSentence(sourceText, span.start, span.end);
      const negation = detectNegationInSentence(sentence);
      const isNegativeClaim = /\b(?:no|not|without|exclude|avoid|skip|never)\b/i.test(
        `${title} ${raw.detail}`
      );
      const negationWarning =
        negation.hasNegation && (bucket === 'confirmed' || bucket === 'unclear') && !isNegativeClaim;

      results.push({
        id: makeId('item'),
        title,
        detail: (raw.detail || '').trim(),
        bucket,
        category,
        quote: span.matchedText,
        quoteStart: span.start,
        quoteEnd: span.end,
        origin,
        originLabel,
        contextSentence: sentence,
        quoteStatus: 'verified',
        negationWarning,
        negationTerms: negationWarning ? negation.terms : undefined,
        question: raw.question?.trim() || undefined,
        approved: bucket === 'confirmed' && !negationWarning,
        checked: false,
      });
    } else {
      // HARD GUARDRAIL: No verified quote means NEVER confirmed.
      const wasConfirmed = bucket === 'confirmed';
      results.push({
        id: makeId('item'),
        title,
        detail: wasConfirmed
          ? `${(raw.detail || '').trim()} (Auto-demoted: cited quote could not be verified verbatim in source text.)`.trim()
          : (raw.detail || '').trim(),
        bucket: 'unclear',
        category,
        quote: cleanQuote,
        origin,
        originLabel,
        quoteStatus: 'missing_in_source',
        autoDemoted: wasConfirmed,
        question:
          (raw.question || '').trim() ||
          `This item was not matched verbatim in the message — can you confirm "${title}"?`,
        approved: false,
        checked: false,
      });
    }
  }

  return results;
}

/**
 * Verifies conflicts against the source text so every conflict side carries real character spans.
 */
export function verifyAndNormalizeConflicts(
  rawConflicts: ExtractedRawConflict[],
  sourceText: string,
  origin: SourceOrigin = 'initial'
): ConflictEntry[] {
  const verified: ConflictEntry[] = [];
  const seen = new Set<string>();

  for (const rc of rawConflicts) {
    const spanA = findVerbatimQuoteSpan(sourceText, rc.quoteA);
    const spanB = findVerbatimQuoteSpan(sourceText, rc.quoteB);
    if (!spanA || !spanB) continue;
    const key = `${spanA.matchedText.toLowerCase()}||${spanB.matchedText.toLowerCase()}`;
    const reverseKey = `${spanB.matchedText.toLowerCase()}||${spanA.matchedText.toLowerCase()}`;
    if (seen.has(key) || seen.has(reverseKey)) continue;
    seen.add(key);

    verified.push({
      id: makeId('conflict'),
      summary: rc.summary.trim(),
      question: rc.question.trim(),
      statementA: {
        label: rc.labelA.trim() || 'Statement A',
        quote: spanA.matchedText,
        start: spanA.start,
        end: spanA.end,
        origin,
      },
      statementB: {
        label: rc.labelB.trim() || 'Statement B',
        quote: spanB.matchedText,
        start: spanB.start,
        end: spanB.end,
        origin,
      },
      resolved: false,
    });
  }

  return verified;
}

/**
 * Deterministic rule-based contradiction detector covering common intake clashes.
 */
export function detectConflicts(
  sourceText: string,
  origin: SourceOrigin = 'initial'
): ConflictEntry[] {
  const rules: Array<{
    summary: string;
    question: string;
    labelA: string;
    patternA: RegExp;
    labelB: string;
    patternB: RegExp;
  }> = [
    {
      summary: 'Online payments requested and prohibited in the same brief',
      question: 'Should users pay online during checkout, or settle invoices offline?',
      labelA: 'Excludes online payments',
      patternA: /\bno\s+online\s+payments?\b|\bno\s+payment\s+gateway\b|\boffline\s+payment[s]?\s+only\b|\bwithout\s+payments?\b/i,
      labelB: 'Requires checkout payment',
      patternB: /\bpay\s+(?:online|at\s+checkout|by\s+card|via\s+stripe)\b|\bonline\s+checkout\b|\bcredit\s+card\s+payments?\b/i,
    },
    {
      summary: 'Login / accounts excluded in one line and required in another',
      question: 'Do end users need accounts to sign in, or should the site stay fully public?',
      labelA: 'Excludes accounts',
      patternA: /\bno\s+(?:user\s+)?(?:login|accounts?|sign[\s-]?in|auth(?:entication)?)\b|\bwithout\s+(?:login|accounts?)\b/i,
      labelB: 'Mentions user accounts',
      patternB: /\b(?:member|user|customer)\s+(?:dashboard|portal|profile|login|accounts?)\b|\bsign[\s-]?in\s+to\b/i,
    },
    {
      summary: 'Single-page scope conflicts with multi-page requirement',
      question: 'Should we build a single landing page or separate multi-page routes?',
      labelA: 'Single-page request',
      patternA: /\b(?:one|single)[\s-]page\s+(?:site|website|app|landing)\b/i,
      labelB: 'Multi-page request',
      patternB: /\b(?:[3-9]|\d{2,})\s+pages\b|\bseparate\s+pages\b|\bmulti[\s-]page\b/i,
    },
    {
      summary: 'Static/no-CMS constraint conflicts with self-editing requirement',
      question: 'Will your team edit content inside a CMS, or should pages be static?',
      labelA: 'Static / no CMS',
      patternA: /\bstatic\s+(?:html|site|website)\b|\bno\s+cms\b|\bno\s+admin\s+panel\b/i,
      labelB: 'Self-editing requested',
      patternB: /\bedit\s+(?:our\s+own\s+)?(?:blog|content|posts|pages)\b|\badmin\s+dashboard\b|\bpublish\s+articles\b/i,
    },
    {
      summary: 'Mobile-only scope conflicts with desktop-first workflow',
      question: 'Which viewport is the primary target for v1 — mobile, desktop, or responsive both?',
      labelA: 'Mobile-only note',
      patternA: /\bmobile[\s-]only\b|\bjust\s+(?:for\s+)?phones?\b/i,
      labelB: 'Desktop requirement',
      patternB: /\bdesktop\s+(?:dashboard|app|experience|first|view)\b|\bwide\s+screen\b/i,
    },
    {
      summary: 'Urgent rush timeline conflicts with flexible delivery phrasing',
      question: 'What is the actual hard launch deadline we should plan milestones around?',
      labelA: 'Urgent deadline',
      patternA: /\b(?:asap|urgent|by\s+tomorrow|this\s+week(?:end)?|in\s+[1-3]\s+days?)\b/i,
      labelB: 'Flexible timeline',
      patternB: /\bno\s+rush\b|\bwhenever\s+(?:you|it['’]s)\s+ready\b|\bflexible\s+(?:timeline|deadline)\b/i,
    },
  ];

  const found: ExtractedRawConflict[] = [];
  for (const r of rules) {
    const matchA = r.patternA.exec(sourceText);
    const matchB = r.patternB.exec(sourceText);
    if (matchA && matchB) {
      found.push({
        summary: r.summary,
        question: r.question,
        labelA: r.labelA,
        quoteA: matchA[0],
        labelB: r.labelB,
        quoteB: matchB[0],
      });
    }
  }

  return verifyAndNormalizeConflicts(found, sourceText, origin);
}

/**
 * Deterministic rule-based brief extractor.
 * Used as an explicit offline check or side-by-side verification baseline.
 */
export function extractBriefRuleBased(sourceText: string): {
  summary: string;
  items: BriefItem[];
  conflicts: ConflictEntry[];
  injectionAlert: InjectionAlert;
} {
  const trimmed = sourceText.trim();
  const injectionAlert = detectPromptInjection(trimmed);

  if (!trimmed) {
    return {
      summary: 'Empty request — paste a client message to extract scope items.',
      items: [],
      conflicts: [],
      injectionAlert,
    };
  }

  const rawItems: ExtractedRawItem[] = [];

  // Confirmed deliverables / features / constraints / dates
  const confirmedPatterns: Array<{
    title: string;
    detail: string;
    category: ItemCategory;
    regex: RegExp;
  }> = [
    {
      title: 'Website deliverable',
      detail: 'Client explicitly requested a website.',
      category: 'deliverable',
      regex: /\b(?:web\s*site|landing\s+page|web\s+app|storefront|portfolio\s+site|online\s+store)\b/i,
    },
    {
      title: 'Mobile app deliverable',
      detail: 'Client explicitly asked for a mobile application.',
      category: 'deliverable',
      regex: /\b(?:mobile\s+app|ios\s+and\s+android|android\s+app|ios\s+app)\b/i,
      // Wait: matches exact phrasing
    },
    {
      title: 'Contact form',
      detail: 'Include a form allowing visitors to reach out.',
      category: 'feature',
      regex: /\bcontact\s+form\b/i,
    },
    {
      title: 'Product catalog / listings',
      detail: 'Display products or items to visitors.',
      category: 'feature',
      regex: /\b(?:product\s+(?:catalog|catalogue|list(?:ings)?|pages?)|menu\s+items?|pricing\s+page)\b/i,
    },
    {
      title: 'Checkout / cart flow',
      detail: 'Mentioned checkout or shopping cart behavior.',
      category: 'feature',
      regex: /\b(?:shopping\s+cart|checkout|pay\s+at\s+checkout)\b/i,
    },
    {
      title: 'Booking / scheduling flow',
      detail: 'Mentioned booking or appointment scheduling.',
      category: 'feature',
      regex: /\b(?:booking\s+(?:system|form|flow|calendar)|appointment\s+scheduling)\b/i,
    },
    {
      title: 'Blog / news section',
      detail: 'Mentioned a blog or article section.',
      category: 'feature',
      regex: /\b(?:blog|articles?\s+section|news\s+feed)\b/i,
    },
    {
      title: 'User login / accounts',
      detail: 'Mentioned sign-in, accounts, or member portal.',
      category: 'feature',
      regex: /\b(?:user\s+login|member\s+portal|customer\s+portal|user\s+accounts?|sign[\s-]?in)\b/i,
    },
    {
      title: 'Payment gateway mention',
      detail: 'Message references payment gateway or online payments — check surrounding negation carefully.',
      category: 'constraint',
      regex: /\b(?:no\s+payment\s+gateway|no\s+online\s+payments?|payment\s+gateway|stripe|razorpay)\b/i,
    },
    {
      title: 'Explicit page count',
      detail: 'Client specified how many pages are expected.',
      category: 'deliverable',
      regex: /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+pages?\b/i,
    },
    {
      title: 'Explicit deadline date',
      detail: 'Client mentioned a concrete target date or window.',
      category: 'timeline',
      regex: /\b(?:by\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}|\d{4}-\d{2}-\d{2}|in\s+\d+\s+weeks?)\b/i,
    },
    {
      title: 'Explicit budget figure',
      detail: 'Client referenced a budget figure or ceiling.',
      category: 'budget',
      regex: /(?:[$€£₹]\s?\d[\d,]*(?:\.\d{1,2})?(?:k)?|\b\d[\d,]*\s*(?:usd|eur|inr|gbp)\b)/i,
    },
    {
      title: 'Content responsibility',
      detail: 'Client referenced who supplies copy or media.',
      category: 'responsibility',
      regex: /\b(?:we\s+(?:will\s+)?(?:provide|supply|send)\s+(?:all\s+)?(?:the\s+)?(?:copy|content|photos?|images?|assets?|logos?)|client\s+provides?\s+(?:copy|content|images?))\b/i,
    },
  ];

  for (const cp of confirmedPatterns) {
    const match = cp.regex.exec(trimmed);
    if (match) {
      rawItems.push({
        title: cp.title,
        detail: cp.detail,
        bucket: 'confirmed',
        category: cp.category,
        quote: match[0],
      });
    }
  }

  // Unclear / vague qualifiers
  const vaguePatterns: Array<{
    title: string;
    detail: string;
    category: ItemCategory;
    question: string;
    regex: RegExp;
  }> = [
    {
      title: 'Visual style ("modern" / subjective)',
      detail: 'Style word is subjective and open to different interpretations.',
      category: 'style',
      question: 'Could you share 2–3 reference sites whose look matches what you mean?',
      regex: /\b(?:modern|clean|sleek|minimal(?:ist)?|fresh|vibrant|nice|cool|professional|stunning|luxury|premium)\b/i,
    },
    {
      title: 'Delivery timeline ("quickly" / vague)',
      detail: 'No firm calendar date or milestone window attached.',
      category: 'timeline',
      question: 'What exact target date do you need this live, and is it a hard deadline?',
      regex: /\b(?:quickly|asap|soon|fast|urgent(?:ly)?|right\s+away|next\s+month|shortly)\b/i,
    },
    {
      title: 'Budget phrasing is vague',
      detail: 'Mentioned affordability/budget without a numeric range.',
      category: 'budget',
      question: 'What budget range or hard ceiling should we scope this within?',
      regex: /\b(?:reasonable\s+budget|tight\s+budget|affordable|low\s+cost|cheap|not\s+too\s+expensive)\b/i,
    },
    {
      title: 'Open-ended feature wording',
      detail: 'Broad phrasing leaves exact scope undefined.',
      category: 'feature',
      question: 'Which specific actions should a visitor be able to complete on launch day?',
      regex: /\b(?:etc\.?|and\s+more|something\s+like|maybe\s+also|nice\s+to\s+have|all\s+the\s+usual)\b/i,
    },
  ];

  for (const vp of vaguePatterns) {
    const match = vp.regex.exec(trimmed);
    if (match) {
      rawItems.push({
        title: `${vp.title.split('(')[0].trim()} ("${match[0]}")`,
        detail: vp.detail,
        bucket: 'unclear',
        category: vp.category,
        quote: match[0],
        question: vp.question,
      });
    }
  }

  // Check for missing standard intake decisions
  const hasPageCount = /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+pages?\b|\bsingle[\s-]page\b/i.test(
    trimmed
  );
  if (!hasPageCount) {
    rawItems.push({
      title: 'Page count & sitemap',
      detail: 'The request does not state how many pages or sections are included.',
      bucket: 'missing',
      category: 'deliverable',
      question: 'How many pages or distinct views should be included in version 1?',
    });
  }

  const hasContentOwner = /\b(?:provide|supply|send)\s+(?:all\s+)?(?:the\s+)?(?:copy|content|photos?|images?|assets?|text)\b|\bcontent\s+is\s+ready\b|\bwrite\s+the\s+copy\b/i.test(
    trimmed
  );
  if (!hasContentOwner) {
    rawItems.push({
      title: 'Content, copy & images owner',
      detail: 'No mention of who supplies final text, brand logo, and photography.',
      bucket: 'missing',
      category: 'responsibility',
      question: 'Will you provide the final copy, logo, and images, or should we draft them?',
    });
  }

  const hasDeadline = /\b(?:by\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|in\s+\d+\s+(?:days?|weeks?|months?)|\d{4}-\d{2}-\d{2})\b/i.test(
    trimmed
  );
  if (!hasDeadline) {
    rawItems.push({
      title: 'Concrete target launch date',
      detail: 'No calendar deadline or review milestone date was stated.',
      bucket: 'missing',
      category: 'timeline',
      question: 'What exact launch date and draft-review milestone are we aiming for?',
    });
  }

  const hasDefinitionOfDone = /\b(?:definition\s+of\s+done|acceptance\s+criteria|success\s+means|sign[\s-]?off|launch\s+checklist)\b/i.test(
    trimmed
  );
  if (!hasDefinitionOfDone) {
    rawItems.push({
      title: 'Definition of done & sign-off',
      detail: 'No acceptance criteria explain when the deliverable is considered complete.',
      bucket: 'missing',
      category: 'acceptance',
      question: 'What checks must pass for you to sign off on the finished project?',
    });
  }

  const hasBudget = /(?:[$€£₹]\s?\d|\b\d+\s*(?:usd|eur|inr|gbp)\b|\bbudget\s+is\b)/i.test(trimmed);
  if (!hasBudget) {
    rawItems.push({
      title: 'Budget range',
      detail: 'No budget figure or price ceiling is specified.',
      bucket: 'missing',
      category: 'budget',
      question: 'What budget range have you allocated for this build?',
    });
  }

  const items = verifyAndNormalizeItems(rawItems, trimmed, 'initial', 'Original request');
  const conflicts = detectConflicts(trimmed, 'initial');

  const confirmedCount = items.filter((i) => i.bucket === 'confirmed').length;
  const unclearCount = items.filter((i) => i.bucket === 'unclear').length;
  const missingCount = items.filter((i) => i.bucket === 'missing').length;

  return {
    summary: `Rule-based quote check found ${confirmedCount} confirmed, ${unclearCount} unclear, and ${missingCount} missing decision${missingCount === 1 ? '' : 's'}${conflicts.length > 0 ? ` (${conflicts.length} conflict${conflicts.length === 1 ? '' : 's'} flagged)` : ''}.`,
    items,
    conflicts,
    injectionAlert,
  };
}

/**
 * Feeds a client's reply back into an existing version so Missing and Unclear
 * items can be promoted to Confirmed with a NEW verbatim quote from the reply.
 */
export function mergeClientReplyRuleBased(
  baseVersion: BriefVersion,
  replyText: string
): {
  nextItems: BriefItem[];
  nextConflicts: ConflictEntry[];
  promotedCount: number;
  addedCount: number;
  injectionAlert: InjectionAlert;
} {
  const cleanReply = replyText.trim();
  const injectionAlert = detectPromptInjection(cleanReply);
  const replyLabel = `Reply v${baseVersion.versionNumber + 1}`;

  if (!cleanReply) {
    return {
      nextItems: baseVersion.items,
      nextConflicts: baseVersion.conflicts,
      promotedCount: 0,
      addedCount: 0,
      injectionAlert,
    };
  }

  const nextItems: BriefItem[] = baseVersion.items.map((item) => ({ ...item }));
  let promotedCount = 0;

  // Match open (missing/unclear) items against deterministic patterns in the reply
  const resolvers: Array<{
    itemMatcher: RegExp;
    replyMatcher: RegExp;
    newTitle?: string;
    detailPrefix: string;
  }> = [
    {
      itemMatcher: /page\s*count|sitemap/i,
      replyMatcher: /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+pages?\b|\bsingle[\s-]page\b/i,
      newTitle: 'Page count & sitemap',
      detailPrefix: 'Confirmed in client reply: ',
    },
    {
      itemMatcher: /timeline|launch\s+date|quickly|deadline/i,
      replyMatcher: /\b(?:(?:by\s+)?(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}|\d{4}-\d{2}-\d{2}|in\s+\d+\s+(?:days?|weeks?))/i,
      newTitle: 'Target launch date',
      detailPrefix: 'Confirmed deadline from reply: ',
    },
    {
      itemMatcher: /visual\s+style|modern|style/i,
      replyMatcher: /\b(?:minimalist|editorial|brutalist|corporate|playful|dark\s+theme|clean\s+and\s+minimal|like\s+[a-z0-9.-]+)\b/i,
      newTitle: 'Visual style direction',
      detailPrefix: 'Direction clarified in reply: ',
    },
    {
      itemMatcher: /content|copy|images/i,
      replyMatcher: /\b(?:(?:we(?:'ll|\s+will)|i(?:'ll|\s+will)|our\s+team\s+will|client\s+will)\s+(?:provide|supply|send)\s+[^.!?\n]{3,60}|client\s+provides?\s+[^.!?\n]{3,40})/i,
      newTitle: 'Content, copy & images owner',
      detailPrefix: 'Responsibility confirmed in reply: ',
    },
    {
      itemMatcher: /budget/i,
      replyMatcher: /(?:[$€£₹]\s?\d[\d,]*(?:\.\d{1,2})?(?:k)?(?:\s*[-–to]+\s*[$€£₹]?\s?\d[\d,]*k?)?|\b\d[\d,]*\s*(?:usd|eur|inr|gbp)\b)/i,
      newTitle: 'Budget range',
      detailPrefix: 'Budget confirmed in reply: ',
    },
    {
      itemMatcher: /definition\s+of\s+done|sign[\s-]?off|acceptance/i,
      replyMatcher: /\b(?:mobile\s+responsive|lighthouse|forms?\s+send|works?\s+on\s+mobile|approved\s+by\s+[^.!?\n]{2,30}|passes?\s+[^.!?\n]{3,40})/i,
      newTitle: 'Definition of done & sign-off',
      detailPrefix: 'Acceptance criteria confirmed: ',
    },
  ];

  const promotedTitles = new Set<string>();
  const duplicateIdsToRemove = new Set<string>();

  for (let idx = 0; idx < nextItems.length; idx++) {
    const item = nextItems[idx];
    if (item.bucket === 'confirmed') continue;

    for (const r of resolvers) {
      if (!r.itemMatcher.test(item.title)) continue;
      const match = r.replyMatcher.exec(cleanReply);
      if (!match) continue;

      const resolvedTitle = r.newTitle ?? item.title;
      // If another open item (e.g. both "quickly" Unclear and "target launch date" Missing)
      // was already promoted by this exact resolution rule, collapse the duplicate cleanly.
      if (promotedTitles.has(resolvedTitle.toLowerCase())) {
        duplicateIdsToRemove.add(item.id);
        break;
      }

      const span = findVerbatimQuoteSpan(cleanReply, match[0]);
      if (!span) continue;

      const sentence = extractEnclosingSentence(cleanReply, span.start, span.end);
      const neg = detectNegationInSentence(sentence);

      nextItems[idx] = {
        ...item,
        title: resolvedTitle,
        detail: `${r.detailPrefix}${span.matchedText}`,
        bucket: 'confirmed',
        quote: span.matchedText,
        quoteStart: span.start,
        quoteEnd: span.end,
        origin: 'reply',
        originLabel: replyLabel,
        contextSentence: sentence,
        quoteStatus: 'verified',
        autoDemoted: false,
        negationWarning: neg.hasNegation,
        negationTerms: neg.hasNegation ? neg.terms : undefined,
        question: undefined,
        approved: !neg.hasNegation,
      };
      promotedTitles.add(resolvedTitle.toLowerCase());
      promotedCount++;
      break;
    }
  }

  const dedupedItems =
    duplicateIdsToRemove.size > 0
      ? nextItems.filter((item) => !duplicateIdsToRemove.has(item.id))
      : nextItems;

  // Also detect any brand-new requirements introduced in the client reply
  const replyExtracted = extractBriefRuleBased(cleanReply);
  let addedCount = 0;
  for (const ri of replyExtracted.items) {
    if (ri.bucket !== 'confirmed') continue;
    const alreadyExists = dedupedItems.some(
      (existing) =>
        existing.title.toLowerCase() === ri.title.toLowerCase() ||
        (existing.quote && ri.quote && existing.quote.toLowerCase() === ri.quote.toLowerCase())
    );
    if (!alreadyExists) {
      dedupedItems.push({
        ...ri,
        origin: 'reply',
        originLabel: replyLabel,
      });
      addedCount++;
    }
  }

  // Check conflicts across combined initial + reply text
  const combinedConflicts = detectConflicts(
    `${baseVersion.sourceText}\n${cleanReply}`,
    'reply'
  );
  const nextConflicts: ConflictEntry[] = baseVersion.conflicts.map((c) => {
    // Auto-check if reply mentions resolution keywords
    const paymentResolved =
      /online\s+payments?/i.test(c.summary) &&
      /\b(?:invoice|bank\s+transfer|offline|enable\s+stripe|pay\s+at\s+checkout\s+via)\b/i.test(
        cleanReply
      );
    if (paymentResolved) {
      return {
        ...c,
        resolved: true,
        resolutionNote: `Updated by ${replyLabel}: "${extractEnclosingSentence(cleanReply, 0, Math.min(cleanReply.length, 100))}"`,
      };
    }
    return c;
  });

  for (const nc of combinedConflicts) {
    const dup = nextConflicts.some(
      (existing) => existing.summary.toLowerCase() === nc.summary.toLowerCase()
    );
    if (!dup) nextConflicts.push(nc);
  }

  return {
    nextItems: dedupedItems,
    nextConflicts,
    promotedCount,
    addedCount,
    injectionAlert: {
      detected: baseVersion.injectionAlert.detected || injectionAlert.detected,
      matches: Array.from(
        new Set([...baseVersion.injectionAlert.matches, ...injectionAlert.matches])
      ),
      message: injectionAlert.detected
        ? injectionAlert.message
        : baseVersion.injectionAlert.message,
    },
  };
}

/**
 * Compares two BriefVersions and returns Added, Removed, Promoted, Demoted, Changed items + conflict deltas.
 */
export function compareVersions(
  fromVersion: BriefVersion,
  toVersion: BriefVersion
): VersionDiffResult {
  const normalizeKey = (title: string): string =>
    title
      .toLowerCase()
      .replace(/\s*\("[^"]*"\)\s*/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  const fromById = new Map<string, BriefItem>();
  const toById = new Map<string, BriefItem>();
  for (const item of fromVersion.items) fromById.set(item.id, item);
  for (const item of toVersion.items) toById.set(item.id, item);

  const matchedFromIds = new Set<string>();
  const matchedToIds = new Set<string>();
  const pairs: Array<{ key: string; before?: BriefItem; after?: BriefItem }> = [];

  // 1. Exact ID matches (preserves identity across Reply Loop promotions & edits)
  for (const before of fromVersion.items) {
    const after = toById.get(before.id);
    if (after) {
      matchedFromIds.add(before.id);
      matchedToIds.add(after.id);
      pairs.push({ key: before.id, before, after });
    }
  }

  // 2. Normalized title fallback for re-extracted versions (e.g. fresh Gemini pass)
  const remainingToByTitle = new Map<string, BriefItem>();
  for (const after of toVersion.items) {
    if (!matchedToIds.has(after.id)) {
      remainingToByTitle.set(normalizeKey(after.title), after);
    }
  }

  for (const before of fromVersion.items) {
    if (matchedFromIds.has(before.id)) continue;
    const tKey = normalizeKey(before.title);
    const after = remainingToByTitle.get(tKey);
    if (after && !matchedToIds.has(after.id)) {
      matchedFromIds.add(before.id);
      matchedToIds.add(after.id);
      pairs.push({ key: tKey, before, after });
    } else {
      pairs.push({ key: before.id, before, after: undefined });
    }
  }

  for (const after of toVersion.items) {
    if (!matchedToIds.has(after.id)) {
      pairs.push({ key: after.id, before: undefined, after });
    }
  }

  const bucketRank: Record<BucketKind, number> = {
    missing: 0,
    unclear: 1,
    confirmed: 2,
  };

  const entries: DiffItemEntry[] = [];
  const counts = {
    added: 0,
    removed: 0,
    promoted: 0,
    demoted: 0,
    changed: 0,
    unchanged: 0,
  };

  for (const { key, before, after } of pairs) {
    if (!before && after) {
      counts.added++;
      entries.push({
        key,
        status: 'added',
        title: after.title,
        after,
        note: `Added to ${after.bucket}`,
      });
    } else if (before && !after) {
      counts.removed++;
      entries.push({
        key,
        status: 'removed',
        title: before.title,
        before,
        note: `Removed from ${before.bucket}`,
      });
    } else if (before && after) {
      const rankDiff = bucketRank[after.bucket] - bucketRank[before.bucket];
      if (rankDiff > 0) {
        counts.promoted++;
        entries.push({
          key,
          status: 'promoted',
          title: after.title,
          before,
          after,
          note: `${before.bucket} → ${after.bucket}`,
        });
      } else if (rankDiff < 0) {
        counts.demoted++;
        entries.push({
          key,
          status: 'demoted',
          title: after.title,
          before,
          after,
          note: `${before.bucket} → ${after.bucket}`,
        });
      } else if (
        before.detail !== after.detail ||
        (before.quote || '') !== (after.quote || '') ||
        before.title !== after.title
      ) {
        counts.changed++;
        entries.push({
          key,
          status: 'changed',
          title: after.title,
          before,
          after,
          note: 'Quote or description updated',
        });
      } else {
        counts.unchanged++;
        entries.push({
          key,
          status: 'unchanged',
          title: after.title,
          before,
          after,
        });
      }
    }
  }

  // Sort meaningful diffs to top
  const order: Record<string, number> = {
    promoted: 0,
    added: 1,
    demoted: 2,
    changed: 3,
    removed: 4,
    unchanged: 5,
  };
  entries.sort((a, b) => order[a.status] - order[b.status]);

  const conflictsAdded = toVersion.conflicts.filter(
    (tc) => !fromVersion.conflicts.some((fc) => fc.summary.toLowerCase() === tc.summary.toLowerCase())
  );

  const conflictsResolved = toVersion.conflicts.filter((tc) => {
    const prev = fromVersion.conflicts.find(
      (fc) => fc.summary.toLowerCase() === tc.summary.toLowerCase()
    );
    return prev && !prev.resolved && tc.resolved;
  });

  return {
    fromVersion,
    toVersion,
    items: entries,
    conflictsAdded,
    conflictsResolved,
    counts,
  };
}

/**
 * Splits source text into safe, non-overlapping annotated segments for rendering
 * inline highlights strictly with React text nodes (no dangerouslySetInnerHTML).
 */
export function buildTextSegments(
  sourceText: string,
  items: BriefItem[],
  conflicts: ConflictEntry[],
  originFilter: SourceOrigin = 'initial'
): TextSegment[] {
  if (!sourceText) return [];

  type BoundaryMark = {
    start: number;
    end: number;
    kind: 'confirmed' | 'unclear' | 'conflict';
    itemId?: string;
    conflictId?: string;
  };

  const marks: BoundaryMark[] = [];

  for (const item of items) {
    if (
      item.origin === originFilter &&
      item.quoteStatus === 'verified' &&
      typeof item.quoteStart === 'number' &&
      typeof item.quoteEnd === 'number' &&
      item.quoteEnd > item.quoteStart &&
      item.quoteEnd <= sourceText.length
    ) {
      marks.push({
        start: item.quoteStart,
        end: item.quoteEnd,
        kind: item.bucket === 'confirmed' ? 'confirmed' : 'unclear',
        itemId: item.id,
      });
    }
  }

  for (const c of conflicts) {
    if (c.resolved) continue;
    for (const side of [c.statementA, c.statementB]) {
      if (
        side.origin === originFilter &&
        typeof side.start === 'number' &&
        typeof side.end === 'number' &&
        side.end > side.start &&
        side.end <= sourceText.length
      ) {
        marks.push({
          start: side.start,
          end: side.end,
          kind: 'conflict',
          conflictId: c.id,
        });
      }
    }
  }

  if (marks.length === 0) {
    return [
      {
        text: sourceText,
        start: 0,
        end: sourceText.length,
        kind: 'plain',
        itemIds: [],
        conflictIds: [],
      },
    ];
  }

  const points = new Set<number>([0, sourceText.length]);
  for (const m of marks) {
    points.add(m.start);
    points.add(m.end);
  }
  const sorted = Array.from(points).sort((a, b) => a - b);

  const segments: TextSegment[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i];
    const end = sorted[i + 1];
    if (start >= end) continue;

    const covering = marks.filter((m) => m.start <= start && m.end >= end);
    if (covering.length === 0) {
      segments.push({
        text: sourceText.slice(start, end),
        start,
        end,
        kind: 'plain',
        itemIds: [],
        conflictIds: [],
      });
      continue;
    }

    // Priority: conflict > unclear > confirmed
    const kind = covering.some((m) => m.kind === 'conflict')
      ? 'conflict'
      : covering.some((m) => m.kind === 'unclear')
        ? 'unclear'
        : 'confirmed';

    const itemIds = covering.map((m) => m.itemId).filter((v): v is string => Boolean(v));
    const conflictIds = covering.map((m) => m.conflictId).filter((v): v is string => Boolean(v));

    segments.push({
      text: sourceText.slice(start, end),
      start,
      end,
      kind,
      itemIds,
      conflictIds,
    });
  }

  return segments;
}

export function formatBriefMarkdown(projectName: string, version: BriefVersion): string {
  const confirmed = version.items.filter((i) => i.bucket === 'confirmed');
  const unclear = version.items.filter((i) => i.bucket === 'unclear');
  const missing = version.items.filter((i) => i.bucket === 'missing');
  const openConflicts = version.conflicts.filter((c) => !c.resolved);

  const lines: string[] = [
    `# ${projectName} — Brief (v${version.versionNumber})`,
    '',
    `Generated: ${new Date(version.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })} · Engine: ${version.engine === 'gemini' ? 'Gemini AI + quote verification' : 'Rule-based quote check'}`,
    '',
  ];

  if (openConflicts.length > 0) {
    lines.push('## Conflicts to resolve');
    for (const c of openConflicts) {
      lines.push(`- **${c.summary}**`);
      lines.push(`  - A: "${c.statementA.quote}"`);
      lines.push(`  - B: "${c.statementB.quote}"`);
      lines.push(`  - Question: ${c.question}`);
    }
    lines.push('');
  }

  lines.push(`## Confirmed (${confirmed.length})`);
  if (confirmed.length === 0) {
    lines.push('- None verified yet.');
  } else {
    for (const item of confirmed) {
      const check = item.checked ? 'x' : ' ';
      const quoteStr = item.quote ? ` — Quote: "${item.quote}"` : '';
      const flag = item.negationWarning ? ' [Needs human sign-off: negation in sentence]' : '';
      lines.push(`- [${check}] **${item.title}**: ${item.detail}${quoteStr}${flag}`);
    }
  }
  lines.push('');

  lines.push(`## Unclear (${unclear.length})`);
  if (unclear.length === 0) {
    lines.push('- None.');
  } else {
    for (const item of unclear) {
      const quoteStr = item.quote ? ` ("${item.quote}")` : '';
      lines.push(`- **${item.title}**${quoteStr}: ${item.question || item.detail}`);
    }
  }
  lines.push('');

  lines.push(`## Missing decisions (${missing.length})`);
  if (missing.length === 0) {
    lines.push('- None.');
  } else {
    for (const item of missing) {
      lines.push(`- **${item.title}**: ${item.question || item.detail}`);
    }
  }

  return lines.join('\n');
}

export type MessageTone = 'friendly' | 'direct' | 'baseline';

export function formatClarificationMessage(
  projectName: string,
  version: BriefVersion,
  tone: MessageTone = 'friendly'
): string {
  const unclear = version.items.filter((i) => i.bucket === 'unclear');
  const missing = version.items.filter((i) => i.bucket === 'missing');
  const openConflicts = version.conflicts.filter((c) => !c.resolved);

  const opening =
    tone === 'direct'
      ? `Before starting ${projectName}, please confirm the following open scope items:`
      : tone === 'baseline'
        ? `Hi — to lock our written baseline for ${projectName} before work begins (and avoid rework or out-of-scope surprises), please confirm each item below in writing:`
        : `Hi — thanks for sharing the details for ${projectName}. Before I quote and start building, could you quickly confirm these open items so we are aligned?`;

  const closing =
    tone === 'direct'
      ? 'Reply with short answers by number and I will update the brief.'
      : tone === 'baseline'
        ? 'Any items not confirmed here will remain outside the initial v1 quote until added as a change request.'
        : 'Once you reply with these details, I will update the written brief and send over the final scope and timeline.';

  const lines: string[] = [opening, ''];

  let idx = 1;
  if (openConflicts.length > 0) {
    lines.push('Conflicts to clarify:');
    for (const c of openConflicts) {
      lines.push(
        `${idx++}. ${c.question} (You mentioned "${c.statementA.quote}" and also "${c.statementB.quote}".)`
      );
    }
    lines.push('');
  }

  if (unclear.length > 0) {
    lines.push('Terms to make specific:');
    for (const u of unclear) {
      lines.push(`${idx++}. ${u.question || `What do you mean by "${u.quote || u.title}"?`}`);
    }
    lines.push('');
  }

  if (missing.length > 0) {
    lines.push('Missing details:');
    for (const m of missing) {
      lines.push(`${idx++}. ${m.question || `Could you confirm ${m.title.toLowerCase()}?`}`);
    }
    lines.push('');
  }

  if (idx === 1) {
    lines.push(
      'Everything in the brief is currently confirmed with source quotes. Let me know if anything else changed.'
    );
  } else {
    lines.push(closing);
  }

  return lines.join('\n');
}

export interface CategoryMetric {
  category: ItemCategory;
  label: string;
  confirmed: number;
  unclear: number;
  missing: number;
  total: number;
}

export interface WorkflowStepState {
  step: number;
  label: string;
  done: boolean;
  active: boolean;
}

export interface BriefMetrics {
  confirmed: number;
  unclear: number;
  missing: number;
  openConflicts: number;
  resolvedConflicts: number;
  totalItems: number;
  verifiedQuotes: number;
  confirmedQuoteCoveragePct: number;
  checkedCount: number;
  negationWarnings: number;
  autoDemotedCount: number;
  clarityPct: number;
  categories: CategoryMetric[];
  workflow: WorkflowStepState[];
}

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  deliverable: 'Deliverables',
  feature: 'Features',
  constraint: 'Constraints',
  timeline: 'Timeline',
  responsibility: 'Responsibilities',
  style: 'Visual Style',
  budget: 'Budget',
  acceptance: 'Sign-off Criteria',
};

/**
 * Computes strictly real, countable metrics from a BriefVersion (zero fabricated AI scores).
 */
export function computeBriefMetrics(version: BriefVersion, totalVersions: number): BriefMetrics {
  const confirmedItems = version.items.filter((i) => i.bucket === 'confirmed');
  const unclear = version.items.filter((i) => i.bucket === 'unclear').length;
  const missing = version.items.filter((i) => i.bucket === 'missing').length;
  const openConflicts = version.conflicts.filter((c) => !c.resolved).length;
  const resolvedConflicts = version.conflicts.filter((c) => c.resolved).length;
  const totalItems = version.items.length;

  const verifiedQuotes = version.items.filter((i) => i.quoteStatus === 'verified').length;
  const confirmedVerified = confirmedItems.filter((i) => i.quoteStatus === 'verified').length;
  const confirmedQuoteCoveragePct =
    confirmedItems.length > 0 ? Math.round((confirmedVerified / confirmedItems.length) * 100) : 0;

  const checkedCount = confirmedItems.filter((i) => i.checked).length;
  const negationWarnings = version.items.filter((i) => i.negationWarning).length;
  const autoDemotedCount = version.items.filter((i) => i.autoDemoted).length;

  const denominator = totalItems + openConflicts;
  const clarityPct = denominator > 0 ? Math.round((confirmedItems.length / denominator) * 100) : 0;

  const categoryOrder: ItemCategory[] = [
    'deliverable',
    'feature',
    'timeline',
    'budget',
    'responsibility',
    'style',
    'constraint',
    'acceptance',
  ];

  const categories: CategoryMetric[] = categoryOrder
    .map((cat) => {
      const subset = version.items.filter((i) => i.category === cat);
      return {
        category: cat,
        label: CATEGORY_LABELS[cat],
        confirmed: subset.filter((i) => i.bucket === 'confirmed').length,
        unclear: subset.filter((i) => i.bucket === 'unclear').length,
        missing: subset.filter((i) => i.bucket === 'missing').length,
        total: subset.length,
      };
    })
    .filter((c) => c.total > 0);

  const hasText = version.sourceText.trim().length > 0;
  const hasExtracted = totalItems > 0;
  const hasVerified = verifiedQuotes > 0;
  const reviewedClean = hasExtracted && negationWarnings === 0 && openConflicts === 0;
  const askedOrReplied = Boolean(version.replyText) || totalVersions >= 2;
  const updatedScope = totalVersions >= 2;

  const workflow: WorkflowStepState[] = [
    { step: 1, label: 'Paste', done: hasText, active: !hasText },
    { step: 2, label: 'Extract', done: hasExtracted, active: hasText && !hasExtracted },
    { step: 3, label: 'Quote Check', done: hasVerified, active: hasExtracted && !hasVerified },
    { step: 4, label: 'Review', done: reviewedClean, active: hasVerified && !reviewedClean },
    {
      step: 5,
      label: 'Ask Client',
      done: askedOrReplied,
      active: reviewedClean && !askedOrReplied && (unclear > 0 || missing > 0 || openConflicts > 0),
    },
    { step: 6, label: 'Update', done: updatedScope, active: false },
  ];

  return {
    confirmed: confirmedItems.length,
    unclear,
    missing,
    openConflicts,
    resolvedConflicts,
    totalItems,
    verifiedQuotes,
    confirmedQuoteCoveragePct,
    checkedCount,
    negationWarnings,
    autoDemotedCount,
    clarityPct,
    categories,
    workflow,
  };
}

