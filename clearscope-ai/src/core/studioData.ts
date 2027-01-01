/**
 * Client-side realistic sample data & types for the ClearScope AI UI experience.
 * Zero taglines, team names, or personal information.
 */

export type ThemeMode = 'dark' | 'light' | 'high-contrast';

export type NavRoute =
  | 'home'
  | 'analyze'
  | 'projects'
  | 'versions'
  | 'conflicts'
  | 'clarifications'
  | 'brief'
  | 'security'
  | 'settings';

export type ReqCategory = 'confirmed' | 'unclear' | 'missing' | 'conflicting';

export interface RequirementCard {
  id: string;
  category: ReqCategory;
  title: string;
  explanation: string;
  quote: string;
  domain: 'Feature' | 'Deliverable' | 'Deadline' | 'Constraint' | 'Responsibility' | 'Acceptance';
  suggestedQuestion?: string;
}

export interface ConflictPair {
  id: string;
  title: string;
  warning: string;
  explanation: string;
  leftLabel: string;
  leftQuote: string;
  rightLabel: string;
  rightQuote: string;
  resolutionQuestion: string;
  resolved: boolean;
  resolutionChoice?: 'left' | 'right' | 'custom';
  resolutionNote?: string;
}

export interface DiffLine {
  id: string;
  status: 'added' | 'removed' | 'modified' | 'unchanged';
  section: string;
  beforeText?: string;
  afterText?: string;
}

export interface ProjectVersion {
  id: string;
  number: number;
  label: string;
  date: string;
  authorNote: string;
  summary: string;
  documentText: string;
  diff: DiffLine[];
}

export interface ClarificationQuestion {
  id: string;
  topic: string;
  question: string;
  linkedReqTitle: string;
  status: 'open' | 'answered';
  answer?: string;
}

export interface StudioProject {
  id: string;
  name: string;
  createdAt: string;
  status: 'In Review' | 'Conflicts Found' | 'Ready for Build' | 'Draft';
  overview: string;
  sourceRequest: string;
  deliverables: string[];
  constraints: string[];
  deadlines: string[];
  responsibilities: string[];
  acceptanceCriteria: string[];
  requirements: RequirementCard[];
  conflicts: ConflictPair[];
  versions: ProjectVersion[];
  questions: ClarificationQuestion[];
}

export interface SamplePrompt {
  id: string;
  title: string;
  text: string;
}

export const SAMPLE_REQUESTS: SamplePrompt[] = [
  {
    id: 'sp-pulsepay',
    title: 'Checkout Portal Redesign',
    text: `We need a self-serve billing portal where customers can download PDF invoices, update payment cards, and pause subscriptions. Design should feel crisp and futuristic, launching before the end of next quarter.

Keep phase one strictly free of online payment gateway integrations so we ship safely. On the upgrade screen, allow instant Stripe card checkout so annual plans convert automatically.

We will confirm the final branding pack later. Acceptance criteria and QA sign-off steps are still being drafted internally.`,
  },
  {
    id: 'sp-fieldops',
    title: 'Field Service Dispatch App',
    text: `Build a tablet-friendly web app for field technicians to log job completions, upload inspection photos, and capture customer signatures offline. It needs to sync back automatically when LTE returns.

Launch urgently before our summer peak. No mobile app store deployment needed in release one. Please ensure all forms work in dark sunlight conditions, though exact contrast targets are undefined.`,
  },
  {
    id: 'sp-northstar',
    title: 'SaaS Metrics Workspace',
    text: `Create an internal executive dashboard tracking monthly recurring revenue, cohort churn, and activation funnels by region. Export weekly CSV and PDF snapshots automatically every Monday morning.

Restrict admin settings to finance leads only. Data warehouse API credentials will be supplied after kickoff. Target completion is 6 weeks from contract signature, subject to design approval.`,
  },
];

export const INITIAL_STUDIO_PROJECTS: StudioProject[] = [
  {
    id: 'proj-pulsepay',
    name: 'PulsePay Billing Portal',
    createdAt: '2026-12-18',
    status: 'Conflicts Found',
    overview:
      'Self-serve customer billing workspace covering invoice downloads, card management, subscription pausing, and annual plan upgrades.',
    sourceRequest: SAMPLE_REQUESTS[0].text,
    deliverables: [
      'Invoice archive & PDF download flow',
      'Saved payment method manager',
      'Subscription pause & resume controls',
      'Annual upgrade plan screen',
    ],
    constraints: [
      'Phase one launch targeted before end of next quarter',
      'Responsive support across desktop, tablet, and mobile browsers',
    ],
    deadlines: [
      'End of next quarter (exact calendar date pending)',
      'Branding pack handover date not confirmed',
    ],
    responsibilities: [
      'Product team to supply finalized brand tokens and copy',
      'Engineering team to build billing portal screens and QA suite',
    ],
    acceptanceCriteria: [
      'Users can download historical PDF invoices in under 3 seconds',
      'QA sign-off checklist pending stakeholder confirmation',
    ],
    requirements: [
      {
        id: 'r-1',
        category: 'confirmed',
        title: 'PDF invoice downloads',
        explanation: 'Customers can locate and export historical billing invoices as PDF files.',
        quote: 'download PDF invoices',
        domain: 'Feature',
      },
      {
        id: 'r-2',
        category: 'confirmed',
        title: 'Card management interface',
        explanation: 'Self-serve flow to add, replace, and remove stored payment methods.',
        quote: 'update payment cards',
        domain: 'Feature',
      },
      {
        id: 'r-3',
        category: 'confirmed',
        title: 'Subscription pause controls',
        explanation: 'Account owners can temporarily pause recurring billing cycles without canceling.',
        quote: 'pause subscriptions',
        domain: 'Feature',
      },
      {
        id: 'r-4',
        category: 'unclear',
        title: 'Subjective visual target',
        explanation: 'Visual aesthetic lacks concrete reference screens, spacing density, or component examples.',
        quote: 'feel crisp and futuristic',
        domain: 'Deliverable',
        suggestedQuestion: 'Which 2–3 reference products best match the desired visual direction?',
      },
      {
        id: 'r-5',
        category: 'unclear',
        title: 'Flexible launch window',
        explanation: 'No exact target go-live date or internal beta milestone is defined.',
        quote: 'before the end of next quarter',
        domain: 'Deadline',
        suggestedQuestion: 'What exact calendar date is the hard launch cutoff and draft review date?',
      },
      {
        id: 'r-6',
        category: 'missing',
        title: 'Final QA sign-off criteria',
        explanation: 'No pass/fail acceptance checklist explains when the release is approved for production.',
        quote: 'still being drafted internally',
        domain: 'Acceptance',
        suggestedQuestion: 'What exact tests and metrics must pass to sign off release one?',
      },
      {
        id: 'r-7',
        category: 'missing',
        title: 'Brand asset handover owner',
        explanation: 'No named role or deadline is attached to delivering final icons, palette, and legal copy.',
        quote: 'final branding pack later',
        domain: 'Responsibility',
        suggestedQuestion: 'Which role owns the brand pack delivery and when will it be locked?',
      },
      {
        id: 'r-8',
        category: 'conflicting',
        title: 'Payment gateway scope contradiction',
        explanation: 'Phase one explicitly excludes online payment gateways while requiring instant Stripe checkout.',
        quote: 'free of online payment gateway integrations vs instant Stripe card checkout',
        domain: 'Constraint',
        suggestedQuestion: 'Should Stripe card checkout ship in phase one or move to phase two?',
      },
    ],
    conflicts: [
      {
        id: 'cf-1',
        title: 'Phase One Payment Processing',
        warning: 'Direct scope contradiction detected',
        explanation:
          'One clause removes all online payment gateway integrations from phase one, while the next paragraph requires live Stripe checkout on the upgrade screen.',
        leftLabel: 'Clause A · Scope Boundary',
        leftQuote: 'Keep phase one strictly free of online payment gateway integrations so we ship safely.',
        rightLabel: 'Clause B · Upgrade Flow',
        rightQuote: 'On the upgrade screen, allow instant Stripe card checkout so annual plans convert automatically.',
        resolutionQuestion: 'Does phase one include live Stripe checkout or use a manual invoice upgrade request?',
        resolved: false,
      },
      {
        id: 'cf-2',
        title: 'Launch Date vs. Asset Dependency',
        warning: 'Schedule dependency conflict',
        explanation:
          'Delivery is expected before quarter-end, yet final brand assets and acceptance criteria have no committed delivery date.',
        leftLabel: 'Clause A · Timeline Target',
        leftQuote: 'launching before the end of next quarter.',
        rightLabel: 'Clause B · Asset Availability',
        rightQuote: 'We will confirm the final branding pack later.',
        resolutionQuestion: 'If brand assets slip past week 3, should launch proceed with interim tokens or shift the date?',
        resolved: false,
      },
    ],
    versions: [
      {
        id: 'ver-1',
        number: 1,
        label: 'Initial intake',
        date: '2026-12-18',
        authorNote: 'Original message',
        summary: 'Captured core invoice, card update, and subscription pause requirements.',
        documentText: `We need a self-serve billing portal where customers can download PDF invoices and update payment cards.\n\nKeep phase one strictly free of online payment gateway integrations.\n\nLaunch before the end of next quarter.`,
        diff: [
          { id: 'd1', status: 'added', section: 'Core Features', afterText: 'Download PDF invoices and update payment cards' },
          { id: 'd2', status: 'added', section: 'Constraint', afterText: 'Phase one free of online payment gateways' },
          { id: 'd3', status: 'added', section: 'Deadline', afterText: 'Launch before end of next quarter' },
        ],
      },
      {
        id: 'ver-2',
        number: 2,
        label: 'Upgrade scope added',
        date: '2026-12-22',
        authorNote: 'Follow-up revision',
        summary: 'Added pause controls, annual Stripe checkout, and flagged 2 conflicts.',
        documentText: SAMPLE_REQUESTS[0].text,
        diff: [
          { id: 'd4', status: 'unchanged', section: 'Core Features', beforeText: 'Download PDF invoices and update payment cards', afterText: 'Download PDF invoices and update payment cards' },
          { id: 'd5', status: 'added', section: 'Retention', afterText: 'Allow customers to pause subscriptions' },
          { id: 'd6', status: 'removed', section: 'Legacy Note', beforeText: 'Email-only upgrade request link' },
          { id: 'd7', status: 'modified', section: 'Payments', beforeText: 'Phase one strictly free of online gateways', afterText: 'Allow instant Stripe card checkout on upgrade screen (conflict)' },
          { id: 'd8', status: 'modified', section: 'Acceptance', beforeText: 'Basic smoke test sign-off', afterText: 'QA sign-off criteria still being drafted internally' },
        ],
      },
    ],
    questions: [
      {
        id: 'q-1',
        topic: 'Payment Gateway',
        question: 'Should Stripe card checkout ship in phase one, or remain out of scope until phase two?',
        linkedReqTitle: 'Payment gateway scope contradiction',
        status: 'open',
      },
      {
        id: 'q-2',
        topic: 'Target Date',
        question: 'What exact calendar date marks the hard release cutoff and UAT sign-off milestone?',
        linkedReqTitle: 'Flexible launch window',
        status: 'open',
      },
      {
        id: 'q-3',
        topic: 'Brand Assets',
        question: 'Which team delivers the finalized brand tokens, and what is the handover date?',
        linkedReqTitle: 'Brand asset handover owner',
        status: 'open',
      },
      {
        id: 'q-4',
        topic: 'Acceptance Criteria',
        question: 'Can you confirm the exact QA checks required to approve production launch?',
        linkedReqTitle: 'Final QA sign-off criteria',
        status: 'open',
      },
    ],
  },
  {
    id: 'proj-fieldops',
    name: 'Atlas Field Dispatch',
    createdAt: '2026-12-10',
    status: 'In Review',
    overview: 'Offline-capable tablet web workspace for field inspection logs, photo uploads, and customer sign-off.',
    sourceRequest: SAMPLE_REQUESTS[1].text,
    deliverables: ['Offline inspection checklist UI', 'Photo capture queue', 'Digital signature canvas', 'Auto-sync engine'],
    constraints: ['No native app store build in release one', 'High-contrast readability for outdoor use'],
    deadlines: ['Before summer peak (exact date TBD)'],
    responsibilities: ['Field operations lead to verify offline test scenarios'],
    acceptanceCriteria: ['Queued records sync automatically within 15 seconds of reconnect'],
    requirements: [
      {
        id: 'f-1',
        category: 'confirmed',
        title: 'Offline job logging',
        explanation: 'Technicians can save completed checklists locally without active cellular signal.',
        quote: 'capture customer signatures offline',
        domain: 'Feature',
      },
      {
        id: 'f-2',
        category: 'confirmed',
        title: 'Inspection photo uploads',
        explanation: 'Attach compressed site photos directly to each work order.',
        quote: 'upload inspection photos',
        domain: 'Deliverable',
      },
      {
        id: 'f-3',
        category: 'confirmed',
        title: 'Web-only release scope',
        explanation: 'Delivered purely as a responsive web app without iOS/Android store packaging.',
        quote: 'No mobile app store deployment needed',
        domain: 'Constraint',
      },
      {
        id: 'f-4',
        category: 'confirmed',
        title: 'Automatic reconnect sync',
        explanation: 'Pending submissions upload automatically once LTE connectivity returns.',
        quote: 'sync back automatically when LTE returns',
        domain: 'Acceptance',
      },
      {
        id: 'f-5',
        category: 'unclear',
        title: 'Outdoor contrast target',
        explanation: 'Specific WCAG ratio or sunlight high-contrast theme specification is missing.',
        quote: 'exact contrast targets are undefined',
        domain: 'Deliverable',
        suggestedQuestion: 'Do we need a dedicated high-contrast AAA outdoor toggle?',
      },
      {
        id: 'f-6',
        category: 'missing',
        title: 'Maximum photo retention size',
        explanation: 'Storage quota and image compression cap per job are unspecified.',
        quote: 'upload inspection photos',
        domain: 'Constraint',
        suggestedQuestion: 'What is the max number and resolution of photos per inspection?',
      },
    ],
    conflicts: [],
    versions: [
      {
        id: 'fv-1',
        number: 1,
        label: 'Baseline brief',
        date: '2026-12-10',
        authorNote: 'Initial request',
        summary: 'Defined offline job logging, photo capture, and automatic reconnect sync.',
        documentText: SAMPLE_REQUESTS[1].text,
        diff: [
          { id: 'fd1', status: 'added', section: 'Offline Support', afterText: 'Save logs, photos, and signatures offline' },
          { id: 'fd2', status: 'added', section: 'Constraint', afterText: 'Web-only delivery in release one' },
        ],
      },
    ],
    questions: [
      {
        id: 'fq-1',
        topic: 'Contrast Standard',
        question: 'Should outdoor mode enforce WCAG AAA high-contrast styling by default?',
        linkedReqTitle: 'Outdoor contrast target',
        status: 'open',
      },
    ],
  },
  {
    id: 'proj-northstar',
    name: 'Northstar Metrics Hub',
    createdAt: '2026-11-28',
    status: 'Ready for Build',
    overview: 'Executive revenue and cohort retention analytics hub with automated Monday reporting.',
    sourceRequest: SAMPLE_REQUESTS[2].text,
    deliverables: ['MRR & churn overview', 'Regional activation funnel', 'Scheduled CSV/PDF exports', 'Role-gated admin console'],
    constraints: ['Admin access restricted to finance leads', 'Warehouse credentials provided post-kickoff'],
    deadlines: ['6 weeks from contract signature'],
    responsibilities: ['Data engineering supplies read-only warehouse credentials', 'Design team finalizes chart templates'],
    acceptanceCriteria: ['Automated Monday snapshot delivers by 08:00 local time', 'Unauthorized roles blocked from admin routes'],
    requirements: [
      {
        id: 'n-1',
        category: 'confirmed',
        title: 'Revenue & churn dashboards',
        explanation: 'Tracks MRR, cohort retention, and activation funnels broken down by region.',
        quote: 'monthly recurring revenue, cohort churn, and activation funnels',
        domain: 'Feature',
      },
      {
        id: 'n-2',
        category: 'confirmed',
        title: 'Automated Monday exports',
        explanation: 'Generates and sends CSV and PDF snapshots every Monday morning.',
        quote: 'Export weekly CSV and PDF snapshots automatically every Monday morning',
        domain: 'Deliverable',
      },
      {
        id: 'n-3',
        category: 'confirmed',
        title: 'Finance-only admin access',
        explanation: 'Strict role guard limits configuration panels to verified finance leads.',
        quote: 'Restrict admin settings to finance leads only',
        domain: 'Constraint',
      },
      {
        id: 'n-4',
        category: 'confirmed',
        title: 'Six-week delivery schedule',
        explanation: 'Committed milestone timeline measured from contract signature.',
        quote: '6 weeks from contract signature',
        domain: 'Deadline',
      },
      {
        id: 'n-5',
        category: 'confirmed',
        title: 'Credential handover owner',
        explanation: 'Stakeholders commit to delivering warehouse API credentials right after kickoff.',
        quote: 'credentials will be supplied after kickoff',
        domain: 'Responsibility',
      },
    ],
    conflicts: [],
    versions: [
      {
        id: 'nv-1',
        number: 1,
        label: 'Signed baseline',
        date: '2026-11-28',
        authorNote: 'Final approval',
        summary: 'All core requirements, roles, and delivery dates confirmed.',
        documentText: SAMPLE_REQUESTS[2].text,
        diff: [
          { id: 'nd1', status: 'added', section: 'Analytics', afterText: 'MRR, cohort churn, regional activation funnel' },
          { id: 'nd2', status: 'added', section: 'Security', afterText: 'Admin console locked to finance leads' },
          { id: 'nd3', status: 'added', section: 'Schedule', afterText: '6 weeks from contract signature' },
        ],
      },
    ],
    questions: [],
  },
  {
    id: 'proj-harbor',
    name: 'Harbor Menu & Ordering',
    createdAt: '2026-12-03',
    status: 'Draft',
    overview: 'Digital storefront displaying seasonal menu items, pickup slot selection, and pre-order summaries.',
    sourceRequest: `Create a responsive digital menu featuring seasonal bakery items and a pickup reservation form. Support allergy labels and mobile checkout summaries before our spring opening.`,
    deliverables: ['Seasonal menu catalog', 'Allergy label filtering', 'Pickup time slot form'],
    constraints: ['Fast mobile rendering on 4G'],
    deadlines: ['Before spring opening (exact date pending)'],
    responsibilities: ['Store team uploads product photography and allergy tags'],
    acceptanceCriteria: ['Allergen filters work cleanly across every category'],
    requirements: [
      {
        id: 'h-1',
        category: 'confirmed',
        title: 'Seasonal menu catalog',
        explanation: 'Filterable product grid displaying daily and seasonal menu items.',
        quote: 'seasonal bakery items',
        domain: 'Deliverable',
      },
      {
        id: 'h-2',
        category: 'confirmed',
        title: 'Allergy label tagging',
        explanation: 'Clear visual markers highlighting gluten, dairy, and nut ingredients.',
        quote: 'Support allergy labels',
        domain: 'Feature',
      },
      {
        id: 'h-3',
        category: 'unclear',
        title: 'Spring opening date',
        explanation: 'Exact launch date needed to freeze menu photography and testing.',
        quote: 'before our spring opening',
        domain: 'Deadline',
      },
      {
        id: 'h-4',
        category: 'missing',
        title: 'Daily order capacity limit',
        explanation: 'Maximum pickup orders per time slot is not defined.',
        quote: 'pickup reservation form',
        domain: 'Constraint',
      },
    ],
    conflicts: [],
    versions: [
      {
        id: 'hv-1',
        number: 1,
        label: 'Initial draft',
        date: '2026-12-03',
        authorNote: 'Draft',
        summary: 'First draft covering menu items, allergy labels, and pickup booking.',
        documentText: 'Create a responsive digital menu featuring seasonal bakery items and a pickup reservation form. Support allergy labels and mobile checkout summaries before our spring opening.',
        diff: [
          { id: 'hd1', status: 'added', section: 'Catalog', afterText: 'Seasonal menu items with allergy labels' },
        ],
      },
    ],
    questions: [
      {
        id: 'hq-1',
        topic: 'Slot Capacity',
        question: 'How many pickup reservations should each 30-minute window allow?',
        linkedReqTitle: 'Daily order capacity limit',
        status: 'open',
      },
    ],
  },
];

export interface ReadinessBreakdown {
  overall: number;
  featureCompleteness: number;
  deadlineCompleteness: number;
  deliverables: number;
  responsibilities: number;
  acceptanceCriteria: number;
}

export function computeReadiness(project: StudioProject): ReadinessBreakdown {
  const scoreDomain = (domain: RequirementCard['domain'], fallbackListLen: number): number => {
    const items = project.requirements.filter((r) => r.domain === domain);
    if (items.length === 0) return fallbackListLen > 0 ? 75 : 40;
    const confirmed = items.filter((r) => r.category === 'confirmed').length;
    const unclear = items.filter((r) => r.category === 'unclear').length;
    const raw = ((confirmed + unclear * 0.4) / items.length) * 100;
    return Math.min(100, Math.max(12, Math.round(raw)));
  };

  const featureCompleteness = scoreDomain('Feature', project.requirements.length);
  const deadlineCompleteness = scoreDomain('Deadline', project.deadlines.length);
  const deliverables = scoreDomain('Deliverable', project.deliverables.length);
  const responsibilities = scoreDomain('Responsibility', project.responsibilities.length);
  const acceptanceCriteria = scoreDomain('Acceptance', project.acceptanceCriteria.length);

  const openConflicts = project.conflicts.filter((c) => !c.resolved).length;
  const penalty = Math.min(30, openConflicts * 10);
  const mean =
    (featureCompleteness +
      deadlineCompleteness +
      deliverables +
      responsibilities +
      acceptanceCriteria) /
    5;

  return {
    overall: Math.max(10, Math.min(100, Math.round(mean - penalty))),
    featureCompleteness,
    deadlineCompleteness,
    deliverables,
    responsibilities,
    acceptanceCriteria,
  };
}
