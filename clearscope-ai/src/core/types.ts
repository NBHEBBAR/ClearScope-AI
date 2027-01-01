/**
 * Core domain types for ClearScope AI.
 */

export type BucketKind = 'confirmed' | 'unclear' | 'missing';

export type ItemCategory =
  | 'deliverable'
  | 'feature'
  | 'constraint'
  | 'timeline'
  | 'responsibility'
  | 'style'
  | 'budget'
  | 'acceptance';

export type QuoteVerificationStatus =
  | 'verified'
  | 'missing_in_source'
  | 'not_applicable';

export type SourceOrigin = 'initial' | 'reply' | 'manual';

export interface BriefItem {
  id: string;
  title: string;
  detail: string;
  bucket: BucketKind;
  category: ItemCategory;
  /** Exact phrase cited from the source text (or client reply). */
  quote?: string;
  /** Verified character offset in the originating text, if found verbatim. */
  quoteStart?: number;
  quoteEnd?: number;
  /** Which message text this quote came from. */
  origin: SourceOrigin;
  /** If origin === 'reply', index/label of the reply message. */
  originLabel?: string;
  /** Full enclosing sentence shown for human context verification. */
  contextSentence?: string;
  /** Verification result from deterministic quote checker. */
  quoteStatus: QuoteVerificationStatus;
  /** True if the quote was originally submitted as Confirmed but demoted because it was not found in the source text. */
  autoDemoted?: boolean;
  /** True if the enclosing sentence contains negation cues requiring human sign-off. */
  negationWarning?: boolean;
  /** Matched negation terms found in the enclosing sentence. */
  negationTerms?: string[];
  /** Suggested clarification question for Unclear or Missing items. */
  question?: string;
  /** Whether a human reviewer has explicitly verified/approved this item. */
  approved: boolean;
  /** Whether this item is checked off in the build checklist. */
  checked?: boolean;
}

export interface ConflictEntry {
  id: string;
  summary: string;
  question: string;
  statementA: {
    label: string;
    quote: string;
    start?: number;
    end?: number;
    origin: SourceOrigin;
  };
  statementB: {
    label: string;
    quote: string;
    start?: number;
    end?: number;
    origin: SourceOrigin;
  };
  resolved: boolean;
  resolutionNote?: string;
}

export interface InjectionAlert {
  detected: boolean;
  matches: string[];
  message: string;
}

export type ExtractionEngine = 'gemini' | 'rule-based';

export interface BriefVersion {
  id: string;
  versionNumber: number;
  label: string;
  createdAt: string;
  sourceText: string;
  replyText?: string;
  engine: ExtractionEngine;
  items: BriefItem[];
  conflicts: ConflictEntry[];
  injectionAlert: InjectionAlert;
  summary?: string;
  notes?: string;
}

export interface ScopeProject {
  id: string;
  name: string;
  clientName?: string;
  updatedAt: string;
  versions: BriefVersion[];
}

export interface ExtractedRawItem {
  title: string;
  detail: string;
  bucket: BucketKind;
  category: ItemCategory;
  quote?: string;
  question?: string;
}

export interface ExtractedRawConflict {
  summary: string;
  question: string;
  quoteA: string;
  labelA: string;
  quoteB: string;
  labelB: string;
}

export interface RawExtractionPayload {
  summary: string;
  items: ExtractedRawItem[];
  conflicts: ExtractedRawConflict[];
}

export type DiffStatus = 'added' | 'removed' | 'promoted' | 'demoted' | 'changed' | 'unchanged';

export interface DiffItemEntry {
  key: string;
  status: DiffStatus;
  title: string;
  before?: BriefItem;
  after?: BriefItem;
  note?: string;
}

export interface VersionDiffResult {
  fromVersion: BriefVersion;
  toVersion: BriefVersion;
  items: DiffItemEntry[];
  conflictsAdded: ConflictEntry[];
  conflictsResolved: ConflictEntry[];
  counts: {
    added: number;
    removed: number;
    promoted: number;
    demoted: number;
    changed: number;
    unchanged: number;
  };
}

export interface TextSegment {
  text: string;
  start: number;
  end: number;
  kind: 'plain' | 'confirmed' | 'unclear' | 'conflict';
  itemIds: string[];
  conflictIds: string[];
}

export type AppView = 'dashboard' | 'workbench' | 'compare' | 'reply' | 'estimate' | 'samples';
