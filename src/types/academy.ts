export type CurriculumTierId = 'beginner' | 'intermediate' | 'pro';

export type InteractiveDiagramKey =
  | 'order-types'
  | 'sessions-overlap'
  | 'candlestick-lab'
  | 'drawdown-math'
  | 'expectancy-lab';

export interface LessonSection {
  heading: string;
  body: string;
  keyPoint?: string;
}

export interface CurriculumModule {
  id: string;
  number: string;
  tier: CurriculumTierId;
  title: string;
  duration: string;
  access: 'unlocked' | 'partial' | 'locked';
  summary: string;
  outcomes: string[];
  diagramKey?: InteractiveDiagramKey;
  fullLesson?: {
    sections: LessonSection[];
    takeaways: string[];
    actionPrompt: string;
  };
  teaserPreview?: {
    lessonTitle: string;
    excerpt: string;
    lockedItems: string[];
  };
  proSpecs?: {
    deliverables: string[];
    prerequisites: string;
  };
}

export interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
  isCustom?: boolean;
}

export interface SessionNote {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface WaitlistEntry {
  id: string;
  name: string;
  email: string;
  experience: 'Complete Beginner' | 'Some Demo Practice' | 'Live Small Account' | 'Intermediate';
  primaryInterest: 'Full Pro Curriculum' | 'Live Execution Playbooks' | 'Mentorship & Case Studies' | 'Risk & Journaling Tools';
  goalNote: string;
  submittedAt: string;
}

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CAD' | 'AUD';

export type SchemaProfileId = 'fx_intraday' | 'index_demo' | 'swing_multi';

export interface MatrixColumn {
  id: string;
  label: string;
  type: 'text' | 'number' | 'select';
  options?: string[];
  placeholder?: string;
  isCustom?: boolean;
}

export interface SchemaProfile {
  id: SchemaProfileId;
  name: string;
  description: string;
  defaultInstrument: string;
  columns: MatrixColumn[];
}

export type LedgerOutcome = 'Win' | 'Loss' | 'Breakeven' | 'Observation';

export interface LedgerEntry {
  id: string;
  date: string;
  instrument: string;
  currency: CurrencyCode;
  /** Stored strictly as integer minor units (e.g., cents for USD/EUR, yen for JPY) */
  amountMinorUnits: number;
  /** Stored as integer basis points of R (e.g., 200 = +2.00R, -100 = -1.00R) */
  rMultipleBasisPoints: number;
  outcome: LedgerOutcome;
  dynamicValues: Record<string, string>;
  note: string;
  createdAt: string;
}

export interface FxRatesState {
  /** Units of currency per 1.00 USD (stored as integer scaled by 10000 for precision) */
  ratesPerUsdScaled: Record<CurrencyCode, number>;
  updatedAt: string;
}

export interface AcademyStorageState {
  completedModuleIds: string[];
  quizAnswers: Record<string, number>;
  checklist: ChecklistItem[];
  notes: SessionNote[];
  waitlist: WaitlistEntry[];
  activeSchemaProfile: SchemaProfileId;
  customColumns: MatrixColumn[];
  baseCurrency: CurrencyCode;
  fxRates: FxRatesState;
  ledgerEntries: LedgerEntry[];
}
