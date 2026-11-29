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
console.log('\nALL VERIFICATION CHECKS PASSED!');
