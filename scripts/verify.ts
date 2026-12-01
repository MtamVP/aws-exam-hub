function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}
function assertEqual<T>(actual: T, expected: T, msg = ''): void {
  if (actual !== expected) {
    throw new Error(`${msg ? msg + ': ' : ''}Expected ${String(expected)}, got ${String(actual)}`);
  }
}
function assertDeepEqual(actual: unknown, expected: unknown, msg = ''): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `${msg ? msg + ': ' : ''}Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    );
  }
}
const check = { equal: assertEqual, deepEqual: assertDeepEqual, ok: assert };
import fs from 'fs';
import path from 'path';
import { CLF_C02_EXAM } from '../src/data/exams/clf-c02';
import { AIF_C01_EXAM } from '../src/data/exams/aif-c01';
import { Exam, ExamSession, UserAnswer } from '../src/types/exam';
import { calculateExamResult, gradeQuestion } from '../src/utils/scoring';
import {
  ParsedPage,
  PositionedItem,
  groupItemsToLines,
  parseExamsFromJson,
  parseStructuredPagesToExams,
} from '../src/utils/pdfExamParser';
import { SAMPLE_EXAM_JSON } from '../src/utils/promptTemplates';
import {
  buildSessionExportJson,
  parseSessionImportJson,
} from '../src/utils/storage';
import {
  buildOptionOrderMap,
  buildQuestionOrder,
  computeTimeAllowedSeconds,
} from '../src/utils/examBuilder';
import {
  GEMINI_MODELS,
  buildQuestionSystemPrompt,
  parseBilingualTranslationJson,
  resolveModelSlug,
} from '../src/utils/aiClient';
import {
  isLikelyVietnamese,
  protectAwsTerms,
  restoreAwsTerms,
  segmentAwsTerms,
  splitIntoChunks,
  translateQuestionFree,
} from '../src/utils/translator';
import { DomLikeNode, installDomSafetyPatch } from '../src/utils/domSafety';
import { LearnLessonMeta } from '../src/types/learn';
import { BUILTIN_EXAM_METAS } from '../src/data/exams/meta';

function verifyExamIntegrity(
  exam: Exam,
  expectedDomainScoredCounts: Record<string, number>,
) {
  check.equal(exam.questions.length, 65, `${exam.code} must have 65 questions`);
  const scored = exam.questions.filter((q) => q.scored);
  const unscored = exam.questions.filter((q) => !q.scored);
  check.equal(scored.length, 50, `${exam.code} must have 50 scored questions`);
  check.equal(unscored.length, 15, `${exam.code} must have 15 unscored questions`);

  const domainCounts: Record<string, number> = {};
  exam.questions.forEach((q, idx) => {
    check.equal(q.number, idx + 1, `${exam.code} question numbering mismatch at ${idx}`);
    check.ok(!q.prompt.includes('\uFFFD'), `${exam.code} Q${q.number} prompt contains U+FFFD`);
    check.ok(!q.explanation.includes('\uFFFD'), `${exam.code} Q${q.number} explanation contains U+FFFD`);
    check.ok(q.explanation.trim().length > 10, `${exam.code} Q${q.number} missing explanation`);
    q.options.forEach((o) => {
      check.ok(!o.text.includes('\uFFFD'), `${exam.code} Q${q.number} opt ${o.id} contains U+FFFD`);
    });

    const optIds = new Set(q.options.map((o) => o.id));
    if (q.type === 'matching') {
      check.ok(q.matchingPrompts && q.matchingPrompts.length === 4, `${exam.code} Q${q.number} matching prompts`);
      check.ok(q.correctMapping, `${exam.code} Q${q.number} missing correctMapping`);
      for (const val of Object.values(q.correctMapping)) {
        check.ok(optIds.has(val), `${exam.code} Q${q.number} invalid mapping ${val}`);
      }
    } else {
      check.ok(q.correctAnswer && q.correctAnswer.length >= 1, `${exam.code} Q${q.number} missing correctAnswer`);
      for (const ans of q.correctAnswer) {
        check.ok(optIds.has(ans), `${exam.code} Q${q.number} invalid answer ${ans}`);
      }
      if (q.type === 'multiple') {
        check.equal(q.options.length, 5, `${exam.code} Q${q.number} multiple must have 5 options`);
        check.equal(q.correctAnswer.length, 2, `${exam.code} Q${q.number} multiple must have 2 answers`);
      }
    }

    if (q.scored) {
      const prefix = q.domain.match(/^(D\d+)/)?.[1] ?? q.domain;
      domainCounts[prefix] = (domainCounts[prefix] ?? 0) + 1;
    }
  });

  for (const [dom, expectedCount] of Object.entries(expectedDomainScoredCounts)) {
    check.equal(
      domainCounts[dom],
      expectedCount,
      `${exam.code} ${dom} scored count expected ${expectedCount}, got ${domainCounts[dom]}`,
    );
  }
  console.log(`✔ ${exam.code} integrity verified (65 Qs, 50 Scored / 15 Unscored, exact domains)`);
}

function buildPerfectAnswers(exam: Exam): Record<number, UserAnswer> {
  const answers: Record<number, UserAnswer> = {};
  for (const q of exam.questions) {
    if (q.type === 'matching') answers[q.number] = { mapping: { ...q.correctMapping } };
    else if (q.type === 'ordering') answers[q.number] = { order: [...(q.correctAnswer ?? [])] };
    else answers[q.number] = { selected: [...(q.correctAnswer ?? [])] };
  }
  return answers;
}

function makeSession(exam: Exam, answers: Record<number, UserAnswer>): ExamSession {
  return {
    examId: exam.id,
    candidateName: 'Test Candidate',
    mode: 'exam',
    startedAt: new Date().toISOString(),
    remainingSeconds: 1800,
    currentQuestionIndex: 0,
    answers,
    flagged: [],
    strikethroughs: {},
    scratchpad: '',
  };
}

function verifyScoringEngine() {
  // 50/50 scored => 1000 PASS
  const perfectAnswers = buildPerfectAnswers(CLF_C02_EXAM);
  const res1000 = calculateExamResult(CLF_C02_EXAM, makeSession(CLF_C02_EXAM, perfectAnswers));
  check.equal(res1000.scaledScore, 1000);
  check.equal(res1000.passed, true);

  // Break all 15 unscored questions — score must remain 1000!
  const unscoredBroken = { ...perfectAnswers };
  for (const q of CLF_C02_EXAM.questions) {
    if (!q.scored) delete unscoredBroken[q.number];
  }
  const resUnscoredIgnored = calculateExamResult(
    CLF_C02_EXAM,
    makeSession(CLF_C02_EXAM, unscoredBroken),
  );
  check.equal(resUnscoredIgnored.scaledScore, 1000);
  check.equal(resUnscoredIgnored.unscoredCorrect, 0);

  // Leave exactly 34 scored correct => 100 + (34/50)*900 = 712 PASS
  const scoredQs = CLF_C02_EXAM.questions.filter((q) => q.scored);
  const ans34 = { ...perfectAnswers };
  for (const q of scoredQs.slice(34)) delete ans34[q.number];
  const res712 = calculateExamResult(CLF_C02_EXAM, makeSession(CLF_C02_EXAM, ans34));
  check.equal(res712.scaledScore, 712);
  check.equal(res712.passed, true);

  // Leave exactly 33 scored correct => 100 + (33/50)*900 = 694 FAIL
  const ans33 = { ...perfectAnswers };
  for (const q of scoredQs.slice(33)) delete ans33[q.number];
  const res694 = calculateExamResult(CLF_C02_EXAM, makeSession(CLF_C02_EXAM, ans33));
  check.equal(res694.scaledScore, 694);
  check.equal(res694.passed, false);

  // 0/50 => 100 FAIL
  const res100 = calculateExamResult(CLF_C02_EXAM, makeSession(CLF_C02_EXAM, {}));
  check.equal(res100.scaledScore, 100);
  check.equal(res100.passed, false);

  // Strict all-or-nothing on multiple / ordering / matching
  const q5 = CLF_C02_EXAM.questions[4]; // A, C
  check.equal(gradeQuestion(q5, { selected: ['A'] }), false);
  check.equal(gradeQuestion(q5, { selected: ['A', 'B'] }), false);
  check.equal(gradeQuestion(q5, { selected: ['C', 'A'] }), true);

  const q13 = AIF_C01_EXAM.questions[12]; // ordering B, D, A, C
  check.equal(gradeQuestion(q13, { order: ['B', 'D', 'C', 'A'] }), false);
  check.equal(gradeQuestion(q13, { order: ['B', 'D', 'A', 'C'] }), true);

  const q19 = AIF_C01_EXAM.questions[18]; // matching 1-C, 2-A, 3-D, 4-B
  check.equal(gradeQuestion(q19, { mapping: { '1': 'C', '2': 'A', '3': 'D' } }), false);
  check.equal(gradeQuestion(q19, { mapping: { '1': 'C', '2': 'A', '3': 'D', '4': 'B' } }), true);

  console.log('✔ Scoring engine verified (scaled scores 100/694/712/1000, unscored ignored, no partial credit)');
}

function makeLine(y: number, entries: Array<[number, string]>): PositionedItem[] {
  return entries.map(([x, str]) => ({ str, x, y, width: str.length * 5, height: 10 }));
}

function verifyParsers() {
  // 1. Verify JSON parser with sample template
  const jsonRes = parseExamsFromJson(SAMPLE_EXAM_JSON);
  check.equal(jsonRes.exams.length, 1);
  check.equal(jsonRes.exams[0].questions.length, 4);
  check.equal(jsonRes.stats.matchedAnswersCount, 4);

  // 2. Verify structured PDF layout parser with Cover + 4 types + CaseStudy + 5-column Answer Key
  const page1Items = [
    ...makeLine(760, [[40, 'AWS TRAINING & CERTIFICATION | SIMULATION']]),
    ...makeLine(740, [[40, 'PEARSON VUE TESTING INTERFACE — PAPER EDITION']]),
    ...makeLine(700, [[40, 'AWS Certified Solutions Architect']]),
    ...makeLine(660, [[40, 'EXAM CODE']]),
    ...makeLine(645, [[40, 'SAA-C03']]),
    ...makeLine(620, [[40, 'TIME ALLOWED']]),
    ...makeLine(605, [[40, '130 Minutes']]),
    ...makeLine(580, [[40, 'PASSING SCORE']]),
    ...makeLine(565, [[40, '720 / 1000']]),
    ...makeLine(520, [[40, 'OFFICIAL EXAM BLUEPRINT & SCORED DOMAIN WEIGHTING']]),
    ...makeLine(500, [[40, 'Domain 1: Design Secure Architectures 50% (2 Scored)']]),
  ];

  const page2Items = [
    ...makeLine(760, [[40, 'Case Study: CloudCorp Migration (Questions 3-3)']]),
    ...makeLine(740, [[40, 'CloudCorp is migrating workloads to AWS with strict latency requirements.']]),
    ...makeLine(700, [[40, 'Question 1'], [500, 'Flag for Review']]),
    ...makeLine(680, [[40, 'Which service stores secrets and rotates them?']]),
    ...makeLine(660, [[40, 'A. IAM']]),
    ...makeLine(645, [[40, 'B. AWS Secrets Manager']]),
    ...makeLine(630, [[40, 'C. S3']]),
    ...makeLine(615, [[40, 'D. EC2']]),
    ...makeLine(580, [[40, 'Question 2']]),
    ...makeLine(560, [[40, 'Match each service with its role.']]),
    ...makeLine(540, [[40, 'AWS Services / Techniques'], [300, 'Business Use Cases']]),
    ...makeLine(520, [[40, 'A. Amazon S3'], [300, '1. Relational database']]),
    ...makeLine(500, [[40, 'B. Amazon RDS'], [300, '2. Object storage']]),
    ...makeLine(460, [[40, 'Question 3']]),
    ...makeLine(440, [[40, 'Which TWO services provide serverless compute? (Choose TWO.)']]),
    ...makeLine(420, [[40, 'A. AWS Lambda']]),
    ...makeLine(405, [[40, 'B. AWS Fargate']]),
    ...makeLine(390, [[40, 'C. Amazon EC2']]),
    ...makeLine(375, [[40, 'D. Amazon EBS']]),
    ...makeLine(360, [[40, 'E. Amazon VPC']]),
  ];

  const page3Items = [
    ...makeLine(760, [[40, 'COMPLETE ANSWER KEY & SCORING GUIDE']]),
    ...makeLine(740, [[40, 'AWS Certified Solutions Architect (SAA-C03)']]),
    ...makeLine(700, [
      [40, 'Q#'],
      [80, 'Answer'],
      [140, 'Type'],
      [210, 'Domain'],
      [330, 'Brief Explanation (Tiếng Việt)'],
    ]),
    ...makeLine(670, [
      [40, '1'],
      [80, 'B'],
      [140, 'SCORED'],
      [210, 'D1: Security'],
      [330, 'Secrets Manager hỗ trợ xoay vòng mật khẩu tự động.'],
    ]),
    ...makeLine(640, [
      [40, '2'],
      [80, '1-B, 2-A'],
      [140, 'SCORED'],
      [210, 'D1: Security'],
      [330, 'RDS là CSDL quan hệ, S3 là object storage.'],
    ]),
    ...makeLine(610, [
      [40, '3'],
      [80, 'A, B'],
      [140, 'UNSCORED'],
      [210, 'D1: Security'],
      [330, 'Lambda và Fargate là compute serverless.'],
    ]),
  ];

  const pages: ParsedPage[] = [page1Items, page2Items, page3Items].map((items, i) => ({
    pageNumber: i + 1,
    width: 600,
    height: 800,
    items,
    lines: groupItemsToLines(items),
  }));

  const pdfRes = parseStructuredPagesToExams(pages);
  check.equal(pdfRes.exams.length, 1);
  const parsed = pdfRes.exams[0];
  check.equal(parsed.code, 'SAA-C03');
  check.equal(parsed.timeAllowedMinutes, 130);
  check.equal(parsed.questions.length, 3);
  check.deepEqual(parsed.questions[0].correctAnswer, ['B']);
  check.equal(parsed.questions[1].type, 'matching');
  check.deepEqual(parsed.questions[1].correctMapping, { '1': 'B', '2': 'A' });
  check.equal(parsed.questions[2].type, 'multiple');
  check.equal(parsed.questions[2].scored, false);
  check.ok(parsed.questions[2].caseStudy?.title.includes('CloudCorp'));
  check.deepEqual(parsed.questions[2].correctAnswer, ['A', 'B']);

  console.log('✔ JSON & PDF layout parsers verified (cover, matching 2-col, multiple, caseStudy, 5-col key table)');
}

function verifyPortableSessionRoundtrip() {
  const session = makeSession(CLF_C02_EXAM, { 1: { selected: ['B'] }, 5: { selected: ['A', 'C'] } });
  session.currentQuestionIndex = 12;
  session.flagged = [5, 12];
  session.scratchpad = 'Check IAM vs KMS';

  const exported = buildSessionExportJson(CLF_C02_EXAM, session);
  const imported = parseSessionImportJson(exported, [CLF_C02_EXAM, AIF_C01_EXAM]);
  check.equal(imported.exam.id, CLF_C02_EXAM.id);
  check.equal(imported.shouldSaveCustomExam, false);
  check.equal(imported.session.currentQuestionIndex, 12);
  check.deepEqual(imported.session.flagged, [5, 12]);
  check.equal(imported.session.scratchpad, 'Check IAM vs KMS');

  // Custom exam roundtrip when target device doesn't have the custom exam yet
  const customExam = parseExamsFromJson(SAMPLE_EXAM_JSON).exams[0];
  const customSession = makeSession(customExam, { 1: { selected: ['B'] } });
  const exportedCustom = buildSessionExportJson(customExam, customSession);
  const importedCustom = parseSessionImportJson(exportedCustom, [CLF_C02_EXAM]);
  check.equal(importedCustom.shouldSaveCustomExam, true);
  check.equal(importedCustom.exam.code, 'SAA-SAMPLE');

  // Reject invalid JSON
  let threw = false;
  try {
    parseSessionImportJson('{"bad": true}', [CLF_C02_EXAM]);
  } catch {
    threw = true;
  }
  check.ok(threw, 'Invalid session JSON must throw');
  console.log('✔ Portable session export/import verified (builtin, custom exam embedded, invalid rejected)');
}

function verifyExamBuilderAndShuffle() {
  // 1. 20 random shuffles of AIF-C01 must keep Case Study Q26-28 contiguous [26, 27, 28]
  for (let i = 0; i < 20; i++) {
    const order = buildQuestionOrder(AIF_C01_EXAM, {
      selectedDomains: [],
      shuffleQuestions: true,
      questionLimit: 'all',
    });
    check.equal(order.length, 65, 'Shuffled AIF-C01 must retain all 65 questions');
    const idx26 = order.indexOf(26);
    check.ok(idx26 >= 0, 'Q26 present');
    check.equal(order[idx26 + 1], 27, 'Q27 must immediately follow Q26');
    check.equal(order[idx26 + 2], 28, 'Q28 must immediately follow Q27');
  }

  // 2. Domain filter & question limit
  const d1Order = buildQuestionOrder(CLF_C02_EXAM, {
    selectedDomains: ['D1'],
    shuffleQuestions: true,
    questionLimit: 10,
  });
  check.equal(d1Order.length, 10);
  for (const num of d1Order) {
    const q = CLF_C02_EXAM.questions.find((x) => x.number === num)!;
    check.ok(q.domain.startsWith('D1:'), `Expected D1 question, got ${q.domain}`);
  }

  // 3. Option shuffling only affects single & multiple, preserving exact option IDs
  const optMap = buildOptionOrderMap(AIF_C01_EXAM, [1, 5, 13, 19], true);
  check.equal(optMap[1]?.length, 4);
  check.deepEqual([...(optMap[1] ?? [])].sort(), ['A', 'B', 'C', 'D']);
  check.equal(optMap[5]?.length, 5);
  check.deepEqual([...(optMap[5] ?? [])].sort(), ['A', 'B', 'C', 'D', 'E']);
  check.equal(optMap[13], undefined, 'Ordering question options must not be shuffled');
  check.equal(optMap[19], undefined, 'Matching question options must not be shuffled');

  // 4. Time presets (standard, esl30, fast, untimed)
  check.deepEqual(computeTimeAllowedSeconds(CLF_C02_EXAM, 65, 'standard'), {
    timeAllowedSeconds: 90 * 60,
    untimed: false,
  });
  check.deepEqual(computeTimeAllowedSeconds(CLF_C02_EXAM, 65, 'esl30'), {
    timeAllowedSeconds: 120 * 60,
    untimed: false,
  });
  check.deepEqual(computeTimeAllowedSeconds(CLF_C02_EXAM, 65, 'fast'), {
    timeAllowedSeconds: 68 * 60,
    untimed: false,
  });
  check.deepEqual(computeTimeAllowedSeconds(CLF_C02_EXAM, 20, 'untimed'), {
    timeAllowedSeconds: 0,
    untimed: true,
  });

  // 5. Untimed + shuffled subset scoring
  const subsetSession = makeSession(CLF_C02_EXAM, { 1: { selected: ['B'] }, 2: { selected: ['C'] } });
  subsetSession.questionOrder = [2, 1];
  subsetSession.untimed = true;
  subsetSession.elapsedSeconds = 123;
  const subsetRes = calculateExamResult(CLF_C02_EXAM, subsetSession);
  check.equal(subsetRes.totalQuestions, 2);
  check.equal(subsetRes.scoredCorrect, 2);
  check.equal(subsetRes.scaledScore, 1000);
  check.equal(subsetRes.timeUsedSeconds, 123);

  console.log('✔ Smart shuffle (Case Study grouping), option shuffle, ESL +30m & untimed verified');
}

function verifyAiPromptSecurity() {
  const q1 = CLF_C02_EXAM.questions[0];

  // Spoiler-free mode during live exam must NEVER include Official Correct Answer or Reference Explanation
  const livePrompt = buildQuestionSystemPrompt(
    {
      examCode: 'CLF-C02',
      examTitle: CLF_C02_EXAM.title,
      question: q1,
      userAnswer: { selected: ['A'] },
      isStrictExam: true,
      revealOfficialAnswer: false,
    },
    'vi',
    false,
  );
  check.ok(livePrompt.includes('CRITICAL SPOILER RULE'), 'Live prompt must include spoiler guard');
  check.ok(!livePrompt.includes('Official Correct Answer:'), 'Live prompt must not leak answer');
  check.ok(!livePrompt.includes('Reference Explanation:'), 'Live prompt must not leak explanation');

  // Hint mode even when revealOfficialAnswer is true must still suppress answer
  const hintPrompt = buildQuestionSystemPrompt(
    {
      examCode: 'CLF-C02',
      examTitle: CLF_C02_EXAM.title,
      question: q1,
      userAnswer: { selected: ['A'] },
      isStrictExam: false,
      revealOfficialAnswer: true,
    },
    'vi',
    true,
  );
  check.ok(hintPrompt.includes('CRITICAL SPOILER RULE'), 'Hint prompt must include spoiler guard');
  check.ok(!hintPrompt.includes('Official Correct Answer:'), 'Hint prompt must not leak answer');

  // Full explanation mode on Score Report / after Check Answer includes official answer & explanation
  const fullPrompt = buildQuestionSystemPrompt(
    {
      examCode: 'CLF-C02',
      examTitle: CLF_C02_EXAM.title,
      question: q1,
      userAnswer: { selected: ['A'] },
      isStrictExam: false,
      revealOfficialAnswer: true,
    },
    'vi',
    false,
  );
  check.ok(fullPrompt.includes('Official Correct Answer: B'), 'Full prompt includes official answer');
  check.ok(fullPrompt.includes('Reference Explanation:'), 'Full prompt includes Vietnamese explanation');
  check.ok(
    fullPrompt.includes('MANDATORY SYSTEMATIC EXPLANATION FORMAT') &&
      fullPrompt.includes('Phân tích loại trừ từng đáp án SAI'),
    'Full prompt enforces systematic option-by-option elimination',
  );

  // Verify bilingual JSON translation parser (with markdown code fences)
  const sampleGeminiReply = `\`\`\`json
  {
    "translatedPrompt": "Một công ty bán lẻ muốn chuyển nền tảng e-commerce lên AWS.",
    "translatedOptions": {
      "A": "Đổi chi phí biến đổi thành chi phí cố định",
      "B": "Ngừng đoán dung lượng (Stop guessing capacity)",
      "C": "Duy trì quyền kiểm soát phần cứng vật lý",
      "D": "Tăng khả năng dự đoán chi phí đầu tư (CapEx)"
    },
    "keyClues": ["unpredictable traffic spikes", "idle server capacity"],
    "whyCorrect": "Stop guessing capacity cho phép scale theo nhu cầu thực tế.",
    "optionBreakdowns": {
      "A": { "isCorrect": false, "reason": "Ngược lại với lợi ích cloud (phải là fixed sang variable)." },
      "B": { "isCorrect": true, "reason": "Đáp ứng đúng nhu cầu mở rộng/thu hẹp tự động." },
      "C": { "isCorrect": false, "reason": "AWS quản lý phần cứng vật lý." },
      "D": { "isCorrect": false, "reason": "Cloud chuyển CapEx thành OpEx." }
    },
    "examTrap": "Cẩn thận câu A đảo ngược thuật ngữ fixed vs variable expense."
  }
  \`\`\``;
  const parsedTrans = parseBilingualTranslationJson(sampleGeminiReply, 'vi');
  check.equal(parsedTrans.language, 'vi');
  check.equal(parsedTrans.keyClues.length, 2);
  check.equal(parsedTrans.optionBreakdowns['B']?.isCorrect, true);
  check.equal(parsedTrans.optionBreakdowns['A']?.isCorrect, false);

  // Verify user's 5 curated Gemini models & live slug resolution
  check.deepEqual(
    GEMINI_MODELS.map((m) => m.id),
    [
      'gemini-4-hydrogen',
      'gemini-3.8-flash',
      'gemini-3.6-flash',
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite',
    ],
  );
  check.equal(GEMINI_MODELS[0].badge, 'New');

  const mockLiveModels = [
    { id: 'gemini-4-hydrogen-preview', label: 'Gemini 4 Hydrogen' },
    { id: 'gemini-3.5-flash-lite-preview', label: 'Gemini 3.5 Flash-Lite Preview' },
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
  ];
  check.equal(resolveModelSlug('gemini-3.8-flash', mockLiveModels), 'gemini-3.8-flash');
  check.equal(
    resolveModelSlug('gemini-3.5-flash-lite', mockLiveModels),
    'gemini-3.5-flash-lite-preview',
  );
  check.equal(
    resolveModelSlug('Gemini 4 Hydrogen', mockLiveModels),
    'gemini-4-hydrogen-preview',
  );
  check.equal(resolveModelSlug('nonexistent-model', mockLiveModels), null);

  console.log('✔ Gemini BYOK systematic prompt, curated models & live slug resolution verified');
}

async function verifyZeroAiTranslator() {
  // 1. AWS technical terms & acronyms are masked and restored even if MT mutates token case/spacing
  const rawPrompt =
    'A company stores logs in Amazon S3 and encrypts objects with AWS KMS inside a private VPC using IAM and RAG with CapEx.';
  const { masked, tokens } = protectAwsTerms(rawPrompt);
  check.ok(tokens.includes('Amazon S3'), 'Amazon S3 protected');
  check.ok(tokens.includes('AWS KMS'), 'AWS KMS protected');
  check.ok(tokens.includes('VPC'), 'VPC protected');
  check.ok(tokens.includes('IAM'), 'IAM protected');
  check.ok(tokens.includes('RAG'), 'RAG protected');
  check.ok(tokens.includes('CapEx'), 'CapEx protected');
  check.ok(!masked.includes('Amazon S3'), 'Raw service name masked');

  const simulatedMtOutput = masked
    .replace('__AWS0__', '__aws0__')
    .replace('__AWS1__', '__ AWS 1 __');
  const restored = restoreAwsTerms(simulatedMtOutput, tokens);
  check.ok(restored.includes('Amazon S3'), 'Amazon S3 restored despite lowercase MT');
  check.ok(restored.includes('AWS KMS'), 'AWS KMS restored despite whitespace MT');

  // 2. Sentence-aware chunking keeps chunks <= 420 chars and preserves words
  const longText = Array.from({ length: 12 }, (_, i) => `Sentence number ${i + 1} explains an AWS security control for compliance auditing.`).join(' ');
  const chunks = splitIntoChunks(longText, 420);
  check.ok(chunks.length >= 2, 'Long text split into multiple chunks');
  check.ok(chunks.every((c) => c.length <= 420), 'Every chunk respects maxChars <= 420');
  check.equal(chunks.join(' '), longText, 'Rejoined chunks preserve exact words');

  // 3. Vietnamese detection avoids translating built-in Vietnamese explanations
  check.equal(isLikelyVietnamese('Chọn B vì Amazon S3 hỗ trợ lưu trữ đối tượng.'), true);
  check.equal(
    isLikelyVietnamese('Option B is correct because Amazon S3 provides object storage.'),
    false,
  );

  // 4. Whole-question translation works for newly uploaded English PDF/JSON questions
  const uploadedEnglishQ = {
    number: 1,
    type: 'single' as const,
    scored: true,
    domain: 'D1: Cloud Concepts',
    caseStudy: {
      title: 'Scenario 1',
      content: 'An enterprise migrates workloads to AWS CloudFormation and Amazon EC2.',
    },
    prompt: 'Which service automates infrastructure provisioning on AWS?',
    options: [
      { id: 'A', text: 'AWS CloudFormation' },
      { id: 'B', text: 'Amazon S3' },
      { id: 'C', text: 'AWS Shield' },
      { id: 'D', text: 'Amazon Route 53' },
    ],
    correctAnswer: ['A'],
    explanation: 'AWS CloudFormation models and provisions AWS resources via templates.',
  };

  let callCount = 0;
  const mockMt = async (chunk: string) => {
    callCount += 1;
    return { text: `[VI] ${chunk}`, engine: 'mymemory-free' as const };
  };

  const freeRes = await translateQuestionFree(uploadedEnglishQ, 'vi', mockMt);
  check.equal(freeRes.engine, 'mymemory-free');
  check.ok(
    freeRes.translatedPrompt.startsWith('[VI] '),
    'Uploaded question stem is translated',
  );
  check.ok(
    freeRes.translatedCaseStudy?.includes('AWS CloudFormation') &&
      freeRes.translatedCaseStudy?.includes('Amazon EC2'),
    'Case study AWS services preserved',
  );
  check.ok(
    freeRes.translatedOptions['A'].includes('AWS CloudFormation'),
    'Option AWS service preserved',
  );
  check.ok(
    freeRes.translatedExplanation?.startsWith('[VI] ') &&
      freeRes.translatedExplanation?.includes('AWS CloudFormation'),
    'English explanation on uploaded exam is automatically translated',
  );
  check.ok(callCount >= 7, 'Prompt, caseStudy, 4 options, and English explanation translated');

  // When explanation is already Vietnamese and target is vi, skip MT for explanation
  const builtinViQ = {
    ...uploadedEnglishQ,
    explanation: 'AWS CloudFormation giúp triển khai hạ tầng dưới dạng code (IaC).',
  };
  let viCallCount = 0;
  const freeViRes = await translateQuestionFree(builtinViQ, 'vi', async (chunk) => {
    viCallCount += 1;
    return { text: `[VI] ${chunk}`, engine: 'mymemory-free' };
  });
  check.equal(freeViRes.translatedExplanation, builtinViQ.explanation);
  check.equal(viCallCount, callCount - 1, 'Skipped unnecessary MT call on Vietnamese explanation');

  // 5. segmentAwsTerms splits surrounding prose cleanly while marking AWS terms for notranslate spans
  const sampleText = 'Use Amazon S3 and AWS KMS in a VPC.';
  const segs = segmentAwsTerms(sampleText);
  check.equal(
    segs.map((s) => s.text).join(''),
    sampleText,
    'segmentAwsTerms preserves exact original string',
  );
  const protectedTerms = segs.filter((s) => s.isAwsTerm).map((s) => s.text);
  check.deepEqual(protectedTerms, ['Amazon S3', 'AWS KMS', 'VPC']);

  console.log('✔ General-purpose Zero-AI bilingual translator & AWS segmenter verified');
}

function verifyDomSafetyPatch() {
  class FakeNode implements DomLikeNode {
    parentNode: FakeNode | null = null;
    nodeName: string;
    children: FakeNode[] = [];

    constructor(nodeName: string) {
      this.nodeName = nodeName;
    }

    get firstChild(): FakeNode | null {
      return this.children[0] ?? null;
    }

    removeChild(child: DomLikeNode): DomLikeNode {
      const idx = this.children.indexOf(child as FakeNode);
      if (idx === -1) {
        const err = new Error(
          "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.",
        );
        err.name = 'NotFoundError';
        throw err;
      }
      this.children.splice(idx, 1);
      (child as FakeNode).parentNode = null;
      return child;
    }

    insertBefore(newNode: DomLikeNode, referenceNode: DomLikeNode | null): DomLikeNode {
      const n = newNode as FakeNode;
      if (n.parentNode) n.parentNode.removeChild(n);
      if (!referenceNode) {
        this.children.push(n);
        n.parentNode = this;
        return newNode;
      }
      const idx = this.children.indexOf(referenceNode as FakeNode);
      if (idx === -1) {
        const err = new Error(
          "Failed to execute 'insertBefore' on 'Node': The node before which the new node is to be inserted is not a child of this node.",
        );
        err.name = 'NotFoundError';
        throw err;
      }
      this.children.splice(idx, 0, n);
      n.parentNode = this;
      return newNode;
    }
  }

  installDomSafetyPatch(FakeNode.prototype);

  // Simulate Chrome Google Translate wrapping a React Text node inside 2-level <font><font>#text</font></font>
  const parent = new FakeNode('DIV');
  const outerFont = new FakeNode('FONT');
  const innerFont = new FakeNode('FONT');
  const reactText = new FakeNode('#text');
  parent.insertBefore(outerFont, null);
  outerFont.insertBefore(innerFont, null);
  innerFont.insertBefore(reactText, null);

  // Calling parent.insertBefore(newNode, reactText) where reactText is inside nested <font><font> must not throw
  const sibling = new FakeNode('SPAN');
  parent.insertBefore(sibling, reactText);
  check.equal(parent.children[0], sibling, 'insertBefore placed sibling before outer <font> wrapper');
  check.equal(parent.children[1], outerFont);

  // Calling parent.removeChild(reactText) after external reparenting must not throw NotFoundError
  parent.removeChild(reactText);
  check.equal(reactText.parentNode, null, 'Moved child detached cleanly');
  check.equal(
    parent.children.includes(outerFont),
    false,
    'Empty nested <font><font> translator wrappers cleaned up',
  );

  // Normal removeChild still works
  parent.removeChild(sibling);
  check.equal(parent.children.length, 0);

  console.log('✔ DOM safety patch for external translator removeChild/insertBefore verified');
}

function verifySaaDataIntegrity() {
  const examsMetaPath = path.join(process.cwd(), 'src', 'data', 'generated', 'saa-exams-meta.json');
  const learnIndexPath = path.join(process.cwd(), 'src', 'data', 'generated', 'saa-learn-index.json');
  const publicExamsDir = path.join(process.cwd(), 'public', 'data', 'exams');
  const publicLearnDir = path.join(process.cwd(), 'public', 'data', 'learn', 'saa-c03');

  check.ok(fs.existsSync(examsMetaPath), 'saa-exams-meta.json exists');
  check.ok(fs.existsSync(learnIndexPath), 'saa-learn-index.json exists');
  check.ok(
    !fs.existsSync(path.join(process.cwd(), 'src', 'data', 'generated', 'saa-exams.json')),
    'legacy monolithic saa-exams.json removed',
  );
  check.ok(
    !fs.existsSync(path.join(process.cwd(), 'src', 'data', 'generated', 'saa-learn-lessons.json')),
    'legacy monolithic saa-learn-lessons.json removed',
  );

  // Verify builtin metadata stays in sync
  check.equal(BUILTIN_EXAM_METAS.length, 2, 'Two builtin exam metas exist');
  check.equal(BUILTIN_EXAM_METAS[0].id, CLF_C02_EXAM.id);
  check.equal(BUILTIN_EXAM_METAS[0].questions.length, 0);
  check.equal(BUILTIN_EXAM_METAS[1].id, AIF_C01_EXAM.id);
  check.equal(BUILTIN_EXAM_METAS[1].questions.length, 0);

  const saaExamMetas = JSON.parse(fs.readFileSync(examsMetaPath, 'utf8')) as Exam[];
  check.ok(saaExamMetas.length >= 16, `Expected >= 16 SAA exam metas, got ${saaExamMetas.length}`);

  const saaExams: Exam[] = [];
  for (const meta of saaExamMetas) {
    check.equal(meta.questions.length, 0, `${meta.id} meta must omit questions array`);
    check.equal(meta.lazyDataUrl, `/data/exams/${meta.id}.json`, `${meta.id} lazyDataUrl matches`);
    const fullPath = path.join(publicExamsDir, `${meta.id}.json`);
    check.ok(fs.existsSync(fullPath), `${meta.id}.json exists in public/data/exams/`);
    const fullExam = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as Exam;
    check.equal(fullExam.id, meta.id);
    check.equal(fullExam.totalQuestions, meta.totalQuestions);
    saaExams.push(fullExam);
  }

  const full65Count = saaExams.filter((e) => e.questions.length === 65).length;
  check.ok(full65Count >= 16, `Expected >= 16 full 65-question SAA exams, got ${full65Count}`);

  const validDomains = new Set([
    'D1: Design Secure Architectures',
    'D2: Design Resilient Architectures',
    'D3: Design High-Performing Architectures',
    'D4: Design Cost-Optimized Architectures',
  ]);

  let totalSaaQuestions = 0;
  for (const exam of saaExams) {
    check.equal(exam.code, 'SAA-C03');
    check.equal(exam.level, 'Associate');
    check.equal(exam.passingScore, 720);
    check.equal(exam.questions.length, exam.totalQuestions);
    check.equal(exam.scoredQuestionsCount, exam.questions.length);

    exam.questions.forEach((q, idx) => {
      totalSaaQuestions += 1;
      check.equal(q.number, idx + 1, `${exam.id} sequential Q number`);
      check.ok(q.prompt.trim().length >= 20, `${exam.id} Q${q.number} non-empty prompt`);
      check.ok(!q.prompt.includes('\u0000'), `${exam.id} Q${q.number} no NUL ligature`);
      check.ok(q.options.length >= 4, `${exam.id} Q${q.number} has >= 4 options`);
      for (const opt of q.options) {
        check.ok(opt.text.trim().length > 0, `${exam.id} Q${q.number} opt ${opt.id} non-empty`);
        check.ok(!opt.text.includes('\u0000'), `${exam.id} Q${q.number} opt ${opt.id} no NUL`);
      }
      check.ok(
        Array.isArray(q.correctAnswer) && q.correctAnswer.length >= 1,
        `${exam.id} Q${q.number} has correctAnswer`,
      );
      for (const ansId of q.correctAnswer!) {
        check.ok(
          q.options.some((o) => o.id === ansId),
          `${exam.id} Q${q.number} answer ${ansId} exists in options`,
        );
      }
      if (q.type === 'multiple') {
        check.equal(
          q.correctAnswer!.length,
          q.selectCount ?? 2,
          `${exam.id} Q${q.number} multi-select count matches`,
        );
      }
      check.ok(validDomains.has(q.domain), `${exam.id} Q${q.number} canonical domain: ${q.domain}`);
      check.ok(q.explanation.trim().length > 0, `${exam.id} Q${q.number} has explanation`);

      const allText = `${q.prompt}\n${q.options.map((o) => o.text).join('\n')}\n${q.explanation}`;
      check.ok(
        !/\b(?:Cross-\s+Region|on-\s+premises|cost-\s+effective|Zone-\s+IA|read-\s+only|client-\s+side)\b/.test(
          allText,
        ),
        `${exam.id} Q${q.number} free of PDF hyphen-wrap breaks`,
      );
      check.ok(
        !/\b(?:con\s+guration|con\s+gure|speci\s+c|a\s+nity|noti\s+cation|e\s+cient|tra\s+c)\b/i.test(
          allText,
        ),
        `${exam.id} Q${q.number} free of space-ligature corruption`,
      );
    });
  }

  const quiz01 = saaExams.find((e) => e.id === 'saa-c03-quiz-01');
  check.ok(
    quiz01 &&
      quiz01.questions[57].prompt.includes('```json') &&
      quiz01.questions[57].options[1].text.includes('```json'),
    'IAM Policy quiz questions preserve fenced ```json blocks',
  );

  const lessonMetas = JSON.parse(fs.readFileSync(learnIndexPath, 'utf8')) as LearnLessonMeta[];
  check.ok(lessonMetas.length >= 45, `Expected >= 45 SAA learn lessons, got ${lessonMetas.length}`);

  const lessonsWithContent: Array<LearnLessonMeta & { content: string }> = [];
  for (const meta of lessonMetas) {
    check.equal(meta.trackId, 'saa-c03');
    check.equal(meta.content, undefined, `Lesson meta ${meta.id} must omit heavy content`);
    check.equal(meta.contentUrl, `/data/learn/saa-c03/${meta.id}.json`);
    const lessonPath = path.join(publicLearnDir, `${meta.id}.json`);
    check.ok(fs.existsSync(lessonPath), `${meta.id}.json exists in public/data/learn/saa-c03/`);
    const payload = JSON.parse(fs.readFileSync(lessonPath, 'utf8')) as {
      id: string;
      content: string;
    };
    check.equal(payload.id, meta.id);
    lessonsWithContent.push({ ...meta, content: payload.content });
  }

  const handbookLessons = lessonsWithContent.filter(
    (l) => l.group === 'Sổ tay Lý thuyết (Section 1 → 28)',
  );
  check.equal(
    handbookLessons.length,
    22,
    `Expected exactly 22 handbook section lessons, got ${handbookLessons.length}`,
  );
  const handbookTableCount = handbookLessons.reduce(
    (sum, l) => sum + (l.content.match(/^\| ---/gm)?.length ?? 0),
    0,
  );
  check.ok(
    handbookTableCount >= 20,
    `Expected >= 20 reconstructed & merged GFM tables in handbook lessons, got ${handbookTableCount}`,
  );
  check.ok(
    handbookLessons.some((l) => l.content.includes('**') && l.content.includes('\n- ')),
    'Handbook lessons include formatted bold labels & Markdown bullets',
  );
  for (const hb of handbookLessons) {
    const openParens = (hb.title.match(/\(/g) ?? []).length;
    const closeParens = (hb.title.match(/\)/g) ?? []).length;
    check.equal(openParens, closeParens, `Balanced parentheses in title: ${hb.title}`);
    check.ok(
      !/^\s*-\s+[a-zàáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ,;)\]]/m.test(
        hb.content,
      ),
      `Handbook ${hb.id} has zero orphan lowercase bullets`,
    );
    check.ok(
      !/^-\s+\d+\.\s+/m.test(hb.content),
      `Handbook ${hb.id} has zero "- 1." double markers`,
    );
    check.ok(
      !/`\s+[,.;:!?)\]]/.test(hb.content),
      `Handbook ${hb.id} has no stray space before closing punctuation after code chip`,
    );
  }
  const hb01 = handbookLessons.find((l) => l.id === 'saa-hb-01');
  check.ok(
    hb01 && hb01.content.includes('1. **Tuân thủ pháp lý') && !hb01.content.includes('## 1. Tuân thủ'),
    'Section 1 & 3 renders Region criteria as clean ordered list, not H2 headings',
  );
  const hb02 = handbookLessons.find((l) => l.id === 'saa-hb-02');
  check.ok(
    hb02 && hb02.content.includes('  1. **AWS Management Console'),
    'Section 4 preserves nested numbered list items cleanly',
  );
  const hb20 = handbookLessons.find((l) => l.id === 'saa-hb-20');
  check.ok(
    hb20 && hb20.content.includes('`Usable IPs = 2^(32 - prefix) - 5`'),
    'Section 27 formats VPC subnet IP formula cleanly',
  );
  check.ok(
    lessonsWithContent.some((l) => l.id === 'saa-md-l-quyet-dinh-nhanh'),
    'Includes L-quyet-dinh-nhanh decision trees',
  );
  check.ok(
    lessonsWithContent.some((l) => l.id === 'saa-md-p-architecture-diagrams'),
    'Includes P-architecture-diagrams',
  );

  for (const lesson of lessonsWithContent) {
    check.equal(lesson.trackId, 'saa-c03');
    check.ok(lesson.title.trim().length > 0);
    check.ok(lesson.content.trim().length > 100, `Lesson ${lesson.id} content non-trivial`);
    check.ok(!/[\uE000-\uF8FF]/.test(lesson.content), `Lesson ${lesson.id} free of PUA chars`);
    check.ok(
      !/^Trang\s+\d+\s*\/\s*37/m.test(lesson.content),
      `Lesson ${lesson.id} free of raw PDF page footers`,
    );
  }

  console.log(
    `✔ SAA-C03 split datasets verified (${saaExams.length} exams / ${totalSaaQuestions} Qs, ${lessonsWithContent.length} theory sections, ${handbookTableCount} handbook tables)`,
  );
}

async function main() {
  verifyExamIntegrity(CLF_C02_EXAM, { D1: 12, D2: 15, D3: 17, D4: 6 });
  verifyExamIntegrity(AIF_C01_EXAM, { D1: 10, D2: 12, D3: 14, D4: 7, D5: 7 });
  check.equal(AIF_C01_EXAM.questions[12].type, 'ordering');
  check.equal(AIF_C01_EXAM.questions[46].type, 'ordering');
  check.equal(AIF_C01_EXAM.questions[18].type, 'matching');
  check.equal(AIF_C01_EXAM.questions[49].type, 'matching');
  check.ok(AIF_C01_EXAM.questions[25].caseStudy && AIF_C01_EXAM.questions[27].caseStudy);
  verifyScoringEngine();
  verifyParsers();
  verifyPortableSessionRoundtrip();
  verifyExamBuilderAndShuffle();
  verifyAiPromptSecurity();
  await verifyZeroAiTranslator();
  verifyDomSafetyPatch();
  verifySaaDataIntegrity();
  console.log('\nALL VERIFICATION CHECKS PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
