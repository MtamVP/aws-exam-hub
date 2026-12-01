import { CertificationLevel } from './exam';

export type LessonImportance = 'core' | 'exam-must' | 'reference';

export interface LearnLesson {
  id: string;
  trackId: string;
  group: string;
  sectionNumber?: string;
  title: string;
  summary: string;
  domainTag?: string;
  importance?: LessonImportance;
  estimatedMinutes: number;
  sourceFile: string;
  content: string;
}

export type LearnLessonMeta = Omit<LearnLesson, 'content'> & {
  contentUrl: string;
  content?: string;
};

export interface LearnTrack {
  id: string;
  code: string;
  shortName: string;
  title: string;
  subtitle: string;
  level: CertificationLevel;
  examDomains: Array<{ name: string; weightPercent: number }>;
  groups: string[];
  lessonCount: number;
  linkedExamCode?: string;
  comingSoon?: boolean;
  loadLessons?: () => Promise<LearnLesson[]>;
  loadLessonIndex?: () => Promise<LearnLessonMeta[]>;
  loadLessonContent?: (lesson: LearnLessonMeta) => Promise<string>;
}

export type LearnProgressMap = Record<string, boolean>;
