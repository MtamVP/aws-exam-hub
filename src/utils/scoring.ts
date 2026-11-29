import {
  DomainResult,
  Exam,
  ExamAttempt,
  ExamQuestion,
  ExamSession,
  UserAnswer,
} from '../types/exam';
import { normalizeDomainKey } from './examBuilder';

/**
 * Checks whether a question has a complete answer according to Pearson VUE rules.
 */
export function isQuestionAnswered(q: ExamQuestion, ans?: UserAnswer): boolean {
  if (!ans) return false;
  switch (q.type) {
    case 'single':
      return Array.isArray(ans.selected) && ans.selected.length === 1;
    case 'multiple': {
      const required = q.selectCount ?? 2;
      return Array.isArray(ans.selected) && ans.selected.length === required;
    }
    case 'ordering':
      return (
        Array.isArray(ans.order) &&
        q.options.length > 0 &&
        ans.order.length === q.options.length
      );
    case 'matching': {
      const prompts = q.matchingPrompts ?? [];
      if (prompts.length === 0 || !ans.mapping) return false;
      return prompts.every((p) => Boolean(ans.mapping?.[p.id]));
    }
    default:
      return false;
  }
}

/**
 * Checks whether a question has been started (partially answered) but is not yet complete.
 */
export function isQuestionPartiallyAnswered(
  q: ExamQuestion,
  ans?: UserAnswer,
): boolean {
  if (!ans || isQuestionAnswered(q, ans)) return false;
  switch (q.type) {
    case 'multiple':
      return Array.isArray(ans.selected) && ans.selected.length > 0;
    case 'matching':
      return Boolean(
        ans.mapping && Object.values(ans.mapping).some((v) => Boolean(v)),
      );
    case 'ordering':
      return Array.isArray(ans.order) && ans.order.length > 0;
    default:
      return false;
  }
}

/**
 * Grades a single question using strict All-or-Nothing credit (no partial credit).
 */
export function gradeQuestion(q: ExamQuestion, ans?: UserAnswer): boolean {
  if (!ans || !isQuestionAnswered(q, ans)) return false;

  switch (q.type) {
    case 'single': {
      const expected = q.correctAnswer?.[0];
      return Boolean(expected && ans.selected?.[0] === expected);
    }
    case 'multiple': {
      const expected = [...(q.correctAnswer ?? [])].sort();
      const actual = [...(ans.selected ?? [])].sort();
      if (expected.length === 0 || expected.length !== actual.length) {
        return false;
      }
      return expected.every((val, idx) => val === actual[idx]);
    }
    case 'ordering': {
      const expected = q.correctAnswer ?? [];
      const actual = ans.order ?? [];
      if (expected.length === 0 || expected.length !== actual.length) {
        return false;
      }
      return expected.every((val, idx) => val === actual[idx]);
    }
    case 'matching': {
      const expectedMap = q.correctMapping ?? {};
      const actualMap = ans.mapping ?? {};
      const keys = Object.keys(expectedMap);
      if (keys.length === 0) return false;
      return keys.every((k) => actualMap[k] === expectedMap[k]);
    }
    default:
      return false;
  }
}

/**
 * Calculates official AWS scaled score (100 - 1000) and per-domain breakdown.
 * Scaled score formula: 100 + (Correct_Scored / Total_Scored) * 900.
 */
export function calculateExamResult(
  exam: Exam,
  session: ExamSession,
  completedAt = new Date().toISOString(),
): ExamAttempt {
  let activeQuestions: ExamQuestion[];
  if (session.questionOrder && session.questionOrder.length > 0) {
    const byNum = new Map(exam.questions.map((q) => [q.number, q]));
    activeQuestions = session.questionOrder
      .map((num) => byNum.get(num))
      .filter((q): q is ExamQuestion => Boolean(q));
  } else if (session.questionFilterSubset && session.questionFilterSubset.length > 0) {
    const activeNumbers = new Set(session.questionFilterSubset);
    activeQuestions = exam.questions.filter((q) => activeNumbers.has(q.number));
  } else {
    activeQuestions = exam.questions;
  }

  const questionResults: Record<number, boolean> = {};
  let scoredCorrect = 0;
  let scoredTotal = 0;
  let unscoredCorrect = 0;
  let unscoredTotal = 0;

  for (const q of activeQuestions) {
    const isCorrect = gradeQuestion(q, session.answers[q.number]);
    questionResults[q.number] = isCorrect;
    if (q.scored) {
      scoredTotal += 1;
      if (isCorrect) scoredCorrect += 1;
    } else {
      unscoredTotal += 1;
      if (isCorrect) unscoredCorrect += 1;
    }
  }

  const totalCorrect = scoredCorrect + unscoredCorrect;
  const totalQuestions = activeQuestions.length;

  const denominator = scoredTotal > 0 ? scoredTotal : totalQuestions;
  const numerator = scoredTotal > 0 ? scoredCorrect : totalCorrect;
  const scaledScore =
    denominator > 0 ? Math.round(100 + (numerator / denominator) * 900) : 100;
  const passed = scaledScore >= exam.passingScore;

  // Build domain results in blueprint order, plus any extra domains found on questions
  const domainMap = new Map<
    string,
    {
      display: string;
      weightPercent?: number;
      scoredTotal: number;
      scoredCorrect: number;
      allTotal: number;
      allCorrect: number;
    }
  >();

  for (const bp of exam.domains) {
    const key = normalizeDomainKey(bp.name || bp.id);
    domainMap.set(key, {
      display: bp.name,
      weightPercent: bp.weightPercent,
      scoredTotal: 0,
      scoredCorrect: 0,
      allTotal: 0,
      allCorrect: 0,
    });
  }

  for (const q of activeQuestions) {
    const key = normalizeDomainKey(q.domain);
    const existing = domainMap.get(key) ?? {
      display: q.domain,
      scoredTotal: 0,
      scoredCorrect: 0,
      allTotal: 0,
      allCorrect: 0,
    };
    const correct = questionResults[q.number];
    existing.allTotal += 1;
    if (correct) existing.allCorrect += 1;
    if (q.scored) {
      existing.scoredTotal += 1;
      if (correct) existing.scoredCorrect += 1;
    }
    domainMap.set(key, existing);
  }

  const domainResults: DomainResult[] = Array.from(domainMap.values())
    .filter((d) => d.allTotal > 0)
    .map((d) => {
      const denom = d.scoredTotal > 0 ? d.scoredTotal : d.allTotal;
      const numer = d.scoredTotal > 0 ? d.scoredCorrect : d.allCorrect;
      const accuracyPercent = denom > 0 ? Math.round((numer / denom) * 100) : 0;
      return {
        domain: d.display,
        weightPercent: d.weightPercent,
        scoredTotal: d.scoredTotal,
        scoredCorrect: d.scoredCorrect,
        allTotal: d.allTotal,
        allCorrect: d.allCorrect,
        accuracyPercent,
        meetsCompetency: accuracyPercent >= 70,
      };
    });

  const timeAllowedSeconds = session.timeAllowedSeconds ?? exam.timeAllowedMinutes * 60;
  const timeUsedSeconds = session.untimed
    ? Math.max(0, session.elapsedSeconds ?? 0)
    : Math.max(0, timeAllowedSeconds - session.remainingSeconds);

  return {
    id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    examId: exam.id,
    examCode: exam.code,
    examTitle: exam.title,
    candidateName: session.candidateName.trim() || 'AWS Candidate',
    mode: session.mode,
    startedAt: session.startedAt,
    completedAt,
    timeUsedSeconds,
    timeAllowedSeconds,
    scaledScore,
    passingScore: exam.passingScore,
    passed,
    scoredCorrect,
    scoredTotal,
    unscoredCorrect,
    unscoredTotal,
    totalCorrect,
    totalQuestions,
    domainResults,
    answers: session.answers,
    flagged: session.flagged,
    questionResults,
    configSummary: session.configSummary,
  };
}

export function formatAnswerSummary(
  q: ExamQuestion,
  ans?: UserAnswer,
): string {
  if (!ans) return 'Unanswered';
  switch (q.type) {
    case 'single':
      return ans.selected?.[0] ?? 'Unanswered';
    case 'multiple':
      return ans.selected && ans.selected.length > 0
        ? [...ans.selected].sort().join(', ')
        : 'Unanswered';
    case 'ordering':
      return ans.order && ans.order.length > 0
        ? ans.order.join(' → ')
        : 'Unanswered';
    case 'matching': {
      const prompts = q.matchingPrompts ?? [];
      if (!ans.mapping) return 'Unanswered';
      const pairs = prompts
        .filter((p) => ans.mapping?.[p.id])
        .map((p) => `${p.id}-${ans.mapping![p.id]}`);
      return pairs.length > 0 ? pairs.join(', ') : 'Unanswered';
    }
    default:
      return 'Unanswered';
  }
}

export function formatCorrectAnswer(q: ExamQuestion): string {
  switch (q.type) {
    case 'single':
      return q.correctAnswer?.[0] ?? '—';
    case 'multiple':
      return q.correctAnswer?.length ? q.correctAnswer.join(', ') : '—';
    case 'ordering':
      return q.correctAnswer?.length ? q.correctAnswer.join(' → ') : '—';
    case 'matching': {
      const map = q.correctMapping ?? {};
      const keys = Object.keys(map).sort();
      return keys.length ? keys.map((k) => `${k}-${map[k]}`).join(', ') : '—';
    }
    default:
      return '—';
  }
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}
