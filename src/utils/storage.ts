import { BookmarkEntry, Exam, ExamAttempt, ExamMode, ExamSession } from '../types/exam';

const KEYS = {
  CUSTOM_EXAMS: 'aws_sim_custom_exams_v1',
  ATTEMPTS: 'aws_sim_attempts_v1',
  ACTIVE_SESSIONS: 'aws_sim_active_sessions_v1',
  CANDIDATE_NAME: 'aws_sim_candidate_name_v1',
  BOOKMARKS: 'aws_sim_bookmarks_v1',
  EXAM_THEME: 'aws_sim_exam_theme_v1',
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

export function loadBookmarks(): BookmarkEntry[] {
  return safeReadJson<BookmarkEntry[]>(KEYS.BOOKMARKS, []);
}

export function saveBookmarks(list: BookmarkEntry[]): void {
  safeWriteJson(KEYS.BOOKMARKS, list);
}

export function loadExamTheme(): 'light' | 'dark' {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'light';
    return window.localStorage.getItem(KEYS.EXAM_THEME) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveExamTheme(theme: 'light' | 'dark'): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(KEYS.EXAM_THEME, theme);
  } catch {
    // ignore
  }
}

export function downloadCommunityBundle(exams: Exam[], filename = 'aws-community-exam-pack.json'): void {
  const blob = new Blob([JSON.stringify(exams, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportAttemptsToCsv(attempts: ExamAttempt[]): void {
  const escapeCsv = (val: string | number | boolean) => {
    const str = String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const header = [
    'Exam Code',
    'Exam Title',
    'Candidate',
    'Mode',
    'Completed At',
    'Time Used (sec)',
    'Scaled Score',
    'Passing Score',
    'Result',
    'Scored Correct',
    'Scored Total',
    'Total Correct',
    'Total Questions',
  ];
  const rows = attempts.map((a) =>
    [
      a.examCode,
      a.examTitle,
      a.candidateName,
      a.mode,
      a.completedAt,
      a.timeUsedSeconds,
      a.scaledScore,
      a.passingScore,
      a.passed ? 'PASS' : 'FAIL',
      a.scoredCorrect,
      a.scoredTotal,
      a.totalCorrect,
      a.totalQuestions,
    ]
      .map(escapeCsv)
      .join(','),
  );
  const csvContent = '\uFEFF' + [header.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `aws-exam-history-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export interface ExportedSessionPayload {
  schema: 'aws-exam-session-v1';
  exportedAt: string;
  examId: string;
  examCode: string;
  examTitle: string;
  session: ExamSession;
  customExam?: Exam;
}

export function buildSessionExportJson(exam: Exam, session: ExamSession): string {
  const payload: ExportedSessionPayload = {
    schema: 'aws-exam-session-v1',
    exportedAt: new Date().toISOString(),
    examId: exam.id,
    examCode: exam.code,
    examTitle: exam.title,
    session: {
      ...session,
      examId: exam.id,
    },
    ...(exam.source !== 'builtin' ? { customExam: exam } : {}),
  };
  return JSON.stringify(payload, null, 2);
}

export function downloadSessionJson(exam: Exam, session: ExamSession): void {
  const json = buildSessionExportJson(exam, session);
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${exam.code.toLowerCase()}-session-${stamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseSessionImportJson(
  rawJson: string,
  availableExams: Exam[],
): { exam: Exam; session: ExamSession; shouldSaveCustomExam: boolean } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('File không phải định dạng JSON hợp lệ.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Dữ liệu file phiên làm bài không hợp lệ.');
  }

  const obj = parsed as Partial<ExportedSessionPayload>;
  if (obj.schema !== 'aws-exam-session-v1' || !obj.session || typeof obj.session !== 'object') {
    throw new Error(
      'File này không đúng định dạng phiên làm bài AWS Exam Hub (aws-exam-session-v1).',
    );
  }

  const rawSession = obj.session as Partial<ExamSession>;
  if (
    typeof rawSession.examId !== 'string' ||
    typeof rawSession.remainingSeconds !== 'number' ||
    typeof rawSession.currentQuestionIndex !== 'number' ||
    !rawSession.answers ||
    typeof rawSession.answers !== 'object' ||
    !Array.isArray(rawSession.flagged)
  ) {
    throw new Error('Dữ liệu phiên làm bài bị thiếu thông tin hoặc không hợp lệ.');
  }

  let matchedExam =
    availableExams.find((e) => e.id === obj.examId || e.id === rawSession.examId) ??
    (obj.examCode ? availableExams.find((e) => e.code === obj.examCode) : undefined);

  let shouldSaveCustomExam = false;
  if (!matchedExam && obj.customExam && Array.isArray(obj.customExam.questions)) {
    matchedExam = obj.customExam;
    shouldSaveCustomExam = true;
  }

  if (!matchedExam) {
    throw new Error(
      `Không tìm thấy đề thi (${obj.examCode || obj.examId || 'Unknown'}) trong hệ thống để khôi phục phiên làm bài.`,
    );
  }

  const validModes: ExamMode[] = ['exam', 'practice', 'review', 'sprint'];
  const resolvedMode: ExamMode = validModes.includes(rawSession.mode as ExamMode)
    ? (rawSession.mode as ExamMode)
    : 'exam';

  const normalizedSession: ExamSession = {
    examId: matchedExam.id,
    candidateName:
      typeof rawSession.candidateName === 'string' && rawSession.candidateName.trim()
        ? rawSession.candidateName
        : 'AWS Candidate',
    mode: resolvedMode,
    startedAt:
      typeof rawSession.startedAt === 'string' ? rawSession.startedAt : new Date().toISOString(),
    remainingSeconds: Math.max(0, Math.floor(rawSession.remainingSeconds)),
    currentQuestionIndex: Math.min(
      Math.max(0, Math.floor(rawSession.currentQuestionIndex)),
      Math.max(0, Math.max(matchedExam.questions.length, matchedExam.totalQuestions) - 1),
    ),
    answers: rawSession.answers,
    flagged: rawSession.flagged.map(Number).filter((n) => Number.isFinite(n)),
    strikethroughs:
      rawSession.strikethroughs && typeof rawSession.strikethroughs === 'object'
        ? rawSession.strikethroughs
        : {},
    scratchpad: typeof rawSession.scratchpad === 'string' ? rawSession.scratchpad : '',
    questionFilterSubset: Array.isArray(rawSession.questionFilterSubset)
      ? rawSession.questionFilterSubset.map(Number)
      : undefined,
    questionOrder: Array.isArray(rawSession.questionOrder)
      ? rawSession.questionOrder.map(Number)
      : undefined,
    optionOrderMap:
      rawSession.optionOrderMap && typeof rawSession.optionOrderMap === 'object'
        ? rawSession.optionOrderMap
        : undefined,
    untimed: typeof rawSession.untimed === 'boolean' ? rawSession.untimed : undefined,
    elapsedSeconds:
      typeof rawSession.elapsedSeconds === 'number' ? rawSession.elapsedSeconds : undefined,
    timeAllowedSeconds:
      typeof rawSession.timeAllowedSeconds === 'number'
        ? rawSession.timeAllowedSeconds
        : undefined,
    configSummary:
      rawSession.configSummary && typeof rawSession.configSummary === 'object'
        ? rawSession.configSummary
        : undefined,
  };

  return {
    exam: matchedExam,
    session: normalizedSession,
    shouldSaveCustomExam,
  };
}
