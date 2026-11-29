import { Exam, ExamLaunchConfig, ExamQuestion, TimePreset } from '../types/exam';

/**
 * Extracts normalized domain prefix (e.g. "D1" from "D1: Cloud Concepts" or "Domain 1: ...").
 */
export function normalizeDomainKey(label: string): string {
  const match = label.match(/(?:Domain|D)\s*(\d+)/i);
  if (match) return `D${match[1]}`;
  return label.trim().toLowerCase();
}

/**
 * Fisher-Yates shuffle returning a new array.
 */
export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Filters exam questions by custom subset or selected domain keys.
 */
export function filterQuestionsByConfig(
  exam: Exam,
  config: Pick<ExamLaunchConfig, 'selectedDomains' | 'customQuestionSubset'>,
): ExamQuestion[] {
  let list = exam.questions;
  if (config.customQuestionSubset && config.customQuestionSubset.length > 0) {
    const allowed = new Set(config.customQuestionSubset);
    list = list.filter((q) => allowed.has(q.number));
  }
  if (config.selectedDomains && config.selectedDomains.length > 0) {
    const domainKeys = new Set(config.selectedDomains.map(normalizeDomainKey));
    list = list.filter((q) => domainKeys.has(normalizeDomainKey(q.domain)));
  }
  return list;
}

/**
 * Builds the ordered list of question numbers for a session.
 * Contiguous questions sharing a Case Study ID stay grouped as an atomic block even when shuffled.
 */
export function buildQuestionOrder(
  exam: Exam,
  config: Pick<ExamLaunchConfig, 'selectedDomains' | 'shuffleQuestions' | 'questionLimit' | 'customQuestionSubset'>,
  rng: () => number = Math.random,
): number[] {
  const filtered = filterQuestionsByConfig(exam, config);

  // Group contiguous questions with the same caseStudy.id into atomic blocks
  const blocks: ExamQuestion[][] = [];
  for (const q of filtered) {
    const lastBlock = blocks[blocks.length - 1];
    if (
      q.caseStudy?.id &&
      lastBlock &&
      lastBlock[0].caseStudy?.id === q.caseStudy.id
    ) {
      lastBlock.push(q);
    } else {
      blocks.push([q]);
    }
  }

  const orderedBlocks = config.shuffleQuestions ? shuffleArray(blocks, rng) : blocks;

  if (config.questionLimit === 'all' || config.questionLimit >= filtered.length) {
    return orderedBlocks.flat().map((q) => q.number);
  }

  const target = Math.max(1, config.questionLimit);
  const selected: number[] = [];

  for (const block of orderedBlocks) {
    if (selected.length >= target) break;
    if (selected.length + block.length <= target) {
      for (const q of block) selected.push(q.number);
    } else if (block.length === 1) {
      selected.push(block[0].number);
    }
    // If a multi-question Case Study block exceeds the remaining budget, skip it so it isn't split
  }

  // Fallback if all remaining blocks were multi-question Case Studies and nothing was selected
  if (selected.length === 0 && orderedBlocks.length > 0) {
    for (const q of orderedBlocks[0]) selected.push(q.number);
  }

  return selected;
}

/**
 * Builds shuffled option ID lists for single & multiple choice questions.
 * Ordering and matching questions preserve canonical option order.
 */
export function buildOptionOrderMap(
  exam: Exam,
  questionOrder: number[],
  shuffleOptions: boolean,
  rng: () => number = Math.random,
): Record<number, string[]> {
  if (!shuffleOptions) return {};
  const byNumber = new Map(exam.questions.map((q) => [q.number, q]));
  const map: Record<number, string[]> = {};

  for (const num of questionOrder) {
    const q = byNumber.get(num);
    if (!q) continue;
    if (q.type === 'single' || q.type === 'multiple') {
      map[num] = shuffleArray(
        q.options.map((o) => o.id),
        rng,
      );
    }
  }
  return map;
}

/**
 * Computes time allowance in seconds and untimed flag based on question count and preset.
 */
export function computeTimeAllowedSeconds(
  exam: Exam,
  questionCount: number,
  timePreset: TimePreset,
): { timeAllowedSeconds: number; untimed: boolean } {
  if (timePreset === 'untimed') {
    return { timeAllowedSeconds: 0, untimed: true };
  }

  const ratio =
    exam.totalQuestions > 0 ? Math.min(1, questionCount / exam.totalQuestions) : 1;
  const baseMinutes =
    questionCount >= exam.totalQuestions
      ? exam.timeAllowedMinutes
      : Math.max(5, Math.round(ratio * exam.timeAllowedMinutes));

  if (timePreset === 'esl30') {
    return { timeAllowedSeconds: (baseMinutes + 30) * 60, untimed: false };
  }
  if (timePreset === 'fast') {
    return {
      timeAllowedSeconds: Math.max(5, Math.round(baseMinutes * 0.75)) * 60,
      untimed: false,
    };
  }
  return { timeAllowedSeconds: baseMinutes * 60, untimed: false };
}
