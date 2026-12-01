export type QuestionType = 'single' | 'multiple' | 'ordering' | 'matching';

export interface QuestionOption {
  id: string; // 'A' | 'B' | 'C' | 'D' | 'E'
  text: string;
}

export interface MatchingItem {
  id: string; // '1' | '2' | '3' | '4'
  text: string;
}

export interface CaseStudy {
  id: string;
  title: string;
  questionRange: string;
  content: string;
}

export interface ExamQuestion {
  number: number;
  type: QuestionType;
  prompt: string;
  selectCount?: number; // 1 for single, 2+ for multiple
  options: QuestionOption[];
  matchingPrompts?: MatchingItem[];
  caseStudy?: CaseStudy;
  correctAnswer?: string[]; // ['B'] | ['A','C'] | ['B','D','A','C']
  correctMapping?: Record<string, string>; // { '1': 'C', '2': 'A', ... }
  scored: boolean;
  domain: string;
  explanation: string;
}

export interface ExamDomainBlueprint {
  id: string;
  name: string;
  weightPercent: number;
  scoredCount: number;
}

export type CertificationLevel =
  | 'Foundational'
  | 'Associate'
  | 'Professional'
  | 'Specialty'
  | 'Custom';

export interface Exam {
  id: string;
  code: string;
  title: string;
  subtitle?: string;
  level: CertificationLevel;
  timeAllowedMinutes: number;
  passingScore: number;
  totalQuestions: number;
  scoredQuestionsCount: number;
  unscoredQuestionsCount: number;
  domains: ExamDomainBlueprint[];
  instructions: string[];
  questions: ExamQuestion[];
  lazyDataUrl?: string;
  source: 'builtin' | 'pdf' | 'json';
  createdAt: string;
  author?: string;
  tags?: string[];
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface UserAnswer {
  selected?: string[];
  order?: string[];
  mapping?: Record<string, string>;
}

export type ExamMode = 'exam' | 'practice' | 'review' | 'sprint';

export type TimePreset = 'standard' | 'esl30' | 'fast' | 'untimed';

export interface ExamConfigSummary {
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  timePreset: TimePreset;
  domainFilterCount: number;
}

export interface ExamLaunchConfig {
  candidateName: string;
  mode: ExamMode;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  selectedDomains: string[];
  questionLimit: number | 'all';
  timePreset: TimePreset;
  customQuestionSubset?: number[];
}

export interface ExamSession {
  examId: string;
  candidateName: string;
  mode: ExamMode;
  startedAt: string;
  remainingSeconds: number;
  currentQuestionIndex: number;
  answers: Record<number, UserAnswer>;
  flagged: number[];
  strikethroughs: Record<number, string[]>;
  scratchpad: string;
  questionFilterSubset?: number[];
  questionOrder?: number[];
  optionOrderMap?: Record<number, string[]>;
  untimed?: boolean;
  elapsedSeconds?: number;
  timeAllowedSeconds?: number;
  configSummary?: ExamConfigSummary;
}

export interface DomainResult {
  domain: string;
  weightPercent?: number;
  scoredTotal: number;
  scoredCorrect: number;
  allTotal: number;
  allCorrect: number;
  accuracyPercent: number;
  meetsCompetency: boolean;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  examCode: string;
  examTitle: string;
  candidateName: string;
  mode: ExamMode;
  startedAt: string;
  completedAt: string;
  timeUsedSeconds: number;
  timeAllowedSeconds: number;
  scaledScore: number;
  passingScore: number;
  passed: boolean;
  scoredCorrect: number;
  scoredTotal: number;
  unscoredCorrect: number;
  unscoredTotal: number;
  totalCorrect: number;
  totalQuestions: number;
  domainResults: DomainResult[];
  answers: Record<number, UserAnswer>;
  flagged: number[];
  questionResults: Record<number, boolean>;
  configSummary?: ExamConfigSummary;
}

export interface BookmarkEntry {
  examId: string;
  questionNumber: number;
  savedAt: string;
  note?: string;
}
