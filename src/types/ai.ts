import { ExamQuestion, UserAnswer } from './exam';

export type NativeLanguageCode = 'vi' | 'ja' | 'ko' | 'zh' | 'es' | 'fr';

export interface AiSettings {
  apiKey: string;
  model: string;
  nativeLanguage: NativeLanguageCode;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface AiQuestionContext {
  examCode: string;
  examTitle: string;
  question: ExamQuestion;
  userAnswer?: UserAnswer;
  isStrictExam: boolean;
  revealOfficialAnswer: boolean;
}

export interface OptionBreakdownItem {
  isCorrect: boolean;
  reason: string;
}

export interface BilingualQuestionTranslation {
  language: NativeLanguageCode;
  translatedPrompt: string;
  translatedCaseStudy?: string;
  translatedOptions: Record<string, string>;
  translatedMatchingPrompts?: Record<string, string>;
  keyClues: string[];
  whyCorrect: string;
  optionBreakdowns: Record<string, OptionBreakdownItem>;
  examTrap: string;
  generatedAt: string;
}

export type FreeTranslationEngine = 'browser-offline' | 'mymemory-free' | 'cached';

export interface FreeQuestionTranslation {
  language: NativeLanguageCode;
  engine: FreeTranslationEngine;
  translatedPrompt: string;
  translatedCaseStudy?: string;
  translatedOptions: Record<string, string>;
  translatedMatchingPrompts?: Record<string, string>;
  translatedExplanation?: string;
  generatedAt: string;
}
