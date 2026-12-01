import { Exam } from '../../types/exam';

export const BUILTIN_EXAM_METAS: Exam[] = [
  {
    id: 'builtin-clf-c02',
    code: 'CLF-C02',
    title: 'AWS Certified Cloud Practitioner',
    subtitle: 'Practice Exam 1 of 2 — Baseline Diagnostic (Full-Length Authentic Simulation)',
    level: 'Foundational',
    timeAllowedMinutes: 90,
    passingScore: 700,
    totalQuestions: 65,
    scoredQuestionsCount: 50,
    unscoredQuestionsCount: 15,
    domains: [
      { id: 'D1', name: 'Domain 1: Cloud Concepts', weightPercent: 24, scoredCount: 12 },
      { id: 'D2', name: 'Domain 2: Security and Compliance', weightPercent: 30, scoredCount: 15 },
      { id: 'D3', name: 'Domain 3: Cloud Technology and Services', weightPercent: 34, scoredCount: 17 },
      { id: 'D4', name: 'Domain 4: Billing, Pricing, and Support', weightPercent: 12, scoredCount: 6 },
    ],
    instructions: [
      'Strict Exam Conditions: Set a countdown timer for 90 minutes. Do not consult study notes, documentation, or external references during the test.',
      'Question Formats: Multiple Choice (1 correct response out of 4 options, marked with circular radio buttons) and Multiple Response (2 correct responses out of 5 options, explicitly labeled "(Choose TWO.)" with square checkboxes).',
      'Unscored Experimental Items: Exactly 15 of the 65 questions are unscored experimental items randomly distributed throughout the exam. They are not identified during the test; answer every question as if it were scored.',
      'No Penalty for Guessing: Unanswered questions are scored as incorrect. Multiple-response, ordering, and matching questions require an exact, complete match for credit (no partial credit).',
      'Flag & Review: Use "Flag for Review" on uncertain items and verify all selections in the Item Review screen before submitting your examination.',
    ],
    source: 'builtin',
    createdAt: '2026-11-29T00:00:00.000Z',
    questions: [],
  },
  {
    id: 'builtin-aif-c01',
    code: 'AIF-C01',
    title: 'AWS Certified AI Practitioner',
    subtitle: 'Practice Exam 2 of 2 — Baseline Diagnostic (Full-Length Authentic Simulation)',
    level: 'Foundational',
    timeAllowedMinutes: 90,
    passingScore: 700,
    totalQuestions: 65,
    scoredQuestionsCount: 50,
    unscoredQuestionsCount: 15,
    domains: [
      { id: 'D1', name: 'Domain 1: Fundamentals of AI and ML', weightPercent: 20, scoredCount: 10 },
      { id: 'D2', name: 'Domain 2: Fundamentals of Generative AI', weightPercent: 24, scoredCount: 12 },
      { id: 'D3', name: 'Domain 3: Applications of Foundation Models', weightPercent: 28, scoredCount: 14 },
      { id: 'D4', name: 'Domain 4: Guidelines for Responsible AI', weightPercent: 14, scoredCount: 7 },
      {
        id: 'D5',
        name: 'Domain 5: Security, Compliance, and Governance for AI Solutions',
        weightPercent: 14,
        scoredCount: 7,
      },
    ],
    instructions: [
      'Strict Exam Conditions: Set a countdown timer for 90 minutes. Do not consult study notes, documentation, or external references during the test.',
      'Question Formats: Multiple Choice (1 of 4), Multiple Response (2 of 5, labeled "(Choose TWO.)"), Ordering (arrange 4 steps in sequence), Matching (match 4 AWS services/techniques to use cases), and a 3-question Case Study.',
      'Unscored Experimental Items: Exactly 15 of the 65 questions are unscored experimental items randomly distributed throughout the exam. They are not identified during the test; answer every question as if it were scored.',
      'No Penalty for Guessing: Unanswered questions are scored as incorrect. Multiple-response, ordering, and matching questions require an exact, complete match for credit (no partial credit).',
      'Flag & Review: Use "Flag for Review" on uncertain items and verify all selections in the Item Review screen before submitting your examination.',
    ],
    source: 'builtin',
    createdAt: '2026-11-29T00:00:00.000Z',
    questions: [],
  },
];

export async function loadBuiltinExamById(examId: string): Promise<Exam | null> {
  if (examId === 'builtin-clf-c02') {
    const mod = await import('./clf-c02');
    return mod.CLF_C02_EXAM;
  }
  if (examId === 'builtin-aif-c01') {
    const mod = await import('./aif-c01');
    return mod.AIF_C01_EXAM;
  }
  return null;
}
