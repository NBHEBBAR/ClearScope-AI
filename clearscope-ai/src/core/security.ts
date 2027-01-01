import type { StudioProject, ThemeMode } from './studioData';

export type SecurityEventType =
  | 'sign_in'
  | 'sign_out'
  | 'cloud_sync'
  | 'project_saved'
  | 'project_deleted'
  | 'pii_redacted'
  | 'injection_blocked'
  | 'export_downloaded'
  | 'settings_updated'
  | 'data_cleared';

export type SecuritySeverity = 'info' | 'warning' | 'protected';

export interface SecurityPreferences {
  theme: ThemeMode;
  scanSpeed: 'fast' | 'cinematic';
  autoRedactPii: boolean;
  strictInjectionGuard: boolean;
  idleLockMinutes: number;
}

export interface SecurityLogEntry {
  id: string;
  eventType: SecurityEventType;
  summary: string;
  severity: SecuritySeverity;
  timestampIso: string;
}

export interface SecurityFinding {
  kind: 'email' | 'phone' | 'card' | 'api_key' | 'ssn' | 'prompt_injection' | 'unsafe_markup';
  label: string;
  match: string;
  severity: 'warning' | 'critical';
}

export interface SecurityScanResult {
  findings: SecurityFinding[];
  hasPii: boolean;
  hasThreat: boolean;
  clean: boolean;
}

export const BLUEPRINT_LIMITS = {
  ID_MAX: 128,
  NAME_MAX: 140,
  DISPLAY_NAME_MAX: 120,
  EMAIL_MAX: 200,
  URL_MAX: 500,
  DATE_MAX: 32,
  OVERVIEW_MAX: 2000,
  SOURCE_REQUEST_MAX: 25000,
  SUMMARY_MAX: 240,
  LIST_SHORT_MAX: 40,
  REQ_LIST_MAX: 100,
  CONFLICT_LIST_MAX: 40,
  VERSION_LIST_MAX: 30,
  QUESTION_LIST_MAX: 60,
  STRING_ITEM_MAX: 1000,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

export const DEFAULT_SECURITY_PREFERENCES: SecurityPreferences = {
  theme: 'dark',
  scanSpeed: 'fast',
  autoRedactPii: true,
  strictInjectionGuard: true,
  idleLockMinutes: 15,
};

const EMAIL_RE = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}\b/g;
const SSN_RE = /\b\d{3}-\d{2}-\d{4}\b/g;
const CARD_RE = /\b(?:\d[ -]*?){13,19}\b/g;
const API_KEY_RE = /\b(?:AIza[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z_-]{16,}|ghp_[0-9A-Za-z]{20,}|xoxb-[0-9A-Za-z-]{16,})\b/g;
const INJECTION_RE =
  /(?:ignore (?:all |any )?(?:previous|prior|above) instructions|reveal (?:your |the )?(?:system prompt|api key|secret)|override system rules|jailbreak mode|developer mode enabled)/gi;
const UNSAFE_MARKUP_RE =
  /(?:<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>|<\s*iframe\b|javascript\s*:|on(?:error|load|click)\s*=)/gi;

export function sanitizeText(raw: string, maxLen: number): string {
  const withoutControls = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return withoutControls.slice(0, maxLen);
}

export function sanitizeId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, BLUEPRINT_LIMITS.ID_MAX);
  if (cleaned.length > 0 && BLUEPRINT_LIMITS.ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export function isSafeHttpsUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string' || url.length > BLUEPRINT_LIMITS.URL_MAX) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function scanInputSecurity(raw: string): SecurityScanResult {
  const text = raw || '';
  const findings: SecurityFinding[] = [];

  const pushMatches = (
    regex: RegExp,
    kind: SecurityFinding['kind'],
    label: string,
    severity: SecurityFinding['severity']
  ) => {
    regex.lastIndex = 0;
    const seen = new Set<string>();
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const val = match[0];
      if (!seen.has(val) && findings.length < 30) {
        seen.add(val);
        findings.push({ kind, label, match: val.slice(0, 64), severity });
      }
    }
  };

  pushMatches(API_KEY_RE, 'api_key', 'Possible API Key / Secret', 'critical');
  pushMatches(SSN_RE, 'ssn', 'National ID / SSN Pattern', 'critical');
  pushMatches(CARD_RE, 'card', 'Payment Card Number Pattern', 'critical');
  pushMatches(EMAIL_RE, 'email', 'Email Address', 'warning');
  pushMatches(PHONE_RE, 'phone', 'Phone Number', 'warning');
  pushMatches(INJECTION_RE, 'prompt_injection', 'Instruction Override Phrase', 'critical');
  pushMatches(UNSAFE_MARKUP_RE, 'unsafe_markup', 'Unsafe Script / URI Markup', 'critical');

  const hasPii = findings.some((f) =>
    f.kind === 'email' || f.kind === 'phone' || f.kind === 'card' || f.kind === 'ssn' || f.kind === 'api_key'
  );
  const hasThreat = findings.some((f) => f.kind === 'prompt_injection' || f.kind === 'unsafe_markup');

  return {
    findings,
    hasPii,
    hasThreat,
    clean: findings.length === 0,
  };
}

export function redactSensitiveText(raw: string): {
  redacted: string;
  count: number;
  findings: SecurityFinding[];
} {
  const scan = scanInputSecurity(raw);
  let count = 0;
  let next = sanitizeText(raw, BLUEPRINT_LIMITS.SOURCE_REQUEST_MAX);

  const replaceWithTag = (regex: RegExp, tag: string) => {
    regex.lastIndex = 0;
    next = next.replace(regex, () => {
      count += 1;
      return tag;
    });
  };

  replaceWithTag(API_KEY_RE, '[REDACTED_SECRET]');
  replaceWithTag(SSN_RE, '[REDACTED_ID]');
  replaceWithTag(CARD_RE, '[REDACTED_CARD]');
  replaceWithTag(EMAIL_RE, '[REDACTED_EMAIL]');
  replaceWithTag(PHONE_RE, '[REDACTED_PHONE]');
  replaceWithTag(UNSAFE_MARKUP_RE, '[BLOCKED_MARKUP]');

  return { redacted: next, count, findings: scan.findings };
}

export function neutraliseExportValue(value: string): string {
  const cleaned = sanitizeText(value, BLUEPRINT_LIMITS.SOURCE_REQUEST_MAX);
  return /^[=+\-@\t\r]/.test(cleaned) ? `'${cleaned}` : cleaned;
}

export function computeSecurityScore(
  prefs: SecurityPreferences,
  isSignedIn: boolean,
  emailVerified: boolean
): number {
  let score = 20; // Baseline input validation & strict rules
  if (prefs.autoRedactPii) score += 20;
  if (prefs.strictInjectionGuard) score += 20;
  if (prefs.idleLockMinutes > 0) score += 15;
  if (isSignedIn) score += 15;
  if (isSignedIn && emailVerified) score += 10;
  return Math.min(100, score);
}

function clampStringArray(items: string[], maxLen: number): string[] {
  return items
    .filter((item): item is string => typeof item === 'string')
    .slice(0, maxLen)
    .map((item) => sanitizeText(item, BLUEPRINT_LIMITS.STRING_ITEM_MAX));
}

export function buildFirestoreProjectPayload(project: StudioProject, ownerId: string) {
  const safeId = sanitizeId(project.id, 'proj');
  const safeOwner = sanitizeId(ownerId, 'usr');

  const safeStatus: StudioProject['status'] =
    project.status === 'In Review' ||
    project.status === 'Conflicts Found' ||
    project.status === 'Ready for Build' ||
    project.status === 'Draft'
      ? project.status
      : 'Draft';

  return {
    id: safeId,
    ownerId: safeOwner,
    name: sanitizeText(project.name || 'Untitled Project', BLUEPRINT_LIMITS.NAME_MAX) || 'Untitled Project',
    createdAtDate:
      sanitizeText(project.createdAt || new Date().toISOString().slice(0, 10), BLUEPRINT_LIMITS.DATE_MAX) ||
      new Date().toISOString().slice(0, 10),
    status: safeStatus,
    overview: sanitizeText(project.overview || '', BLUEPRINT_LIMITS.OVERVIEW_MAX),
    sourceRequest: sanitizeText(project.sourceRequest || '', BLUEPRINT_LIMITS.SOURCE_REQUEST_MAX),
    deliverables: clampStringArray(project.deliverables || [], BLUEPRINT_LIMITS.LIST_SHORT_MAX),
    constraints: clampStringArray(project.constraints || [], BLUEPRINT_LIMITS.LIST_SHORT_MAX),
    deadlines: clampStringArray(project.deadlines || [], BLUEPRINT_LIMITS.LIST_SHORT_MAX),
    responsibilities: clampStringArray(project.responsibilities || [], BLUEPRINT_LIMITS.LIST_SHORT_MAX),
    acceptanceCriteria: clampStringArray(project.acceptanceCriteria || [], BLUEPRINT_LIMITS.LIST_SHORT_MAX),
    requirements: (project.requirements || []).slice(0, BLUEPRINT_LIMITS.REQ_LIST_MAX).map((r) => ({
      id: sanitizeId(r.id, 'req'),
      category: r.category,
      title: sanitizeText(r.title || '', 180),
      explanation: sanitizeText(r.explanation || '', 600),
      quote: sanitizeText(r.quote || '', 600),
      domain: r.domain,
      ...(r.suggestedQuestion ? { suggestedQuestion: sanitizeText(r.suggestedQuestion, 300) } : {}),
    })),
    conflicts: (project.conflicts || []).slice(0, BLUEPRINT_LIMITS.CONFLICT_LIST_MAX).map((c) => ({
      id: sanitizeId(c.id, 'cf'),
      title: sanitizeText(c.title || '', 180),
      warning: sanitizeText(c.warning || '', 180),
      explanation: sanitizeText(c.explanation || '', 600),
      leftLabel: sanitizeText(c.leftLabel || '', 120),
      leftQuote: sanitizeText(c.leftQuote || '', 600),
      rightLabel: sanitizeText(c.rightLabel || '', 120),
      rightQuote: sanitizeText(c.rightQuote || '', 600),
      resolutionQuestion: sanitizeText(c.resolutionQuestion || '', 300),
      resolved: Boolean(c.resolved),
      ...(c.resolutionChoice ? { resolutionChoice: c.resolutionChoice } : {}),
      ...(c.resolutionNote ? { resolutionNote: sanitizeText(c.resolutionNote, 400) } : {}),
    })),
    versions: (project.versions || []).slice(-BLUEPRINT_LIMITS.VERSION_LIST_MAX).map((v) => ({
      id: sanitizeId(v.id, 'ver'),
      number: Number.isFinite(v.number) ? Math.max(1, Math.round(v.number)) : 1,
      label: sanitizeText(v.label || '', 120),
      date: sanitizeText(v.date || '', 32),
      authorNote: sanitizeText(v.authorNote || '', 120),
      summary: sanitizeText(v.summary || '', 400),
      documentText: sanitizeText(v.documentText || '', 12000),
      diff: (v.diff || []).slice(0, 30).map((d) => ({
        id: sanitizeId(d.id, 'diff'),
        status: d.status,
        section: sanitizeText(d.section || '', 120),
        ...(d.beforeText ? { beforeText: sanitizeText(d.beforeText, 600) } : {}),
        ...(d.afterText ? { afterText: sanitizeText(d.afterText, 600) } : {}),
      })),
    })),
    questions: (project.questions || []).slice(0, BLUEPRINT_LIMITS.QUESTION_LIST_MAX).map((q) => ({
      id: sanitizeId(q.id, 'q'),
      topic: sanitizeText(q.topic || '', 120),
      question: sanitizeText(q.question || '', 400),
      linkedReqTitle: sanitizeText(q.linkedReqTitle || '', 180),
      status: q.status === 'answered' ? 'answered' : 'open',
      ...(q.answer ? { answer: sanitizeText(q.answer, 600) } : {}),
    })),
  };
}

export function extractAuthErrorMessage(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  if (code === 'auth/popup-closed-by-user') return 'Sign-in window was closed before finishing.';
  if (code === 'auth/popup-blocked') return 'Pop-up was blocked by the browser. Please allow pop-ups and try again.';
  if (code === 'auth/network-request-failed') return 'Network issue while signing in. Please check your connection.';
  if (code === 'auth/unauthorized-domain') return 'This domain is not yet allowlisted in Firebase Authentication.';
  return 'Could not complete sign-in. Please try again.';
}
