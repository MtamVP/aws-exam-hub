import { Exam, ExamAttempt, ExamSession } from '../types/exam';

const KEYS = {
  CUSTOM_EXAMS: 'aws_sim_custom_exams_v1',
  ATTEMPTS: 'aws_sim_attempts_v1',
  ACTIVE_SESSIONS: 'aws_sim_active_sessions_v1',
  CANDIDATE_NAME: 'aws_sim_candidate_name_v1',
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('localStorage write failed:', err);
  }
}

export function loadCustomExams(): Exam[] {
  return safeReadJson<Exam[]>(KEYS.CUSTOM_EXAMS, []);
}

export function saveCustomExams(exams: Exam[]): void {
  safeWriteJson(KEYS.CUSTOM_EXAMS, exams);
}

export function loadAttempts(): ExamAttempt[] {
  return safeReadJson<ExamAttempt[]>(KEYS.ATTEMPTS, []);
}

export function saveAttempts(attempts: ExamAttempt[]): void {
  safeWriteJson(KEYS.ATTEMPTS, attempts);
}

export function loadActiveSessions(): Record<string, ExamSession> {
  return safeReadJson<Record<string, ExamSession>>(KEYS.ACTIVE_SESSIONS, {});
}

export function saveActiveSession(session: ExamSession): void {
  const all = loadActiveSessions();
  all[session.examId] = session;
  safeWriteJson(KEYS.ACTIVE_SESSIONS, all);
}

export function clearActiveSession(examId: string): void {
  const all = loadActiveSessions();
  delete all[examId];
  safeWriteJson(KEYS.ACTIVE_SESSIONS, all);
}

export function loadCandidateName(): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return '';
    return window.localStorage.getItem(KEYS.CANDIDATE_NAME) ?? '';
  } catch {
    return '';
  }
}

export function saveCandidateName(name: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(KEYS.CANDIDATE_NAME, name);
  } catch {
    // ignore
  }
}
