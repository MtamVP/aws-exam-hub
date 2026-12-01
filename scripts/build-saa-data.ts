import fs from 'fs';
import path from 'path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  Exam,
  ExamDomainBlueprint,
  ExamQuestion,
  QuestionOption,
} from '../src/types/exam';
import { LearnLesson, LearnLessonMeta, LessonImportance } from '../src/types/learn';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'src', 'data', 'generated');
const PUBLIC_EXAMS_DIR = path.join(ROOT, 'public', 'data', 'exams');
const PUBLIC_LEARN_SAA_DIR = path.join(ROOT, 'public', 'data', 'learn', 'saa-c03');

const SAA_DOMAINS: ExamDomainBlueprint[] = [
  { id: 'D1', name: 'D1: Design Secure Architectures', weightPercent: 30, scoredCount: 20 },
  { id: 'D2', name: 'D2: Design Resilient Architectures', weightPercent: 26, scoredCount: 17 },
  {
    id: 'D3',
    name: 'D3: Design High-Performing Architectures',
    weightPercent: 24,
    scoredCount: 16,
  },
  {
    id: 'D4',
    name: 'D4: Design Cost-Optimized Architectures',
    weightPercent: 20,
    scoredCount: 12,
  },
];

const SAA_INSTRUCTIONS: string[] = [
  'Kỳ thi AWS Certified Solutions Architect – Associate (SAA-C03) gồm 65 câu hỏi (130 phút).',
  'Bao gồm câu hỏi chọn 1 đáp án đúng (Multiple Choice) và chọn 2–3 đáp án đúng (Multiple Response).',
  'Điểm quy đổi theo chuẩn 100 – 1000, ngưỡng đạt (Passing Score) là 720 / 1000.',
  'Không áp dụng điểm từng phần (All-or-Nothing); câu Multiple Response yêu cầu chọn đủ số đáp án đúng.',
];

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

/**
 * Repairs font ligatures extracted as NUL (\u0000) in SAA-C03.pdf.
 */
function fixPdfNullLigatures(input: string): string {
  if (!input.includes('\u0000')) return input;

  const exactPairs: Array<[RegExp, string]> = [
    [/tra\u0000c/gi, (m) => (m[0] === 'T' ? 'Traffic' : 'traffic')],
    [/o\u0000oad/gi, 'offload'],
    [/o\u0000ine/gi, 'offline'],
    [/o\u0000ce/gi, (m) => (m[0] === 'O' ? 'Office' : 'office')],
    [/o\u0000er/gi, (m) => (m[0] === 'O' ? 'Offer' : 'offer')],
    [/o\u0000-/gi, 'off-'],
    [/o\u0000\b/gi, 'off'],
    [/di\u0000er/gi, (m) => (m[0] === 'D' ? 'Differ' : 'differ')],
    [/di\u0000cult/gi, 'difficult'],
    [/e\u0000cient/gi, (m) => (m[0] === 'E' ? 'Efficient' : 'efficient')],
    [/e\u0000ciency/gi, (m) => (m[0] === 'E' ? 'Efficiency' : 'efficiency')],
    [/e\u0000ect/gi, (m) => (m[0] === 'E' ? 'Effect' : 'effect')],
    [/e\u0000ort/gi, (m) => (m[0] === 'E' ? 'Effort' : 'effort')],
    [/su\u0000cient/gi, 'sufficient'],
    [/bu\u0000er/gi, (m) => (m[0] === 'B' ? 'Buffer' : 'buffer')],
    [/a\u0000ect/gi, (m) => (m[0] === 'A' ? 'Affect' : 'affect')],
    [/a\u0000nity/gi, 'affinity'],
    [/work\u0000ow/gi, 'workflow'],
    [/data\u0000ow/gi, 'dataflow'],
    [/\u0000ow/g, 'flow'],
    [/\u0000eet/g, 'fleet'],
    [/\u0000exib/g, 'flexib'],
    [/\u0000ag/g, 'flag'],
    [/\u0000at/g, 'flat'],
    [/\u0000ood/g, 'flood'],
    [/\u0000ush/g, 'flush'],
    [/in\u0000ux/gi, 'influx'],
    [/con\u0000ict/gi, 'conflict'],
    [/re\u0000ect/gi, 'reflect'],
    [/in\u0000uence/gi, 'influence'],
    [/p\u0000atform/gi, 'platform'],
    [/ba\u0000le/gi, 'baffle'],
    [/shu\u0000e/gi, 'shuffle'],
    [/sta\u0000/gi, 'staff'],
    [/sni\u0000/gi, 'sniff'],
    [/co\u0000ee/gi, 'coffee'],
    [/cli\u0000/gi, 'cliff'],
    [/\b\u0000le/g, 'file'],
    [/\b\u0000lter/g, 'filter'],
    [/\b\u0000rst/g, 'first'],
    [/\b\u0000nd/g, 'find'],
    [/\b\u0000nanc/g, 'financ'],
    [/\b\u0000rewall/g, 'firewall'],
    [/\b\u0000eld/g, 'field'],
    [/\b\u0000ve/g, 'five'],
    [/\b\u0000x/g, 'fix'],
  ] as unknown as Array<[RegExp, string]>;

  let out = input;
  // Run deterministic replacements preserving case cleanly
  const replMap: Array<[RegExp, string]> = [
    [/Tra\u0000c/g, 'Traffic'],
    [/tra\u0000c/g, 'traffic'],
    [/O\u0000oad/g, 'Offload'],
    [/o\u0000oad/g, 'offload'],
    [/O\u0000ine/g, 'Offline'],
    [/o\u0000ine/g, 'offline'],
    [/O\u0000ce/g, 'Office'],
    [/o\u0000ce/g, 'office'],
    [/O\u0000er/g, 'Offer'],
    [/o\u0000er/g, 'offer'],
    [/o\u0000-/g, 'off-'],
    [/o\u0000\b/g, 'off'],
    [/Di\u0000er/g, 'Differ'],
    [/di\u0000er/g, 'differ'],
    [/di\u0000cult/g, 'difficult'],
    [/E\u0000cient/g, 'Efficient'],
    [/e\u0000cient/g, 'efficient'],
    [/E\u0000ciency/g, 'Efficiency'],
    [/e\u0000ciency/g, 'efficiency'],
    [/E\u0000ect/g, 'Effect'],
    [/e\u0000ect/g, 'effect'],
    [/E\u0000ort/g, 'Effort'],
    [/e\u0000ort/g, 'effort'],
    [/su\u0000cient/g, 'sufficient'],
    [/Bu\u0000er/g, 'Buffer'],
    [/bu\u0000er/g, 'buffer'],
    [/A\u0000ect/g, 'Affect'],
    [/a\u0000ect/g, 'affect'],
    [/a\u0000nity/g, 'affinity'],
    [/Work\u0000ow/g, 'Workflow'],
    [/work\u0000ow/g, 'workflow'],
    [/Data\u0000ow/g, 'Dataflow'],
    [/data\u0000ow/g, 'dataflow'],
    [/Flow|\u0000ow/g, (m) => (m === 'Flow' ? 'Flow' : 'flow')],
    [/\u0000eet/g, 'fleet'],
    [/\u0000exib/g, 'flexib'],
    [/\u0000ag/g, 'flag'],
    [/\u0000at/g, 'flat'],
    [/\u0000ood/g, 'flood'],
    [/\u0000ush/g, 'flush'],
    [/in\u0000ux/g, 'influx'],
    [/con\u0000ict/g, 'conflict'],
    [/re\u0000ect/g, 'reflect'],
    [/in\u0000uence/g, 'influence'],
    [/p\u0000atform/g, 'platform'],
    [/shu\u0000e/g, 'shuffle'],
    [/sta\u0000/g, 'staff'],
    [/sni\u0000/g, 'sniff'],
    [/cli\u0000/g, 'cliff'],
    [/Fi\u0000/g, 'Fi'],
  ] as unknown as Array<[RegExp, string]>;
  void exactPairs;

  for (const [re, rep] of replMap) {
    out = out.replace(re, rep as string);
  }
  out = out.replace(/\u0000/g, 'fi');
  return out;
}

/**
 * Fixes hyphenated words split across line wraps in PDF extractions (e.g. "Cross- Region" -> "Cross-Region")
 * while keeping suspended hyphens before "and" / "or" / "including" untouched.
 */
function fixPdfHyphenWraps(input: string): string {
  const suspendedNext = new Set(['and', 'or', 'to', 'for', 'with', 'including', 'based']);
  return input.replace(/([A-Za-z0-9]+)-\s+([A-Za-z0-9]+)/g, (full, left: string, right: string) => {
    const lLower = left.toLowerCase();
    const rLower = right.toLowerCase();
    if (lLower === 'ans' || suspendedNext.has(rLower)) {
      return full;
    }
    return `${left}-${right}`;
  });
}

/**
 * Repairs copy-pasted PDF space-ligatures inside AWS SAA-03 Solution.txt
 * (e.g. "con guration" -> "configuration", "speci c" -> "specific", "a nity" -> "affinity").
 */
function fixSolutionSpaceLigatures(input: string): string {
  const rules: Array<[RegExp, string]> = [
    [/\bCon\s+gurations?\b/g, (m) => (m.endsWith('s') ? 'Configurations' : 'Configuration') as string],
    [/\bcon\s+gurations?\b/g, (m) => (m.endsWith('s') ? 'configurations' : 'configuration') as string],
    [/\bCon\s+gur(e|ed|ing)\b/g, 'Configur$1'],
    [/\bcon\s+gur(e|ed|ing)\b/g, 'configur$1'],
    [/\bSpeci\s+(c|cally|ed|es|fying)\b/g, 'Specifi$1'],
    [/\bspeci\s+(c|cally|ed|es|fying)\b/g, 'specifi$1'],
    [/\bNoti\s+(cation|cations|ed|es|ying)\b/g, 'Notifi$1'],
    [/\bnoti\s+(cation|cations|ed|es|ying)\b/g, 'notifi$1'],
    [/\bCerti\s+(cate|cates|ed|cation)\b/g, 'Certifi$1'],
    [/\bcerti\s+(cate|cates|ed|cation)\b/g, 'certifi$1'],
    [/\bIdenti\s+(ed|es|fying|cation|able)\b/g, 'Identifi$1'],
    [/\bidenti\s+(ed|es|fying|cation|able)\b/g, 'identifi$1'],
    [/\bModi\s+(ed|es|fying|cation)\b/g, 'Modifi$1'],
    [/\bmodi\s+(ed|es|fying|cation)\b/g, 'modifi$1'],
    [/\bVeri\s+(ed|es|fying|cation)\b/g, 'Verifi$1'],
    [/\bveri\s+(ed|es|fying|cation)\b/g, 'verifi$1'],
    [/\bTra\s+c\b/g, 'Traffic'],
    [/\btra\s+c\b/g, 'traffic'],
    [/\bPro\s+(le|les)\b/g, 'Profi$1'],
    [/\bpro\s+(le|les)\b/g, 'profi$1'],
    [/\bA\s+(nity|liate|rm)\b/g, 'Affi$1'],
    [/\ba\s+(nity|liate|rm)\b/g, 'affi$1'],
    [/\bDi\s+(er|ers|erent|erence|erences|cult|culty)\b/g, 'Diff$1'],
    [/\bdi\s+(er|ers|erent|erence|erences|cult|culty)\b/g, 'diff$1'],
    [/\bE\s+(cient|ciently|ciency|ect|ects|ective|ectively|ort|orts)\b/g, 'Eff$1'],
    [/\be\s+(cient|ciently|ciency|ect|ects|ective|ectively|ort|orts)\b/g, 'eff$1'],
    [/\bSu\s+(cient|ciently)\b/g, 'Suffi$1'],
    [/\bsu\s+(cient|ciently)\b/g, 'suffi$1'],
    [/\bBu\s+(er|ers|ered|ering)\b/g, 'Buff$1'],
    [/\bbu\s+(er|ers|ered|ering)\b/g, 'buff$1'],
    [/\bO\s+(ce|ces|cer|cial|cially|er|ers|ered|ering|oad|oads|oading|ine)\b/g, 'Off$1'],
    [/\bo\s+(ce|ces|cer|cial|cially|er|ers|ered|ering|oad|oads|oading|ine)\b/g, 'off$1'],
    [/\bWork\s+ow(s)?\b/g, 'Workflow$1'],
    [/\bwork\s+ow(s)?\b/g, 'workflow$1'],
    [/\bData\s+ow(s)?\b/g, 'Dataflow$1'],
    [/\bdata\s+ow(s)?\b/g, 'dataflow$1'],
    [/\bFinanc(e|ial|ially)\b/g, 'Financ$1'],
    [/\bFi\s+(le|les|lter|lters|ltered|ltering|rst|nd|nds|nding|ndings|nancial|rewall|rewalls|eld|elds|ve|x|xes)\b/g, 'Fi$1'],
    [/\bfi\s+(le|les|lter|lters|ltered|ltering|rst|nd|nds|nding|ndings|nancial|rewall|rewalls|eld|elds|ve|x|xes)\b/g, 'fi$1'],
    [/\bDe\s+(ne|nes|ned|ning|nition)\b/g, 'Defi$1'],
    [/\bde\s+(ne|nes|ned|ning|nition)\b/g, 'defi$1'],
    [/\bPre\s+(x|xes)\b/g, 'Prefi$1'],
    [/\bpre\s+(x|xes)\b/g, 'prefi$1'],
    [/\bRe\s+(ect|ects|ecting|ection)\b/g, 'Refl$1'],
    [/\bre\s+(ect|ects|ecting|ection)\b/g, 'refl$1'],
    [/\bCon\s+(dential|dentiality|rm|rms|rmed)\b/g, 'Confi$1'],
    [/\bcon\s+(dential|dentiality|rm|rms|rmed)\b/g, 'confi$1'],
    [/\bCon\s+(ict|icts|icting)\b/g, 'Confl$1'],
    [/\bcon\s+(ict|icts|icting)\b/g, 'confl$1'],
    [/\b(\w+)\s+guration\b/gi, '$1figuration'],
    [/\b(\w+)\s+cation\b/gi, '$1fication'],
    [/\b(\w+)\s+nity\b/gi, '$1ffinity'],
  ] as unknown as Array<[RegExp, string]>;

  let out = input;
  for (const [re, rep] of rules) {
    if (typeof rep === 'function') {
      out = out.replace(re, rep as unknown as (substring: string) => string);
    } else {
      out = out.replace(re, rep);
    }
  }
  return fixPdfHyphenWraps(out);
}

function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'are', 'will',
  'must', 'can', 'has', 'have', 'been', 'being', 'which', 'what', 'how', 'when',
  'where', 'company', 'solution', 'solutions', 'architect', 'meet', 'meets',
  'requirements', 'use', 'using', 'used', 'should', 'would', 'needs', 'need',
  'want', 'wants', 'all', 'each', 'only', 'most', 'least', 'best', 'does',
]);

function wordContainment(needleText: string, haystackText: string): number {
  const aWords = normalizeWords(needleText).filter((w) => !STOP_WORDS.has(w));
  const bSet = new Set(normalizeWords(haystackText));
  if (aWords.length === 0) {
    const rawA = normalizeWords(needleText);
    if (rawA.length === 0) return 0;
    const hitRaw = rawA.filter((w) => bSet.has(w)).length;
    return hitRaw / rawA.length;
  }
  let hits = 0;
  for (const w of aWords) {
    if (bSet.has(w)) hits++;
  }
  return hits / aWords.length;
}

function optionSimilarity(answerLine: string, optText: string): number {
  const aNorm = normalizeWords(answerLine).filter((w) => !STOP_WORDS.has(w));
  const bNorm = normalizeWords(optText).filter((w) => !STOP_WORDS.has(w));
  if (aNorm.length === 0 || bNorm.length === 0) {
    const rawA = normalizeWords(answerLine).join(' ');
    const rawB = normalizeWords(optText).join(' ');
    return rawA && rawA === rawB ? 1 : 0;
  }
  const aSet = new Set(aNorm);
  const bSet = new Set(bNorm);
  let intersect = 0;
  for (const w of aSet) if (bSet.has(w)) intersect++;
  const containmentA = intersect / aSet.size;
  const containmentB = intersect / bSet.size;
  return (containmentA * 0.65) + (containmentB * 0.35);
}

function classifySaaDomain(prompt: string, explanation: string, optText: string): string {
  const hay = `${prompt} ${explanation} ${optText}`.toLowerCase();
  const scores: Record<string, number> = {
    D1: 0,
    D2: 0,
    D3: 0,
    D4: 0,
  };

  const d1Keys = [
    'iam', 'kms', 'encrypt', 'tls', 'ssl', 'acm', 'waf', 'shield', 'guardduty',
    'macie', 'inspector', 'cloudtrail', 'config', 'secrets manager', 'parameter store',
    'scp', 'organizations', 'principalorgid', 'bucket policy', 'security group',
    'nacl', 'network acl', 'compliance', 'gdpr', 'hipaa', 'pci', 'least privilege',
    'assume role', 'saml', 'cognito', 'federat', 'kms', 'sse-kms', 'sse-c', 'security',
  ];
  const d2Keys = [
    'high availability', 'highly available', 'multi-az', 'multi-region', 'failover',
    'disaster recovery', 'rto', 'rpo', 'backup', 'decoupl', 'sqs', 'sns', 'dlq',
    'dead-letter', 'fault-tolerant', 'fault tolerant', 'resilien', 'durability',
    'mfa delete', 'versioning', 'cross-region replication', 'route 53', 'auto scaling',
    'elasticity', 'pilot light', 'warm standby', 'global table',
  ];
  const d3Keys = [
    'performance', 'latency', 'low latency', 'millisecond', 'cache', 'caching',
    'cloudfront', 'elasticache', 'dax', 'global accelerator', 'transfer acceleration',
    'read replica', 'iops', 'throughput', 'provisioned iops', 'placement group',
    'cluster placement', 'ena', 'efa', 'fsx', 'athena', 'redshift', 'emr',
    'fastest', 'quickest', 'bandwidth',
  ];
  const d4Keys = [
    'cost-effective', 'most cost', 'least cost', 'cheapest', 'lowest cost',
    'minimize cost', 'reduce cost', 'save cost', 'spot instance', 'reserved instance',
    'savings plan', 'lifecycle', 'glacier', 'deep archive', 'intelligent-tiering',
    'standard-ia', 'one zone-ia', 'sc1', 'st1', 'gateway vpc endpoint', 'nat gateway cost',
    'aurora serverless', 'right-siz', 'budget', 'trusted advisor',
  ];

  for (const k of d1Keys) if (hay.includes(k)) scores.D1 += 1;
  for (const k of d2Keys) if (hay.includes(k)) scores.D2 += 1;
  for (const k of d3Keys) if (hay.includes(k)) scores.D3 += 1;
  for (const k of d4Keys) if (hay.includes(k)) scores.D4 += 1;

  // Give strong boost when question directly asks about cost or security
  if (/cost[- ]effective|lowest cost|minimize.*cost|least expensive/i.test(prompt)) {
    scores.D4 += 4;
  }
  if (/secure|encrypt|least privilege|protect.*data|unauthorized|compliance/i.test(prompt)) {
    scores.D1 += 2;
  }
  if (/high availability|fault[- ]tolerant|disaster recovery|rpo|rto|decoupl/i.test(prompt)) {
    scores.D2 += 2;
  }
  if (/latency|performance|throughput|cache|fastest/i.test(prompt)) {
    scores.D3 += 2;
  }

  let best: keyof typeof scores = 'D2';
  let maxScore = -1;
  for (const key of ['D1', 'D2', 'D3', 'D4'] as const) {
    if (scores[key] > maxScore) {
      maxScore = scores[key];
      best = key;
    }
  }

  return SAA_DOMAINS.find((d) => d.id === best)!.name;
}

function mapDomainLabel(rawTopic: string): string {
  const s = rawTopic.toLowerCase();
  if (s.includes('secure') || s.includes('domain 1')) return SAA_DOMAINS[0].name;
  if (s.includes('resilient') || s.includes('domain 2')) return SAA_DOMAINS[1].name;
  if (s.includes('high-performing') || s.includes('high-performance') || s.includes('domain 3')) {
    return SAA_DOMAINS[2].name;
  }
  if (s.includes('cost') || s.includes('domain 4')) return SAA_DOMAINS[3].name;
  return SAA_DOMAINS[1].name;
}

/**
 * ---------------------------------------------------------------------------
 * PART A: THEORY LESSONS BUILDER (LyThuyetAWSSAAC03.pdf + aws-saa-c03-main/)
 *   Uses font semantics (Bold/ExtraBold/Italic/Mono) & X/Y geometry to
 *   reconstruct real GFM Markdown tables, headings, nested bullets, and code.
 * ---------------------------------------------------------------------------
 */
function decodePdfPua(s: string): string {
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp >= 0xe071 && cp <= 0xe07a) {
      out += String(cp - 0xe071);
    } else if (cp === 0xe094) {
      out += '.';
    } else if (cp >= 0xe000 && cp <= 0xf8ff) {
      out += ' ';
    } else {
      out += ch;
    }
  }
  return out;
}

interface PdfStyledRun {
  x: number;
  endX: number;
  y: number;
  h: number;
  str: string;
  bold: boolean;
  extraBold: boolean;
  italic: boolean;
  mono: boolean;
}

interface PdfSegment {
  x: number;
  endX: number;
  runs: PdfStyledRun[];
  plain: string;
}

interface PdfVisualRow {
  y: number;
  minX: number;
  maxEndX: number;
  maxH: number;
  runs: PdfStyledRun[];
  segments: PdfSegment[];
  plain: string;
}

function formatRunsToMarkdown(runs: PdfStyledRun[]): string {
  if (runs.length === 0) return '';

  // Merge adjacent runs that have the same visual inline style
  interface StyledSpan {
    text: string;
    bold: boolean;
    italic: boolean;
    mono: boolean;
  }

  const spans: StyledSpan[] = [];
  for (let i = 0; i < runs.length; i++) {
    const r = runs[i];
    if (!r.str) continue;
    const prevRun = i > 0 ? runs[i - 1] : null;
    const gap = prevRun ? r.x - prevRun.endX : 0;
    const prevEndsOpening = prevRun ? /[(\[{“"']$/.test(prevRun.str.trimEnd()) : false;
    const currStartsClosing = /^[,.;:!?)\]}]/.test(r.str.trimStart());
    const needsSpace =
      prevRun &&
      gap > 2.2 &&
      !prevRun.str.endsWith(' ') &&
      !r.str.startsWith(' ') &&
      !prevEndsOpening &&
      !currStartsClosing;

    const text = (needsSpace ? ' ' : '') + r.str;
    const bold = r.bold && !r.mono;
    const italic = r.italic && !r.bold && !r.mono;
    const mono = r.mono;

    const last = spans[spans.length - 1];
    if (last && last.bold === bold && last.italic === italic && last.mono === mono) {
      last.text += text;
    } else if (
      last &&
      !text.trim()
    ) {
      // Attach pure whitespace to previous span or keep outside markers below
      last.text += text;
    } else {
      spans.push({ text, bold, italic, mono });
    }
  }

  let result = '';
  for (const sp of spans) {
    const leadMatch = /^(\s*)([\s\S]*?)(\s*)$/.exec(sp.text);
    if (!leadMatch) continue;
    const lead = leadMatch[1];
    const core = leadMatch[2];
    const trail = leadMatch[3];
    if (!core) {
      result += sp.text;
      continue;
    }
    if (sp.mono) {
      const cleanCode = core.replace(/`/g, "'");
      result += `${lead}\`${cleanCode}\`${trail}`;
    } else if (sp.bold) {
      result += `${lead}**${core}**${trail}`;
    } else if (sp.italic && core.length > 2) {
      result += `${lead}*${core}*${trail}`;
    } else {
      result += sp.text;
    }
  }

  // Merge accidental adjacent bold markers like "**foo** **bar**" when trivial or keep clean spacing
  return result
    .replace(/\*\*\s*\*\*/g, ' ')
    .replace(/`\s+`/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function splitRunsIntoSegments(runs: PdfStyledRun[], gapThreshold = 14): PdfSegment[] {
  if (runs.length === 0) return [];
  const segs: PdfSegment[] = [];
  let curRuns: PdfStyledRun[] = [runs[0]];

  for (let i = 1; i < runs.length; i++) {
    const prev = curRuns[curRuns.length - 1];
    const curr = runs[i];
    if (curr.x - prev.endX >= gapThreshold) {
      const plain = formatPlainRuns(curRuns);
      segs.push({
        x: curRuns[0].x,
        endX: prev.endX,
        runs: curRuns,
        plain,
      });
      curRuns = [curr];
    } else {
      curRuns.push(curr);
    }
  }

  const lastPrev = curRuns[curRuns.length - 1];
  segs.push({
    x: curRuns[0].x,
    endX: lastPrev.endX,
    runs: curRuns,
    plain: formatPlainRuns(curRuns),
  });
  return segs;
}

function formatPlainRuns(runs: PdfStyledRun[]): string {
  let out = '';
  for (let i = 0; i < runs.length; i++) {
    const r = runs[i];
    if (
      i > 0 &&
      r.x - runs[i - 1].endX > 2.2 &&
      !runs[i - 1].str.endsWith(' ') &&
      !r.str.startsWith(' ') &&
      !/^[,.;:!?)\]]/.test(r.str)
    ) {
      out += ' ';
    }
    out += r.str;
  }
  return out.replace(/\s+/g, ' ').trim();
}

function clusterColumnAnchors(multiColRows: PdfVisualRow[]): number[] {
  const xs: number[] = [];
  for (const row of multiColRows) {
    if (row.segments.length >= 2) {
      for (const s of row.segments) xs.push(s.x);
    }
  }
  xs.sort((a, b) => a - b);

  const clusters: number[][] = [];
  for (const x of xs) {
    const last = clusters[clusters.length - 1];
    if (!last || x - last[0] > 32) {
      clusters.push([x]);
    } else {
      last.push(x);
    }
  }

  // Filter out sparse spurious clusters (< 2 hits) unless there are only 2 clusters
  const anchors = clusters
    .filter((c) => c.length >= 2 || clusters.length <= 3)
    .map((c) => c.reduce((s, v) => s + v, 0) / c.length);

  return anchors;
}

function buildMarkdownTableFromBlock(blockRows: PdfVisualRow[]): string[] | null {
  const multiRows = blockRows.filter((r) => r.segments.length >= 2);
  if (multiRows.length < 2) return null;

  const colAnchors = clusterColumnAnchors(multiRows);
  if (colAnchors.length < 2 || colAnchors.length > 6) return null;

  // Map each row's segments into columns [0 .. K-1]
  const K = colAnchors.length;
  const assignCol = (x: number): number => {
    let bestCol = 0;
    for (let c = 1; c < K; c++) {
      // Segment belongs to column c if its start is close to colAnchors[c]
      const midpoint = (colAnchors[c - 1] + colAnchors[c]) / 2;
      if (x >= midpoint - 8 || Math.abs(x - colAnchors[c]) < 18) {
        bestCol = c;
      }
    }
    return bestCol;
  };

  interface RawTableLine {
    y: number;
    cells: string[];
  }

  const lineEntries: RawTableLine[] = blockRows.map((row) => {
    const cellRuns: PdfStyledRun[][] = Array.from({ length: K }, () => []);
    for (const seg of row.segments) {
      const col = assignCol(seg.x);
      cellRuns[col].push(...seg.runs);
    }
    return {
      y: row.y,
      cells: cellRuns.map((cr) => formatRunsToMarkdown(cr).replace(/\|/g, '\\|')),
    };
  });

  if (lineEntries.length < 2) return null;

  // Logical row merging:
  // Row 0 is the table header; if line 1 wraps part of the header (empty col 0 and Δy <= 17), merge into header.
  const logicalRows: string[][] = [lineEntries[0].cells.slice()];
  let startBodyIdx = 1;
  if (
    lineEntries.length > 1 &&
    !lineEntries[1].cells[0] &&
    lineEntries[0].y - lineEntries[1].y <= 17.5
  ) {
    for (let c = 0; c < K; c++) {
      if (lineEntries[1].cells[c]) {
        logicalRows[0][c] = logicalRows[0][c]
          ? `${logicalRows[0][c]} ${lineEntries[1].cells[c]}`
          : lineEntries[1].cells[c];
      }
    }
    startBodyIdx = 2;
  }

  // Merge body lines that wrap inside the same cell (dy <= 17.5px) vs start a new logical row (dy >= 18px)
  for (let i = startBodyIdx; i < lineEntries.length; i++) {
    const prevLine = lineEntries[i - 1];
    const currLine = lineEntries[i];
    const dy = prevLine.y - currLine.y;

    const currentLogical = logicalRows[logicalRows.length - 1];
    const isContinuation = logicalRows.length > 1 && dy <= 17.5;

    if (isContinuation) {
      for (let c = 0; c < K; c++) {
        if (currLine.cells[c]) {
          currentLogical[c] = currentLogical[c]
            ? `${currentLogical[c]} ${currLine.cells[c]}`
            : currLine.cells[c];
        }
      }
    } else {
      logicalRows.push(currLine.cells.slice());
    }
  }

  if (logicalRows.length < 2) return null;

  // Strip completely empty columns if any
  const nonEmptyCols = Array.from({ length: K }, (_, c) => c).filter((c) =>
    logicalRows.some((r) => Boolean(r[c])),
  );
  if (nonEmptyCols.length < 2) return null;

  const cleanCell = (s: string) =>
    s
      .replace(/\*\*\s*\*\*/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || '—';

  const headerRow = `| ${nonEmptyCols.map((c) => cleanCell(logicalRows[0][c])).join(' | ')} |`;
  const sepRow = `| ${nonEmptyCols.map(() => '---').join(' | ')} |`;
  const bodyRows = logicalRows
    .slice(1)
    .map((r) => `| ${nonEmptyCols.map((c) => cleanCell(r[c])).join(' | ')} |`);

  return ['', headerRow, sepRow, ...bodyRows, ''];
}

interface PdfStreamState {
  lastBlockKind:
    | 'h1'
    | 'h2'
    | 'bullet'
    | 'subbullet'
    | 'ordered'
    | 'subordered'
    | 'para'
    | 'callout'
    | 'calloutBox'
    | 'table'
    | null;
  lastPlain: string;
}

function isSentenceEnding(text: string): boolean {
  const t = text.replace(/[*_`]/g, '').trim();
  return /[.!?]["'”)]*$/.test(t);
}

function isContinuationCandidate(prevPlain: string, nextPlain: string, nextMd: string): boolean {
  const nextTrim = nextPlain.trim();
  if (!nextTrim) return false;
  if (/^(?:\d+\.\s+|[•▪●]\s+)/.test(nextTrim)) return false;
  if (/^\*\*[^*\n]{2,70}:\*\*/.test(nextMd.trim())) return false;
  if (/^[^\n:]{2,45}:\s+/.test(nextTrim) && isSentenceEnding(prevPlain)) return false;
  return !isSentenceEnding(prevPlain);
}

function pageRowsToMarkdownLines(
  rows: PdfVisualRow[],
  out: string[],
  state: PdfStreamState,
): void {
  const isH1Row = (r: PdfVisualRow): boolean =>
    (r.maxH >= 14.0 && r.minX <= 58) ||
    /^Section\s+\d+(?:[\s,&–-]+\d+)*\s*:/i.test(r.plain);

  const isH2Row = (r: PdfVisualRow): boolean =>
    r.maxH >= 11.5 && r.maxH < 14.0 && r.minX <= 58;

  const isCalloutBoxHeaderRow = (r: PdfVisualRow): boolean =>
    r.maxH >= 10.4 && r.maxH <= 10.65 && r.minX >= 58;

  const isTableRow = (r: PdfVisualRow): boolean =>
    r.maxH >= 9.6 && r.maxH <= 10.15 && state.lastBlockKind !== 'calloutBox';

  let i = 0;
  let lastY: number | null = null;
  let isFirstRowOfPage = true;

  while (i < rows.length) {
    const r = rows[i];
    const samePage = !isFirstRowOfPage && lastY !== null;
    const dy = samePage ? lastY! - r.y : 999;

    // 1. Section H1 Heading (h = 15.5) — handles 2-line wrapped section titles seamlessly
    if (isH1Row(r)) {
      if (samePage && state.lastBlockKind === 'h1' && dy <= 24 && out.length >= 2 && out[out.length - 2].startsWith('# ')) {
        out[out.length - 2] = `${out[out.length - 2]} ${r.plain}`;
      } else {
        if (out.length > 0 && out[out.length - 1] !== '') out.push('');
        out.push(`# ${r.plain}`);
        out.push('');
      }
      lastY = r.y;
      isFirstRowOfPage = false;
      state.lastBlockKind = 'h1';
      state.lastPlain = r.plain;
      i++;
      continue;
    }

    // 2. Subsection H2 Heading (ONLY h = 12.2, never h = 10.3 numbered lists)
    if (isH2Row(r)) {
      if (samePage && state.lastBlockKind === 'h2' && dy <= 19 && out.length >= 2 && out[out.length - 2].startsWith('## ')) {
        out[out.length - 2] = `${out[out.length - 2]} ${r.plain}`;
      } else {
        if (out.length > 0 && out[out.length - 1] !== '') out.push('');
        out.push(`## ${r.plain}`);
        out.push('');
      }
      lastY = r.y;
      isFirstRowOfPage = false;
      state.lastBlockKind = 'h2';
      state.lastPlain = r.plain;
      i++;
      continue;
    }

    // 3. Special Shaded Callout Box Header (e.g., Page 23 SNS + SQS Fan-Out box)
    if (isCalloutBoxHeaderRow(r)) {
      if (out.length > 0 && out[out.length - 1] !== '') out.push('');
      out.push(`> **${r.plain.replace(/^\*\*|\*\*$/g, '')}**`);
      lastY = r.y;
      isFirstRowOfPage = false;
      state.lastBlockKind = 'calloutBox';
      state.lastPlain = r.plain;
      i++;
      continue;
    }

    // Check if inside an active shaded callout box (indented x >= 60, continuing lines dy <= 25)
    if (state.lastBlockKind === 'calloutBox' && samePage && r.minX >= 58 && dy <= 26) {
      const boxMd = formatRunsToMarkdown(r.runs).trim();
      if (boxMd) {
        const prevLine = out[out.length - 1] ?? '';
        if (prevLine.startsWith('> **') && prevLine.endsWith('**') && dy >= 17) {
          out.push(`> ${boxMd}`);
        } else if (dy <= 18.5 || isContinuationCandidate(state.lastPlain, r.plain, boxMd)) {
          out[out.length - 1] = `${prevLine} ${boxMd}`;
        } else {
          out.push(`> ${boxMd}`);
        }
        state.lastPlain = r.plain;
      }
      lastY = r.y;
      isFirstRowOfPage = false;
      i++;
      continue;
    }

    // 4. Table Block Detection (h ≈ 10.0, multi-column anchor alignment)
    if (r.segments.length >= 2 && r.minX <= 120 && isTableRow(r)) {
      let endIdx = i;
      let multiCount = 1;

      for (let j = i + 1; j < rows.length; j++) {
        const nextRow = rows[j];
        const rowDy = rows[j - 1].y - nextRow.y;
        if (rowDy > 38) break;
        if (isH1Row(nextRow) || isH2Row(nextRow) || nextRow.maxH >= 10.2) break;
        if (
          nextRow.segments.length === 1 &&
          nextRow.minX <= 54 &&
          nextRow.maxEndX > 460 &&
          rowDy >= 17
        ) {
          break;
        }
        if (nextRow.segments.length >= 2) {
          multiCount++;
          endIdx = j;
        } else if (nextRow.minX >= 100 || (rowDy <= 16.5 && nextRow.segments[0].endX <= 490)) {
          endIdx = j;
        } else {
          break;
        }
      }

      if (multiCount >= 2 && endIdx - i >= 1) {
        const tableLines = buildMarkdownTableFromBlock(rows.slice(i, endIdx + 1));
        if (tableLines) {
          out.push(...tableLines);
          lastY = rows[endIdx].y;
          isFirstRowOfPage = false;
          state.lastBlockKind = 'table';
          state.lastPlain = rows[endIdx].plain;
          i = endIdx + 1;
          continue;
        }
      }
    }

    // Format inline runs (Bold / Italic / Mono)
    const mdText = formatRunsToMarkdown(r.runs)
      .replace(/^[•▪●]\s*/, '')
      .replace(/^\*\*(\d+\.)\*\*\s*/, '$1 ')
      .trim();

    if (!mdText) {
      lastY = r.y;
      isFirstRowOfPage = false;
      i++;
      continue;
    }

    const ordMatch = /^(\d+)\.\s+([\s\S]+)$/.exec(mdText);

    // 5. Ordered list items at top bullet margin (x ≈ 50.6, h ≈ 10.3, e.g., Page 4 "1. Tuân thủ pháp lý...")
    if (r.maxH >= 10.15 && r.maxH <= 10.5 && r.minX <= 56 && ordMatch) {
      if (state.lastBlockKind !== 'ordered' && out.length > 0 && out[out.length - 1] !== '') {
        out.push('');
      }
      out.push(`${ordMatch[1]}. ${ordMatch[2]}`);
      lastY = r.y;
      isFirstRowOfPage = false;
      state.lastBlockKind = 'ordered';
      state.lastPlain = r.plain;
      i++;
      continue;
    }

    // 6. Nested Ordered list items under bullets (x ≈ 65.6, h ≈ 10.3, e.g., Page 6 "1. AWS Management Console...")
    if (r.maxH >= 10.15 && r.maxH <= 10.5 && r.minX > 56 && r.minX < 74 && ordMatch) {
      out.push(`  ${ordMatch[1]}. ${ordMatch[2]}`);
      lastY = r.y;
      isFirstRowOfPage = false;
      state.lastBlockKind = 'subordered';
      state.lastPlain = r.plain;
      i++;
      continue;
    }

    // 7. Nested Sub-bullet or wrapped line of subordered/subbullet (x >= 74)
    if (r.minX >= 74) {
      const canJoinSub =
        (samePage &&
          (state.lastBlockKind === 'subbullet' || state.lastBlockKind === 'subordered') &&
          (dy <= 17.5 || (dy <= 19.5 && isContinuationCandidate(state.lastPlain, r.plain, mdText))) &&
          !/^[•▪●]/.test(r.plain)) ||
        (!samePage &&
          (state.lastBlockKind === 'subbullet' || state.lastBlockKind === 'subordered') &&
          isContinuationCandidate(state.lastPlain, r.plain, mdText));

      if (canJoinSub && out.length > 0) {
        out[out.length - 1] = `${out[out.length - 1]} ${mdText}`;
      } else {
        out.push(`  - ${mdText}`);
        state.lastBlockKind = 'subbullet';
      }
      lastY = r.y;
      isFirstRowOfPage = false;
      state.lastPlain = r.plain;
      i++;
      continue;
    }

    // 8. Primary Bullet or wrapped line of Page-4 Ordered Item (x in 56..73.9)
    if (r.minX >= 56 || /^[•▪●]\s*/.test(r.plain)) {
      const canJoinSamePage =
        samePage &&
        (state.lastBlockKind === 'bullet' || state.lastBlockKind === 'ordered') &&
        (dy <= 17.5 || (dy <= 19.5 && isContinuationCandidate(state.lastPlain, r.plain, mdText))) &&
        !/^[•▪●]/.test(r.plain);

      const canJoinCrossPage =
        !samePage &&
        (state.lastBlockKind === 'bullet' || state.lastBlockKind === 'ordered') &&
        isContinuationCandidate(state.lastPlain, r.plain, mdText);

      if ((canJoinSamePage || canJoinCrossPage) && out.length > 0) {
        out[out.length - 1] = `${out[out.length - 1]} ${mdText}`;
      } else {
        out.push(`- ${mdText}`);
        state.lastBlockKind = 'bullet';
      }
      lastY = r.y;
      isFirstRowOfPage = false;
      state.lastPlain = r.plain;
      i++;
      continue;
    }

    // 9. Regular Body Paragraph / Callout Line (x < 56, h ≈ 10.8)
    const isCalloutLead =
      /^\*\*(?:Lưu ý|Nguyên tắc vàng|Mẹo thi|Mẹo thao tác|Trọng tâm|Cảnh báo|Quy tắc vàng|Tóm tắt nhanh|Kiến trúc chống DDoS chuẩn)[^*]*:\*\*/i.test(
        mdText,
      );

    const canJoinPara =
      ((samePage && dy <= 18.8 && !isCalloutLead) ||
        (!samePage &&
          (state.lastBlockKind === 'para' || state.lastBlockKind === 'callout') &&
          isContinuationCandidate(state.lastPlain, r.plain, mdText)));

    if (canJoinPara && out.length > 0 && out[out.length - 1] !== '') {
      out[out.length - 1] = `${out[out.length - 1]} ${mdText}`;
    } else {
      if (out.length > 0 && out[out.length - 1] !== '') out.push('');
      out.push(isCalloutLead ? `> ${mdText}` : mdText);
      state.lastBlockKind = isCalloutLead ? 'callout' : 'para';
    }
    lastY = r.y;
    isFirstRowOfPage = false;
    state.lastPlain = r.plain;
    i++;
  }
}

function mergeSplitTablesInMarkdown(md: string): string {
  const lines = md.split('\n');
  const merged: string[] = [];
  let i = 0;

  while (i < lines.length) {
    merged.push(lines[i]);
    // Detect end of a table row, followed by blank line(s), followed by the exact same table header + separator
    if (lines[i].startsWith('|') && lines[i].endsWith('|')) {
      // Find the header of the current table by scanning backwards in `merged`
      let tblStart = merged.length - 1;
      while (tblStart > 0 && merged[tblStart - 1].startsWith('|')) {
        tblStart--;
      }
      const curHeader = merged[tblStart];
      const curSep = merged[tblStart + 1];
      if (curHeader && curSep && /^\|(?:\s*---+\s*\|)+$/.test(curSep)) {
        let peek = i + 1;
        while (peek < lines.length && lines[peek].trim() === '') peek++;
        if (
          peek + 2 < lines.length &&
          lines[peek] === curHeader &&
          lines[peek + 1] === curSep
        ) {
          // Skip blank lines and duplicate header+separator; continue seamlessly!
          i = peek + 2;
          continue;
        }
      }
    }
    i++;
  }

  return merged.join('\n');
}

function finalizeSectionMarkdown(rawLines: string[]): string {
  let md = rawLines
    .join('\n')
    // Merge adjacent identical bold/code markers
    .replace(/\*\*\s*\*\*/g, ' ')
    .replace(/`\s+`/g, ' ')
    // Merge hyphenated split italics like "*cloud-* *agnostic*" -> "*cloud-agnostic*"
    .replace(/(?<!\*)\*([^*\n]+)-\*\s+\*([^*\n]+)(?<!\*)\*(?!\*)/g, '*$1-$2*')
    // Merge normal split italics across line wraps
    .replace(/(?<!\*)\*([^*\n]+)\*\s+\*([^*\n]+)(?<!\*)\*(?!\*)/g, '*$1 $2*')
    // Clean artificial pill padding around inline code punctuation
    .replace(/`\s+([,.;:!?)\]])/g, '`$1')
    .replace(/([(\[])\s+`/g, '$1`')
    // Cleanly trim inner backtick padding and restore missing space before opening backtick (without crossing span boundaries)
    .replace(/([\p{L}\p{N}])?(`[^`\n]+`)/gu, (_m, prevChar, codeSpan) => {
      const inner = codeSpan.slice(1, -1).trim();
      if (!inner) return prevChar ?? '';
      return prevChar ? `${prevChar} \`${inner}\`` : `\`${inner}\``;
    })
    // Re-run punctuation cleanup in case trimmed span sits before punctuation
    .replace(/`\s+([,.;:!?)\]])/g, '`$1')
    // Clean superscript VPC IP formula cleanly into readable math/code expression
    .replace(/`Usable IPs = 2\s*\(\s*32\s*[−-]\s*prefix\s*\)\s*[−-]\s*5`/g, '`Usable IPs = 2^(32 - prefix) - 5`')
    // Fix en-dash/hyphen wrap spaces left by tight PDF wraps
    .replace(/(\d)–\s+(\d)/g, '$1–$2')
    .replace(/\bSite-\s+to-Site\b/g, 'Site-to-Site')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  md = fixPdfHyphenWraps(md);
  md = mergeSplitTablesInMarkdown(md);
  return md.replace(/\n{3,}/g, '\n\n').trim();
}

function inferDomainTag(text: string): string | undefined {
  const t = text.toLowerCase();
  if (t.includes('iam') || t.includes('bao mat') || t.includes('security') || t.includes('kms')) {
    return 'D1: Security (30%)';
  }
  if (
    t.includes('ha ') ||
    t.includes('resilient') ||
    t.includes('disaster') ||
    t.includes('elb') ||
    t.includes('route 53') ||
    t.includes('decoupl') ||
    t.includes('vpc') ||
    t.includes('network')
  ) {
    return 'D2: Resilient (26%)';
  }
  if (
    t.includes('performance') ||
    t.includes('cache') ||
    t.includes('cloudfront') ||
    t.includes('analytics') ||
    t.includes('benchmark')
  ) {
    return 'D3: Performance (24%)';
  }
  if (t.includes('cost') || t.includes('chi phi') || t.includes('storage')) {
    return 'D4: Cost & Core';
  }
  return undefined;
}

async function buildTheoryLessons(): Promise<LearnLesson[]> {
  const lessons: LearnLesson[] = [];

  // 1. Parse learn/LyThuyetAWSSAAC03.pdf with geometry & font styles
  const theoryPdfPath = path.join(ROOT, 'learn', 'LyThuyetAWSSAAC03.pdf');
  const pdfBytes = new Uint8Array(fs.readFileSync(theoryPdfPath));
  const pdfDoc = await pdfjsLib.getDocument({
    data: pdfBytes,
    useWorkerFetch: false,
    isEvalSupported: false,
  }).promise;

  const fontMetaCache = new Map<
    string,
    { bold: boolean; extraBold: boolean; italic: boolean; mono: boolean }
  >();

  const allMdLines: string[] = [];
  const streamState: PdfStreamState = { lastBlockKind: null, lastPlain: '' };

  // Pages 2..numPages contain Bảng Kiểm định & Sections 1..28 (Page 1 is cover + TOC)
  for (let p = 2; p <= pdfDoc.numPages; p++) {
    const page = await pdfDoc.getPage(p);
    await page.getOperatorList();
    const tc = await page.getTextContent();

    for (const fn of Object.keys(tc.styles)) {
      if (!fontMetaCache.has(fn)) {
        let fontRealName = '';
        try {
          const obj = page.commonObjs.get(fn) as { name?: string } | undefined;
          fontRealName = obj?.name ?? '';
        } catch {
          fontRealName = '';
        }
        const fam = tc.styles[fn]?.fontFamily ?? '';
        fontMetaCache.set(fn, {
          extraBold: /ExtraBold|Black/i.test(fontRealName),
          bold: /Bold|ExtraBold|SemiBold|Black/i.test(fontRealName),
          italic: /Italic|Oblique/i.test(fontRealName),
          mono: /Mono|Courier|Code/i.test(fontRealName) || fam === 'monospace',
        });
      }
    }

    const runs: PdfStyledRun[] = [];
    for (const item of tc.items) {
      if (!('str' in item)) continue;
      const decoded = decodePdfPua(item.str);
      // Skip empty or whitespace-only PDF spacer runs (which carry large widths bridging table columns)
      if (!decoded.trim()) continue;
      const x = item.transform[4];
      const y = item.transform[5];
      // Skip running footer/header ("Trang X / 37", "Sổ tay Lý thuyết...")
      if (y <= 38) continue;

      const meta = fontMetaCache.get(item.fontName) ?? {
        bold: false,
        extraBold: false,
        italic: false,
        mono: false,
      };
      runs.push({
        x,
        endX: x + (item.width ?? 0),
        y,
        h: item.height ?? 10,
        str: decoded,
        bold: meta.bold,
        extraBold: meta.extraBold,
        italic: meta.italic,
        mono: meta.mono,
      });
    }

    // Group normal runs (h > 8.8) into visual rows top-to-bottom, then snap superscript runs (h <= 8.8) onto nearest row
    const normalRuns = runs.filter((r) => r.h > 8.8).sort((a, b) => b.y - a.y || a.x - b.x);
    const superRuns = runs.filter((r) => r.h <= 8.8);

    const visualRows: PdfVisualRow[] = [];
    for (const run of normalRuns) {
      if (!run.str.trim() && visualRows.length > 0) continue;
      const lastRow = visualRows[visualRows.length - 1];
      if (!lastRow || Math.abs(lastRow.y - run.y) > 3.5) {
        visualRows.push({
          y: run.y,
          minX: run.x,
          maxEndX: run.endX,
          maxH: run.h,
          runs: [run],
          segments: [],
          plain: '',
        });
      } else {
        lastRow.runs.push(run);
        lastRow.minX = Math.min(lastRow.minX, run.x);
        lastRow.maxEndX = Math.max(lastRow.maxEndX, run.endX);
        lastRow.maxH = Math.max(lastRow.maxH, run.h);
      }
    }

    for (const sr of superRuns) {
      let bestRow: PdfVisualRow | null = null;
      let bestDist = 6.0;
      for (const row of visualRows) {
        const d = Math.abs(row.y - sr.y);
        if (d < bestDist) {
          bestDist = d;
          bestRow = row;
        }
      }
      if (bestRow) {
        bestRow.runs.push(sr);
        bestRow.minX = Math.min(bestRow.minX, sr.x);
        bestRow.maxEndX = Math.max(bestRow.maxEndX, sr.endX);
      }
    }

    for (const row of visualRows) {
      row.runs.sort((a, b) => a.x - b.x);
      row.segments = splitRunsIntoSegments(row.runs, 10);
      row.plain = formatPlainRuns(row.runs);
    }

    pageRowsToMarkdownLines(visualRows, allMdLines, streamState);
  }

  // Split reconstructed Markdown lines into Bảng Kiểm định + Section 1..28
  const fullHandbookMd = finalizeSectionMarkdown(allMdLines);
  const secMatches = [
    ...fullHandbookMd.matchAll(/^#\s+(Section\s+(?:\d+(?:[\s,&–-]+\d+)*)\s*:[^\n]+)$/gm),
  ];

  if (secMatches.length > 0) {
    const preamble = fullHandbookMd
      .slice(0, secMatches[0].index)
      .replace(/^#+\s*Bảng Kiểm định & Đính chính Lý thuyết \(So với bản ghi gốc\)\s*/i, '')
      .trim();
    if (preamble.length > 100) {
      const content = `# Bảng Kiểm định & Đính chính Lý thuyết SAA-C03\n\n${preamble}`;
      lessons.push({
        id: 'saa-hb-00',
        trackId: 'saa-c03',
        group: 'Sổ tay Lý thuyết (Section 1 → 28)',
        sectionNumber: 'Kiểm định',
        title: 'Bảng Kiểm định & Đính chính Kiến thức Chuẩn AWS',
        summary:
          'Tổng hợp 13 nhóm lỗi kỹ thuật, phiên bản dịch vụ và thuật ngữ đã được chuẩn hóa theo tài liệu thi AWS SAA-C03 mới nhất.',
        importance: 'reference',
        estimatedMinutes: Math.max(3, Math.round(content.split(/\s+/).length / 180)),
        sourceFile: 'learn/LyThuyetAWSSAAC03.pdf',
        content,
      });
    }

    for (let i = 0; i < secMatches.length; i++) {
      const fullHeading = secMatches[i][1].trim();
      const startIdx = (secMatches[i].index ?? 0) + secMatches[i][0].length;
      const endIdx = i + 1 < secMatches.length ? secMatches[i + 1].index! : fullHandbookMd.length;
      const sectionBody = fullHandbookMd.slice(startIdx, endIdx).trim();
      if (!sectionBody) continue;

      const secNumMatch = fullHeading.match(/^(Section\s+\d+(?:[\s,&–-]+\d+)*)\s*:\s*(.+)$/);
      const sectionNumber = secNumMatch ? secNumMatch[1].replace(/\s+/g, ' ') : fullHeading;
      const cleanTitle = secNumMatch ? secNumMatch[2].trim() : fullHeading;
      const firstLine =
        sectionBody
          .split('\n')
          .find((l) => l.trim() && !l.startsWith('#') && !l.startsWith('|'))
          ?.replace(/[*_`>-]/g, '')
          .trim()
          .slice(0, 180) ?? cleanTitle;

      lessons.push({
        id: `saa-hb-${String(i + 1).padStart(2, '0')}`,
        trackId: 'saa-c03',
        group: 'Sổ tay Lý thuyết (Section 1 → 28)',
        sectionNumber,
        title: `${sectionNumber}: ${cleanTitle}`,
        summary: firstLine,
        domainTag: inferDomainTag(`${cleanTitle} ${firstLine}`),
        importance: 'core',
        estimatedMinutes: Math.max(3, Math.round(sectionBody.split(/\s+/).length / 180)),
        sourceFile: 'learn/LyThuyetAWSSAAC03.pdf',
        content: `# ${fullHeading}\n\n${sectionBody}`,
      });
    }
  }

  // 2. Parse Markdown guides in learn/aws-saa-c03-main/aws-saa-c03-main/
  const mdDir = path.join(ROOT, 'learn', 'aws-saa-c03-main', 'aws-saa-c03-main');
  const mdSpecs: Array<{
    file: string;
    group: string;
    sectionNumber: string;
    importance?: LessonImportance;
    domainTag?: string;
  }> = [
    // Lộ trình & Kiến trúc Tình huống (A-E)
    { file: 'README.md', group: 'Lộ trình & Kiến trúc Tình huống (A–E)', sectionNumber: 'Lộ trình', importance: 'core' },
    { file: 'SUMMARY.md', group: 'Lộ trình & Kiến trúc Tình huống (A–E)', sectionNumber: 'Tổng quan', importance: 'core' },
    { file: 'A-nen-tang-kien-truc.md', group: 'Lộ trình & Kiến trúc Tình huống (A–E)', sectionNumber: 'Phần A', importance: 'core' },
    { file: 'B-bao-mat-compliance.md', group: 'Lộ trình & Kiến trúc Tình huống (A–E)', sectionNumber: 'Phần B', importance: 'exam-must', domainTag: 'D1: Security (30%)' },
    { file: 'C-kien-truc-web-app.md', group: 'Lộ trình & Kiến trúc Tình huống (A–E)', sectionNumber: 'Phần C', importance: 'core', domainTag: 'D2: Resilient (26%)' },
    { file: 'D-kien-truc-luu-tru.md', group: 'Lộ trình & Kiến trúc Tình huống (A–E)', sectionNumber: 'Phần D', importance: 'core', domainTag: 'D4: Cost & Core' },
    { file: 'E-kien-truc-database.md', group: 'Lộ trình & Kiến trúc Tình huống (A–E)', sectionNumber: 'Phần E', importance: 'core', domainTag: 'D3: Performance (24%)' },

    // Chiến thuật & Mẹo Phòng thi (K-M)
    { file: 'K-kich-ban-thi.md', group: 'Chiến thuật & Mẹo Phòng thi (K–M)', sectionNumber: 'Phần K', importance: 'exam-must' },
    { file: 'L-quyet-dinh-nhanh.md', group: 'Chiến thuật & Mẹo Phòng thi (K–M)', sectionNumber: 'Phần L', importance: 'exam-must' },
    { file: 'M-keywords-mapping.md', group: 'Chiến thuật & Mẹo Phòng thi (K–M)', sectionNumber: 'Phần M', importance: 'exam-must' },

    // Dịch vụ AWS Chi tiết (00-14)
    { file: '00-tong-quan-overview.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 00', importance: 'core' },
    { file: '01-compute-services.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 01', domainTag: 'D3: Performance (24%)' },
    { file: '02-storage-services.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 02', domainTag: 'D4: Cost & Core' },
    { file: '03-database-services.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 03', domainTag: 'D3: Performance (24%)' },
    { file: '04-networking-services.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 04', domainTag: 'D2: Resilient (26%)' },
    { file: '05-security-services.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 05', importance: 'exam-must', domainTag: 'D1: Security (30%)' },
    { file: '06-management-governance.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 06', domainTag: 'D1: Security (30%)' },
    { file: '07-application-integration.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 07', domainTag: 'D2: Resilient (26%)' },
    { file: '08-developer-tools.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 08' },
    { file: '09-analytics-bigdata.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 09', domainTag: 'D3: Performance (24%)' },
    { file: '10-migration-transfer.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 10', domainTag: 'D2: Resilient (26%)' },
    { file: '11-api-integration.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 11', domainTag: 'D3: Performance (24%)' },
    { file: '12-ml-ai.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 12' },
    { file: '13-other-services.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 13' },
    { file: '14-so-sanh-services.md', group: 'Dịch vụ AWS Chi tiết (00–14)', sectionNumber: 'Bài 14', importance: 'exam-must' },

    // Sơ đồ, So sánh & Labs (P-T)
    { file: 'P-architecture-diagrams.md', group: 'Sơ đồ Kiến trúc, So sánh & Labs (P–T)', sectionNumber: 'Phần P', importance: 'exam-must' },
    { file: 'Q-service-comparisons.md', group: 'Sơ đồ Kiến trúc, So sánh & Labs (P–T)', sectionNumber: 'Phần Q', importance: 'exam-must' },
    { file: 'R-performance-benchmarks.md', group: 'Sơ đồ Kiến trúc, So sánh & Labs (P–T)', sectionNumber: 'Phần R', domainTag: 'D3: Performance (24%)' },
    { file: 'T-hands-on-labs.md', group: 'Sơ đồ Kiến trúc, So sánh & Labs (P–T)', sectionNumber: 'Phần T', importance: 'reference' },
  ];

  for (const spec of mdSpecs) {
    const filePath = path.join(mdDir, spec.file);
    if (!fs.existsSync(filePath)) continue;
    const rawMd = fs.readFileSync(filePath, 'utf8').trim();
    const h1Match = rawMd.match(/^#\s+(.+)$/m);
    const title = h1Match ? h1Match[1].trim() : spec.file.replace(/\.md$/i, '');
    const summaryLine =
      rawMd
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find(
          (l) =>
            l.length > 25 &&
            !l.startsWith('#') &&
            !l.startsWith('---') &&
            !l.startsWith('```') &&
            !l.startsWith('|'),
        )
        ?.replace(/[*_`>#]/g, '')
        .trim()
        .slice(0, 180) ?? title;

    lessons.push({
      id: `saa-md-${spec.file.replace(/\.md$/i, '').toLowerCase()}`,
      trackId: 'saa-c03',
      group: spec.group,
      sectionNumber: spec.sectionNumber,
      title,
      summary: summaryLine,
      domainTag: spec.domainTag ?? inferDomainTag(`${title} ${summaryLine}`),
      importance: spec.importance ?? 'core',
      estimatedMinutes: Math.max(3, Math.round(rawMd.split(/\s+/).length / 180)),
      sourceFile: `learn/aws-saa-c03-main/${spec.file}`,
      content: rawMd,
    });
  }

  return lessons;
}

/**
 * ---------------------------------------------------------------------------
 * PART B: EXAM PARSERS & STRICT ANSWER CROSS-VERIFICATION
 * ---------------------------------------------------------------------------
 */
function parseSPracticeExam(): Exam {
  const filePath = path.join(
    ROOT,
    'learn',
    'aws-saa-c03-main',
    'aws-saa-c03-main',
    'S-practice-exam.md',
  );
  const raw = fs.readFileSync(filePath, 'utf8');
  const ansSplit = raw.split(/\n---\s*\r?\n\s*##[^\n]*ĐÁP ÁN[^\n]*\r?\n/i);
  const questionsPart = ansSplit[0];
  const answersPart = ansSplit[1] ?? '';

  // Map question number -> domain by walking headings & questions
  const domainByQ = new Map<number, string>();
  let currentDomain = SAA_DOMAINS[0].name;
  for (const line of questionsPart.split(/\r?\n/)) {
    const domMatch = line.match(/^##\s+.*DOMAIN\s+(\d+)\s*:/i);
    if (domMatch) {
      const idx = Math.max(0, Math.min(3, Number(domMatch[1]) - 1));
      currentDomain = SAA_DOMAINS[idx].name;
    }
    const qMatch = line.match(/^###\s+Câu\s+(\d+)/i);
    if (qMatch) {
      domainByQ.set(Number(qMatch[1]), currentDomain);
    }
  }

  // Parse answer key blocks
  const ansMap = new Map<number, { letters: string[]; explanation: string }>();
  const ansBlocks = answersPart.split(/(?=^\*\*Câu\s+\d+\s*:)/gm);
  for (const blk of ansBlocks) {
    const hdr = blk.match(/^\*\*Câu\s+(\d+)\s*:\s*([A-F,\s]+)\*\*/i);
    if (!hdr) continue;
    const qNum = Number(hdr[1]);
    const letters = hdr[2]
      .split(/[,\s]+/)
      .map((s) => s.trim().toUpperCase())
      .filter((s) => /^[A-F]$/.test(s));
    const explanation = blk
      .slice(hdr[0].length)
      .trim()
      .split(/\r?\n/)
      .map((l) => l.replace(/^- \*\*(.+)\*\*$/, '$1').replace(/^- /, '').trim())
      .filter(Boolean)
      .join('\n');
    ansMap.set(qNum, { letters, explanation });
  }

  // Parse question bodies
  const qBlocks = questionsPart.split(/^###\s+Câu\s+(\d+)\r?\n/gm);
  const questions: ExamQuestion[] = [];

  for (let i = 1; i < qBlocks.length; i += 2) {
    const num = Number(qBlocks[i]);
    const body = qBlocks[i + 1].split(/\r?\n---\s*(?:\r?\n|$)/)[0].trim();
    const optMatches = [
      ...body.matchAll(/^\*\*([A-F])\.\*\*\s*([\s\S]*?)(?=^\*\*[A-F]\.\*\*|(?![\s\S]))/gm),
    ];
    if (optMatches.length < 4) {
      throw new Error(`S-practice-exam Câu ${num}: expected >=4 options, got ${optMatches.length}`);
    }
    const prompt = body.slice(0, optMatches[0].index).trim();
    const options: QuestionOption[] = optMatches.map((m) => ({
      id: m[1].toUpperCase(),
      text: m[2].replace(/\s+/g, ' ').trim(),
    }));
    const ans = ansMap.get(num);
    if (!ans || ans.letters.length === 0) {
      throw new Error(`S-practice-exam Câu ${num}: missing answer key`);
    }
    for (const l of ans.letters) {
      if (!options.some((o) => o.id === l)) {
        throw new Error(`S-practice-exam Câu ${num}: answer letter ${l} not in options`);
      }
    }

    questions.push({
      number: num,
      type: ans.letters.length > 1 ? 'multiple' : 'single',
      selectCount: ans.letters.length,
      prompt,
      options,
      correctAnswer: ans.letters,
      scored: true,
      domain: domainByQ.get(num) ?? SAA_DOMAINS[0].name,
      explanation: ans.explanation || `Đáp án đúng: ${ans.letters.join(', ')}.`,
    });
  }

  if (questions.length !== 65) {
    throw new Error(`S-practice-exam expected 65 questions, got ${questions.length}`);
  }

  return {
    id: 'saa-c03-baseline',
    code: 'SAA-C03',
    title: 'AWS Certified Solutions Architect – Associate (Đề Nền Tảng)',
    subtitle: 'Bộ đề chuẩn 65 câu có giải thích tiếng Việt từng phương án đúng/sai (S-practice-exam)',
    level: 'Associate',
    timeAllowedMinutes: 130,
    passingScore: 720,
    totalQuestions: 65,
    scoredQuestionsCount: 65,
    unscoredQuestionsCount: 0,
    domains: SAA_DOMAINS,
    instructions: SAA_INSTRUCTIONS,
    questions,
    source: 'builtin',
    createdAt: '2026-12-01T00:00:00Z',
    author: 'SAA-C03 Study Guide',
    tags: ['SAA-C03', 'Giải thích Tiếng Việt', 'Đề 65 câu'],
    difficulty: 'Intermediate',
  };
}

function makeDomainBlueprintFromQuestions(questions: ExamQuestion[]): ExamDomainBlueprint[] {
  const counts = new Map<string, number>();
  for (const d of SAA_DOMAINS) counts.set(d.name, 0);
  for (const q of questions) counts.set(q.domain, (counts.get(q.domain) ?? 0) + 1);
  return SAA_DOMAINS.map((d) => ({
    ...d,
    scoredCount: counts.get(d.name) ?? 0,
  }));
}

function formatQuizMdPrompt(rawSection: string): string {
  const lines = rawSection.split(/\r?\n/);
  const parts: string[] = [];
  let proseBuf: string[] = [];
  let codeBuf: string[] = [];

  const flushProse = () => {
    if (proseBuf.length > 0) {
      parts.push(proseBuf.join(' ').replace(/\s+/g, ' ').trim());
      proseBuf = [];
    }
  };

  const flushCode = () => {
    if (codeBuf.length > 0) {
      const joined = codeBuf.join('\n').trim();
      let formatted = joined;
      const wrapped = joined.startsWith('{') ? joined : `{\n${joined}\n}`;
      try {
        formatted = JSON.stringify(JSON.parse(wrapped), null, 2);
      } catch {
        // keep original indented lines
      }
      parts.push(`\`\`\`json\n${formatted}\n\`\`\``);
      codeBuf = [];
    }
  };

  for (const line of lines) {
    const t = line.trim();
    if (!t) {
      flushCode();
      flushProse();
      continue;
    }
    const isIndentedCode = /^(?:\s{4,}|\t)/.test(line) || /^[\{\}\[\],"]/.test(t);
    if (isIndentedCode && (codeBuf.length > 0 || /(?:"Version"|"Statement"|"Action"|"Effect"|"Resource"|\{|\[)/.test(t))) {
      flushProse();
      codeBuf.push(t);
    } else {
      flushCode();
      proseBuf.push(t);
    }
  }
  flushCode();
  flushProse();

  return decodeHtmlEntities(parts.filter(Boolean).join('\n\n'));
}

function formatQuizMdOption(rawOpt: string): string {
  const cleaned = decodeHtmlEntities(rawOpt.replace(/<[^>]+>/g, '').trim());
  if (cleaned.includes('{') && /"(?:Action|Effect|Resource|Statement|Version)"/.test(cleaned)) {
    try {
      const pretty = JSON.stringify(JSON.parse(cleaned), null, 2);
      return `\`\`\`json\n${pretty}\n\`\`\``;
    } catch {
      const lines = cleaned.split(/\r?\n/).map((l) => l.trimEnd());
      return `\`\`\`json\n${lines.join('\n')}\n\`\`\``;
    }
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

function parseQuizMdExams(): { exams: Exam[]; verifiedCount: number } {
  const filePath = path.join(ROOT, 'exam', '2026-AWS-SAA-03-quiz.md');
  const raw = fs.readFileSync(filePath, 'utf8');
  const blocks = raw.split(/^## Câu (\d+)\r?\n/gm);
  const allQuestions: ExamQuestion[] = [];

  for (let i = 1; i < blocks.length; i += 2) {
    const origNum = Number(blocks[i]);
    const body = blocks[i + 1];
    const topicMatch = body.match(/\*\*Chủ đề:\*\*\s*([^\r\n]+)/);
    const domain = mapDomainLabel(topicMatch?.[1] ?? '');

    const choiceIdx = body.indexOf('**Lựa chọn:**');
    if (choiceIdx === -1) {
      throw new Error(`quiz.md Câu ${origNum}: missing **Lựa chọn:**`);
    }
    const headerEnd = topicMatch ? (topicMatch.index ?? 0) + topicMatch[0].length : 0;
    const prompt = formatQuizMdPrompt(body.slice(headerEnd, choiceIdx));

    const optMatches = [
      ...body.matchAll(
        /<input[^>]+type="(radio|checkbox)"[^>]+value="([A-F])"[^>]*>\s*<strong>[A-F]\.<\/strong>\s*([\s\S]*?)<\/label>/g,
      ),
    ];
    if (optMatches.length < 4) {
      throw new Error(`quiz.md Câu ${origNum}: expected >=4 options, got ${optMatches.length}`);
    }

    const inputType = optMatches[0][1];
    const options: QuestionOption[] = optMatches.map((m) => ({
      id: m[2].toUpperCase(),
      text: formatQuizMdOption(m[3]),
    }));

    const detMatch = body.match(/\*\*Đáp án đúng:\*\*\s*([\s\S]*?)<\/details>/);
    if (!detMatch) {
      throw new Error(`quiz.md Câu ${origNum}: missing <details> answer block`);
    }
    const ansLines = [
      ...detMatch[1].matchAll(/^\s*([A-F])\.\s+([\s\S]*?)(?=^\s*[A-F]\.\s+|(?![\s\S]))/gm),
    ];
    if (ansLines.length === 0) {
      throw new Error(`quiz.md Câu ${origNum}: empty answer lines in <details>`);
    }

    const correctLetters: string[] = [];
    const verifiedAnsTexts: string[] = [];
    for (const am of ansLines) {
      const letter = am[1].toUpperCase();
      const expectedText = decodeHtmlEntities(am[2].replace(/\s+/g, ' ').trim());
      const matchedOpt = options.find((o) => o.id === letter);
      if (!matchedOpt) {
        throw new Error(`quiz.md Câu ${origNum}: answer letter ${letter} not found in options`);
      }
      const sim = optionSimilarity(expectedText, matchedOpt.text);
      if (sim < 0.75) {
        throw new Error(
          `quiz.md Câu ${origNum}: text mismatch on ${letter} (sim=${sim.toFixed(2)})`,
        );
      }
      if (!correctLetters.includes(letter)) {
        correctLetters.push(letter);
        verifiedAnsTexts.push(`${letter}. ${matchedOpt.text}`);
      }
    }

    if (inputType === 'checkbox' && correctLetters.length < 2) {
      throw new Error(`quiz.md Câu ${origNum}: checkbox requires >=2 answers`);
    }

    allQuestions.push({
      number: origNum,
      type: correctLetters.length > 1 || inputType === 'checkbox' ? 'multiple' : 'single',
      selectCount: correctLetters.length,
      prompt,
      options,
      correctAnswer: correctLetters,
      scored: true,
      domain,
      explanation: `Đáp án chuẩn xác thực (Quiz #${origNum} — ${domain}):\n${verifiedAnsTexts.join(
        '\n',
      )}\n\n(Mẹo: dùng nút "Phân tích loại trừ (Gemini)" ở khung bên phải nếu muốn AI giải thích chi tiết tại sao loại các lựa chọn còn lại.)`,
    });
  }

  // Split 390 questions cleanly into 6 exams x 65 questions
  const exams: Exam[] = [];
  const SET_SIZE = 65;
  for (let s = 0; s * SET_SIZE < allQuestions.length; s++) {
    const startIdx = s * SET_SIZE;
    const slice = allQuestions.slice(startIdx, startIdx + SET_SIZE).map((q, idx) => ({
      ...q,
      number: idx + 1,
    }));
    const setNum = String(s + 1).padStart(2, '0');
    exams.push({
      id: `saa-c03-quiz-${setNum}`,
      code: 'SAA-C03',
      title: `AWS SAA-C03 — Đề Luyện Tập 2026 #${setNum} (Câu ${startIdx + 1}–${
        startIdx + slice.length
      })`,
      subtitle: `Trích từ bộ 390 câu 2026-AWS-SAA-03-quiz.md đã đối chiếu 100% đáp án A–F theo từng chủ đề`,
      level: 'Associate',
      timeAllowedMinutes: 130,
      passingScore: 720,
      totalQuestions: slice.length,
      scoredQuestionsCount: slice.length,
      unscoredQuestionsCount: 0,
      domains: makeDomainBlueprintFromQuestions(slice),
      instructions: SAA_INSTRUCTIONS,
      questions: slice,
      source: 'builtin',
      createdAt: '2026-12-01T00:00:00Z',
      author: '2026 SAA Quiz Bank',
      tags: ['SAA-C03', '2026 Quiz', `Bộ #${setNum}`],
      difficulty: 'Intermediate',
    });
  }

  return { exams, verifiedCount: allQuestions.length };
}

interface ParsedPdfBankQuestion {
  origNum: number;
  prompt: string;
  options: QuestionOption[];
  selectCount: number;
}

function detectSelectCount(text: string): number {
  if (/\((?:Choose|Select)\s+(?:two|2)\.?\)|\bSelect\s+TWO\b/i.test(text)) return 2;
  if (/\((?:Choose|Select)\s+(?:three|3)\.?\)|\bSelect\s+THREE\b/i.test(text)) return 3;
  return 1;
}

async function parseSaaPdfBank(): Promise<Map<number, ParsedPdfBankQuestion>> {
  const pdfPath = path.join(
    ROOT,
    'exam',
    'AWS Certified Solutions Architect Associate SAA-C03.pdf',
  );
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await pdfjsLib.getDocument({
    data,
    useWorkerFetch: false,
    isEvalSupported: false,
  }).promise;

  let fullText = '';
  for (let p = 1; p <= doc.numPages; p++) {
    const pg = await doc.getPage(p);
    const tc = await pg.getTextContent();
    let pageOut = '';
    for (const it of tc.items) {
      if (!('str' in it)) continue;
      pageOut += it.str;
      if (it.hasEOL) pageOut += '\n';
    }
    fullText += '\n' + pageOut;
  }

  // Repair \u0000 ligatures cleanly & normalize whitespace
  const repaired = fixPdfNullLigatures(fullText)
    .replace(/(Topic\s+\d+)\s*(Question\s+#\d+)\s*/g, '\n$1 $2 ')
    .replace(/\s+/g, ' ')
    .trim();

  if (repaired.includes('\u0000')) {
    throw new Error('Remaining NUL character found after fixPdfNullLigatures');
  }

  const parts = repaired.split(/(?=Topic\s+\d+\s+Question\s+#\d+\b)/g);
  const map = new Map<number, ParsedPdfBankQuestion>();

  for (const part of parts) {
    const hdr = part.match(/^Topic\s+\d+\s+Question\s+#(\d+)\s+/);
    if (!hdr) continue;
    const origNum = Number(hdr[1]);
    const body = part.slice(hdr[0].length).trim();

    // Locate sequential A. B. C. D. (optional E. F.) markers inside body.
    // To avoid accidental "U.S. A." etc., find A. followed downstream by B., C., D.
    const aPositions = [...body.matchAll(/(?:^|\s)A\.\s+(?=[A-Z0-9])/g)].map(
      (m) => (m.index ?? 0) + (m[0].startsWith(' ') ? 1 : 0),
    );
    let chosenSplit: Array<{ id: string; markerStart: number; textStart: number }> | null = null;

    // Prefer starting A. AFTER question mark or closing paren if available
    const sortedAPos = [...aPositions].reverse();
    for (const aIdx of sortedAPos) {
      const markers: Array<{ id: string; markerStart: number; textStart: number }> = [];
      const aMatch = body.slice(aIdx).match(/^A\.\s+/);
      if (!aMatch) continue;
      markers.push({ id: 'A', markerStart: aIdx, textStart: aIdx + aMatch[0].length });

      let cursor = aIdx + aMatch[0].length;
      let valid = true;
      for (const letter of ['B', 'C', 'D', 'E', 'F']) {
        const sub = body.slice(cursor);
        const re = new RegExp(`\\s(${letter}\\.\\s+)`);
        const m = re.exec(sub);
        if (!m) {
          if (letter === 'B' || letter === 'C' || letter === 'D') valid = false;
          break;
        }
        const mStart = cursor + m.index + 1;
        const tStart = mStart + m[1].length;
        markers.push({ id: letter, markerStart: mStart, textStart: tStart });
        cursor = tStart;
      }

      if (valid && markers.length >= 4) {
        const promptCandidate = body.slice(0, markers[0].markerStart).trim();
        if (promptCandidate.length >= 30) {
          chosenSplit = markers;
          break;
        }
      }
    }

    if (!chosenSplit) {
      console.warn(`[WARN] PDF Question #${origNum}: failed to parse A..D options`);
      continue;
    }

    const prompt = fixPdfHyphenWraps(body.slice(0, chosenSplit[0].markerStart).trim());
    const options: QuestionOption[] = chosenSplit.map((m, idx) => {
      const end =
        idx + 1 < chosenSplit!.length ? chosenSplit![idx + 1].markerStart : body.length;
      return {
        id: m.id,
        text: fixPdfHyphenWraps(body.slice(m.textStart, end).trim()),
      };
    });

    map.set(origNum, {
      origNum,
      prompt,
      options,
      selectCount: detectSelectCount(prompt),
    });
  }

  return map;
}

interface ParsedSolutionEntry {
  origNum: number;
  stem: string;
  answerSection: string;
}

function parseSolutionTxt(): Map<number, ParsedSolutionEntry> {
  const solPath = path.join(ROOT, 'exam', 'AWS SAA-03 Solution.txt');
  const raw = fixSolutionSpaceLigatures(
    fs.readFileSync(solPath, 'utf8').replace(/\r\n/g, '\n'),
  );

  // Strip separator lines like -----
  const headerRegex = /^(?:[^\n\d]{0,18})?(\d+)\s*[\]\)\.:\-]\s*/gm;
  const headers = [...raw.matchAll(headerRegex)].filter((m) => {
    const n = Number(m[1]);
    return n >= 1 && n <= 684;
  });

  const entries = new Map<number, ParsedSolutionEntry>();
  for (let i = 0; i < headers.length; i++) {
    const origNum = Number(headers[i][1]);
    const start = (headers[i].index ?? 0) + headers[i][0].length;
    const end = i + 1 < headers.length ? headers[i + 1].index! : raw.length;
    const chunk = raw
      .slice(start, end)
      .replace(/^-{5,}\s*$/gm, '')
      .trim();

    if (!chunk) continue;

    // Separate question stem from answer + explanation block
    const lines = chunk.split('\n');
    let splitLineIdx = -1;
    for (let li = 0; li < lines.length; li++) {
      const t = lines[li].trim();
      if (
        /^(?:correct\s+answers?|answers?|ans\b|most\s+voted\b)\s*[-–:.]?/i.test(t) ||
        (li > 0 && /^[A-F](?:[.\)]\s+|\s+(?=[A-Z]))/.test(t))
      ) {
        splitLineIdx = li;
        break;
      }
    }

    const stem =
      splitLineIdx > 0
        ? lines.slice(0, splitLineIdx).join(' ').replace(/\s+/g, ' ').trim()
        : lines.slice(0, Math.min(4, lines.length)).join(' ').replace(/\s+/g, ' ').trim();
    const answerSection =
      splitLineIdx >= 0 ? lines.slice(splitLineIdx).join('\n').trim() : chunk;

    // Keep first / richest entry if duplicate ID
    const prev = entries.get(origNum);
    if (!prev || answerSection.length > prev.answerSection.length) {
      entries.set(origNum, { origNum, stem, answerSection });
    }
  }

  return entries;
}

function cleanSolutionExplanation(
  answerSection: string,
  correctLetters: string[],
  bankId: number,
): string {
  const lines = fixSolutionSpaceLigatures(answerSection.replace(/\r\n/g, '\n'))
    .replace(/^[-_=]{4,}\s*$/gm, '')
    .split('\n');

  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    let t = lines[i].trim();
    if (!t) {
      if (out.length > 0 && out[out.length - 1] !== '') out.push('');
      continue;
    }

    if (i === 0) {
      t = t.replace(/^(?:ans\s*[-–:.]+\s*|correct\s+answers?\s*[:\-–.]?\s*|answers?\s*[:\-–.]?\s*)/i, '').trim();
      if (!t) continue;
    }

    if (/^[•▪●]\s*/.test(t) || /^-\s+/.test(t)) {
      out.push(`- ${t.replace(/^[•▪●-]\s*/, '').trim()}`);
      continue;
    }

    // Join soft hard-wrapped lines inside the same prose paragraph (keep labeled lines separate)
    const isLabeledLine = /^[A-Za-z][A-Za-z0-9 /&-]{1,26}:\s*/.test(t);
    if (
      out.length > 0 &&
      out[out.length - 1] !== '' &&
      !out[out.length - 1].startsWith('- ') &&
      !isLabeledLine &&
      !/[:.!?)]$/.test(out[out.length - 1])
    ) {
      out[out.length - 1] = `${out[out.length - 1]} ${t}`;
    } else {
      out.push(t);
    }
  }

  const body = out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const header = `Đáp án chuẩn (Bank #${bankId}): ${correctLetters.join(', ')}`;
  return body ? `${header}\n\n${body}` : header;
}

function crossVerifyPdfAndSolution(
  pdfMap: Map<number, ParsedPdfBankQuestion>,
  solMap: Map<number, ParsedSolutionEntry>,
): {
  exams: Exam[];
  stats: {
    pdfTotal: number;
    solTotal: number;
    verified: number;
    letterCorrected: number;
    missingInSolution: number[];
    skippedLowStemMatch: number[];
    skippedUnresolvedAnswer: number[];
  };
} {
  const verifiedQuestions: Array<ExamQuestion & { bankRef: number }> = [];
  const missingInSolution: number[] = [];
  const skippedLowStemMatch: number[] = [];
  const skippedUnresolvedAnswer: number[] = [];
  let letterCorrected = 0;

  const sortedIds = [...pdfMap.keys()].sort((a, b) => a - b);

  for (const id of sortedIds) {
    const pdfQ = pdfMap.get(id)!;
    const sol = solMap.get(id);
    if (!sol) {
      missingInSolution.push(id);
      continue;
    }

    // 1. Verify stem corresponds to the SAME question (prevent off-by-one shift)
    const stemMatch = wordContainment(sol.stem.slice(0, 260), pdfQ.prompt);
    const revStemMatch = wordContainment(pdfQ.prompt.slice(0, 260), sol.stem);
    const hasLongDirectOptionMatch = pdfQ.options.some(
      (o) => o.text.length >= 25 && optionSimilarity(sol.stem, o.text) >= 0.72,
    );
    if (stemMatch < 0.45 && revStemMatch < 0.45 && !hasLongDirectOptionMatch) {
      skippedLowStemMatch.push(id);
      continue;
    }

    // 2. Parse candidate answer lines from top of answerSection
    const ansLinesAll = sol.answerSection
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    // Focus on first few lines for explicit answer declarations, and scan candidate lines
    const topLines = ansLinesAll.slice(0, 10);
    const ansPrefixCandidates: string[] = [];
    for (const l of topLines) {
      if (
        /^(?:correct\s+answers?|answers?|ans\b)\s*[-–:.]?/i.test(l) ||
        /^[A-F](?:[.\)\s]+|\s*(?:,|&|\+|and)\s*[A-F])/i.test(l)
      ) {
        ansPrefixCandidates.push(l);
      }
    }

    const validIds = new Set(pdfQ.options.map((o) => o.id));
    let resolvedAnswers: string[] | null = null;

    if (pdfQ.selectCount === 1) {
      // Check for explicit letter(s) + text comparison
      let explicitLetter: string | null = null;
      let answerText = '';

      for (const cand of ansPrefixCandidates) {
        const cleaned = cand
          .replace(/^(?:correct\s+answers?|answers?|ans\b)\s*[-–:.]?\s*/i, '')
          .trim();
        const mLet = cleaned.match(/^([A-F])(?:[.\)\-:\s]+(.*))?$/i);
        if (mLet && validIds.has(mLet[1].toUpperCase())) {
          explicitLetter = mLet[1].toUpperCase();
          answerText = (mLet[2] ?? '').trim();
          break;
        }
        if (cleaned.length >= 12) {
          answerText = cleaned;
          break;
        }
      }

      // If no explicit header prefix, test if first line of answerSection directly quotes an option
      if (!explicitLetter && !answerText && topLines.length > 0) {
        answerText = topLines[0];
      }

      // Compute similarity scores against every PDF option
      const sims = pdfQ.options
        .map((o) => ({
          id: o.id,
          sim: answerText ? optionSimilarity(answerText, o.text) : 0,
        }))
        .sort((a, b) => b.sim - a.sim);

      if (explicitLetter && answerText.length >= 12) {
        const expSim = sims.find((s) => s.id === explicitLetter)?.sim ?? 0;
        if (expSim >= 0.35) {
          resolvedAnswers = [explicitLetter];
        } else if (sims[0].sim >= 0.68 && expSim < 0.25) {
          // Typo in letter in txt file, but quoted text matches sims[0] verbatim
          resolvedAnswers = [sims[0].id];
          letterCorrected++;
        } else if (expSim >= 0.2 && sims[0].id === explicitLetter) {
          resolvedAnswers = [explicitLetter];
        }
      } else if (explicitLetter) {
        // Explicit bare letter (e.g. "ans- B" or "Correct answer A")
        resolvedAnswers = [explicitLetter];
      } else if (answerText.length >= 10) {
        // E.g. "ans- Turn on S3 Transfer Acceleration..." or direct quoted option (#19)
        if (sims[0].sim >= 0.4 && sims[0].sim - (sims[1]?.sim ?? 0) >= 0.08) {
          resolvedAnswers = [sims[0].id];
        } else {
          // Try full first paragraph containment against options
          const para = topLines.slice(0, 3).join(' ');
          const pSims = pdfQ.options
            .map((o) => ({ id: o.id, sim: optionSimilarity(para, o.text) }))
            .sort((a, b) => b.sim - a.sim);
          if (pSims[0].sim >= 0.45 && pSims[0].sim - (pSims[1]?.sim ?? 0) >= 0.1) {
            resolvedAnswers = [pSims[0].id];
          }
        }
      }

      if (!resolvedAnswers) {
        // Fallback: scan first 5 lines for "Correct Answer: X" or "Option X"
        const firstBlock = topLines.slice(0, 5).join('\n');
        const mOpt = firstBlock.match(
          /(?:correct\s+answer\s+(?:is\s+)?|option\s+|answers?\s*[:\-]\s*|ans\s*[:\-]\s*)([A-F])\b/i,
        );
        if (mOpt && validIds.has(mOpt[1].toUpperCase())) {
          resolvedAnswers = [mOpt[1].toUpperCase()];
        }
      }
    } else {
      // Multi-select (selectCount = 2 or 3)
      const picked = new Set<string>();

      for (const cand of topLines) {
        const cleaned = cand
          .replace(/^(?:correct\s+answers?|answers?|ans\b)\s*[-–:.]?\s*/i, '')
          .trim();

        // Format: "C) text + E) text" or "A. text & D. text"
        const plusSplit = cleaned.split(/\s*(?:\+|&)\s*/);
        if (plusSplit.length >= 2 && plusSplit.every((p) => /^[A-F][.\)\s]/i.test(p.trim()))) {
          for (const part of plusSplit) {
            const lm = part.trim().match(/^([A-F])/i);
            if (lm && validIds.has(lm[1].toUpperCase())) picked.add(lm[1].toUpperCase());
          }
          continue;
        }

        // Format: "A, D" / "A and C" / "B & E" / "A B"
        const multiCombo = cleaned.match(
          /^([A-F])(?:\s*(?:,|&|\+|and)\s*|\s+)([A-F])(?:(?:\s*(?:,|&|\+|and)\s*|\s+)([A-F]))?(?:[.\s]|$)/i,
        );
        if (multiCombo) {
          for (const g of [multiCombo[1], multiCombo[2], multiCombo[3]]) {
            if (g && validIds.has(g.toUpperCase())) picked.add(g.toUpperCase());
          }
          continue;
        }

        // Format: "B. <text>" or "B) <text>" or "B <Text>"
        const singleLine = cleaned.match(/^([A-F])(?:[.\)]\s*|\s+(?=[A-Z]))(.*)$/i);
        if (singleLine && validIds.has(singleLine[1].toUpperCase())) {
          const letter = singleLine[1].toUpperCase();
          const lineTxt = singleLine[2].trim();
          if (lineTxt.length >= 10) {
            const sims = pdfQ.options
              .map((o) => ({ id: o.id, sim: optionSimilarity(lineTxt, o.text) }))
              .sort((a, b) => b.sim - a.sim);
            const expSim = sims.find((s) => s.id === letter)?.sim ?? 0;
            if (expSim >= 0.35 || sims[0].id === letter) {
              picked.add(letter);
            } else if (sims[0].sim >= 0.68 && expSim < 0.25) {
              picked.add(sims[0].id);
              letterCorrected++;
            } else {
              picked.add(letter);
            }
          } else {
            picked.add(letter);
          }
        }
      }

      // If still short, check if line text without letters matches specific options strongly
      if (picked.size < pdfQ.selectCount) {
        for (const cand of ansPrefixCandidates) {
          const cleaned = cand
            .replace(/^(?:correct\s+answers?|answers?|ans\b)\s*[-–:.]?\s*/i, '')
            .trim();
          const sims = pdfQ.options
            .map((o) => ({ id: o.id, sim: optionSimilarity(cleaned, o.text) }))
            .sort((a, b) => b.sim - a.sim);
          if (sims[0].sim >= 0.55) picked.add(sims[0].id);
        }
      }

      if (picked.size === pdfQ.selectCount) {
        resolvedAnswers = [...picked].sort();
      }
    }

    if (!resolvedAnswers || resolvedAnswers.length !== pdfQ.selectCount) {
      skippedUnresolvedAnswer.push(id);
      continue;
    }

    const chosenTexts = resolvedAnswers
      .map((l) => pdfQ.options.find((o) => o.id === l)?.text ?? '')
      .join(' ');
    const cleanedExp = cleanSolutionExplanation(sol.answerSection, resolvedAnswers, id);
    const domain = classifySaaDomain(pdfQ.prompt, cleanedExp, chosenTexts);

    verifiedQuestions.push({
      bankRef: id,
      number: verifiedQuestions.length + 1,
      type: pdfQ.selectCount > 1 ? 'multiple' : 'single',
      selectCount: pdfQ.selectCount,
      prompt: pdfQ.prompt,
      options: pdfQ.options,
      correctAnswer: resolvedAnswers,
      scored: true,
      domain,
      explanation: cleanedExp,
    });
  }

  // Partition into 65-question exams (keep remainder bonus set at end)
  const exams: Exam[] = [];
  const SET_SIZE = 65;
  for (let s = 0; s * SET_SIZE < verifiedQuestions.length; s++) {
    const startIdx = s * SET_SIZE;
    const rawSlice = verifiedQuestions.slice(startIdx, startIdx + SET_SIZE);
    if (rawSlice.length < 5) continue;

    const slice: ExamQuestion[] = rawSlice.map((q, idx) => {
      const { bankRef: _ref, ...cleanQ } = q;
      void _ref;
      return { ...cleanQ, number: idx + 1 };
    });

    const firstRef = rawSlice[0].bankRef;
    const lastRef = rawSlice[rawSlice.length - 1].bankRef;
    const setNum = String(s + 1).padStart(2, '0');
    const isFull65 = slice.length === SET_SIZE;

    exams.push({
      id: `saa-c03-bank-${setNum}`,
      code: 'SAA-C03',
      title: isFull65
        ? `AWS SAA-C03 — Đề Thi Thực Chiến #${setNum} (Câu gốc #${firstRef}–#${lastRef})`
        : `AWS SAA-C03 — Bộ Câu Hỏi Bổ Sung #${setNum} (${slice.length} câu, #${firstRef}–#${lastRef})`,
      subtitle: `Trích từ ngân hàng PDF 684 câu đối chiếu nghiêm ngặt với AWS SAA-03 Solution.txt (${slice.length} câu, 130 phút)`,
      level: 'Associate',
      timeAllowedMinutes: isFull65 ? 130 : Math.max(20, slice.length * 2),
      passingScore: 720,
      totalQuestions: slice.length,
      scoredQuestionsCount: slice.length,
      unscoredQuestionsCount: 0,
      domains: makeDomainBlueprintFromQuestions(slice),
      instructions: SAA_INSTRUCTIONS,
      questions: slice,
      source: 'builtin',
      createdAt: '2026-12-01T00:00:00Z',
      author: 'SAA-C03 Verified Bank',
      tags: ['SAA-C03', 'PDF + Solution Verified', `Set #${setNum}`],
      difficulty: 'Intermediate',
    });
  }

  return {
    exams,
    stats: {
      pdfTotal: pdfMap.size,
      solTotal: solMap.size,
      verified: verifiedQuestions.length,
      letterCorrected,
      missingInSolution,
      skippedLowStemMatch,
      skippedUnresolvedAnswer,
    },
  };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.rmSync(PUBLIC_EXAMS_DIR, { recursive: true, force: true });
  fs.rmSync(PUBLIC_LEARN_SAA_DIR, { recursive: true, force: true });
  fs.mkdirSync(PUBLIC_EXAMS_DIR, { recursive: true });
  fs.mkdirSync(PUBLIC_LEARN_SAA_DIR, { recursive: true });

  console.log('1) Generating SAA-C03 Theory Lessons (split index + per-lesson JSON)...');
  const lessons = await buildTheoryLessons();

  const puaCheck = lessons.filter((l) => /[\uE000-\uF8FF]/.test(l.content));
  if (puaCheck.length > 0) {
    throw new Error(`PUA glyph leaked in ${puaCheck.length} lesson(s)`);
  }

  const lessonIndex: LearnLessonMeta[] = [];
  for (const lesson of lessons) {
    const perLessonPath = path.join(PUBLIC_LEARN_SAA_DIR, `${lesson.id}.json`);
    fs.writeFileSync(
      perLessonPath,
      JSON.stringify({ id: lesson.id, content: lesson.content }),
      'utf8',
    );
    const { content: _omitted, ...meta } = lesson;
    lessonIndex.push({
      ...meta,
      contentUrl: `/data/learn/saa-c03/${lesson.id}.json`,
    });
  }

  const learnIndexPath = path.join(OUT_DIR, 'saa-learn-index.json');
  fs.writeFileSync(learnIndexPath, JSON.stringify(lessonIndex), 'utf8');

  const legacyLessonsPath = path.join(OUT_DIR, 'saa-learn-lessons.json');
  if (fs.existsSync(legacyLessonsPath)) fs.unlinkSync(legacyLessonsPath);

  console.log(
    `   ✔ Wrote ${lessonIndex.length} lesson metas to ${path.relative(ROOT, learnIndexPath)} (${Math.round(fs.statSync(learnIndexPath).size / 1024)} KB) + ${lessons.length} static JSONs in ${path.relative(ROOT, PUBLIC_LEARN_SAA_DIR)}`,
  );

  console.log('2) Parsing S-practice-exam.md (65 Qs)...');
  const baselineExam = parseSPracticeExam();
  console.log(`   ✔ Baseline exam: ${baselineExam.questions.length} Qs verified`);

  console.log('3) Parsing 2026-AWS-SAA-03-quiz.md (390 Qs -> 6 x 65 Qs)...');
  const quizData = parseQuizMdExams();
  console.log(
    `   ✔ Quiz bank: ${quizData.verifiedCount} Qs verified across ${quizData.exams.length} exams`,
  );

  console.log('4) Parsing & cross-verifying SAA-C03.pdf vs AWS SAA-03 Solution.txt...');
  const pdfMap = await parseSaaPdfBank();
  const solMap = parseSolutionTxt();
  const bankData = crossVerifyPdfAndSolution(pdfMap, solMap);

  console.log('   --- Cross-Verification Report ---');
  console.log(`   PDF parsed questions       : ${bankData.stats.pdfTotal}`);
  console.log(`   Solution.txt entries       : ${bankData.stats.solTotal}`);
  console.log(`   Verified & imported        : ${bankData.stats.verified}`);
  console.log(`   Letter typos auto-corrected: ${bankData.stats.letterCorrected}`);
  console.log(
    `   Missing in Solution.txt    : ${bankData.stats.missingInSolution.length} -> [${bankData.stats.missingInSolution.join(', ')}]`,
  );
  console.log(
    `   Skipped low stem match     : ${bankData.stats.skippedLowStemMatch.length} -> [${bankData.stats.skippedLowStemMatch.join(', ')}]`,
  );
  console.log(
    `   Skipped unresolved answer  : ${bankData.stats.skippedUnresolvedAnswer.length} -> [${bankData.stats.skippedUnresolvedAnswer.join(', ')}]`,
  );

  const allSaaExams: Exam[] = [baselineExam, ...quizData.exams, ...bankData.exams];
  const saaExamMetas: Exam[] = [];
  let totalQuestions = 0;

  for (const exam of allSaaExams) {
    totalQuestions += exam.questions.length;
    const perExamPath = path.join(PUBLIC_EXAMS_DIR, `${exam.id}.json`);
    fs.writeFileSync(perExamPath, JSON.stringify(exam), 'utf8');
    saaExamMetas.push({
      ...exam,
      questions: [],
      lazyDataUrl: `/data/exams/${exam.id}.json`,
    });
  }

  const examsMetaOutPath = path.join(OUT_DIR, 'saa-exams-meta.json');
  fs.writeFileSync(examsMetaOutPath, JSON.stringify(saaExamMetas), 'utf8');

  const legacyExamsPath = path.join(OUT_DIR, 'saa-exams.json');
  if (fs.existsSync(legacyExamsPath)) fs.unlinkSync(legacyExamsPath);

  console.log(
    `   ✔ Wrote ${saaExamMetas.length} SAA-C03 exam metas (${totalQuestions} verified questions) to ${path.relative(ROOT, examsMetaOutPath)} (${Math.round(fs.statSync(examsMetaOutPath).size / 1024)} KB) + static JSONs in ${path.relative(ROOT, PUBLIC_EXAMS_DIR)}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
