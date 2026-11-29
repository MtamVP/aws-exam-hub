import { ExamQuestion, UserAnswer } from './exam';

export type AiProviderId = 'gemini' | 'openai' | 'openrouter' | 'groq' | 'custom';

export interface AiSettings {
  provider: AiProviderId;
  apiKey: string;
  model: string;
  customBaseUrl?: string;
  language: 'vi' | 'en';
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
