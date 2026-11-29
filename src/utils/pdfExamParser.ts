import {
  CaseStudy,
  CertificationLevel,
  Exam,
  ExamDomainBlueprint,
  ExamQuestion,
  MatchingItem,
  QuestionOption,
  QuestionType,
} from '../types/exam';

export interface PositionedItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PageLine {
  y: number;
  text: string;
  items: PositionedItem[];
}

export interface ParsedPage {
  pageNumber: number;
  width: number;
  height: number;
  lines: PageLine[];
  items: PositionedItem[];
}

export interface ParseStats {
  pageCount: number;
  examsFound: number;
  totalQuestionsParsed: number;
  matchedAnswersCount: number;
  typeCounts: Record<QuestionType, number>;
}

export interface ParseResult {
  exams: Exam[];
  warnings: string[];
  stats: ParseStats;
}

interface ParsedAnswerRow {
  number: number;
  rawAnswer: string;
  scored: boolean;
  domain: string;
  explanation: string;
}

interface ParsedAnswerSection {
  examCode?: string;
  examTitle?: string;
  rows: Map<number, ParsedAnswerRow>;
}

interface DraftExamSection {
  code: string;
  title: string;
  subtitle?: string;
  level: CertificationLevel;
  timeAllowedMinutes: number;
  passingScore: number;
  domains: ExamDomainBlueprint[];
  instructions: string[];
  questions: ExamQuestion[];
}

export function cleanText(input: string): string {
  return input
    .replace(/\uFFFD/g, '-')
    .replace(/\u00AD/g, '-')
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function isRunningHeaderOrFooter(lineText: string): boolean {
  const t = lineText.trim();
  if (!t) return true;
  if (/^CONFIDENTIAL\s*[–-]\s*PRACTICE EXAM SIMULATION/i.test(t)) return true;
  if (/^Page\s+\d+\s+of\s+\d+$/i.test(t)) return true;
  if (/^AWS\s+Certified\s+.+\s*[–-]\s*[A-Z]{2,5}-C\d{2}\s+Time Allowed:/i.test(t)) return true;
  if (/^AWS Practice Exams\s*[–-]\s*Answer Keys\s*&\s*Self-Grading Guide/i.test(t)) return true;
  return false;
}

export function groupItemsToLines(items: PositionedItem[], yTolerance = 3.5): PageLine[] {
  if (items.length === 0) return [];
  const sorted = [...items].sort((a, b) => {
    if (Math.abs(b.y - a.y) > yTolerance) return b.y - a.y;
    return a.x - b.x;
  });

  const lines: PageLine[] = [];
  for (const item of sorted) {
    if (!item.str.trim()) continue;
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - item.y) <= yTolerance) {
      last.items.push(item);
    } else {
      lines.push({ y: item.y, text: '', items: [item] });
    }
  }

  for (const line of lines) {
    line.items.sort((a, b) => a.x - b.x);
    let combined = '';
    let prevEnd = -1;
    for (const it of line.items) {
      const piece = it.str;
      if (prevEnd >= 0 && it.x - prevEnd > 2.5 && !combined.endsWith(' ') && !piece.startsWith(' ')) {
        combined += ' ';
      }
      combined += piece;
      prevEnd = it.x + it.width;
    }
    line.text = cleanText(combined);
  }

  return lines.filter((l) => l.text.length > 0 && !isRunningHeaderOrFooter(l.text));
}

function inferLevelFromCode(code: string, title: string): CertificationLevel {
  const upper = `${code} ${title}`.toUpperCase();
  if (upper.includes('CLF-') || upper.includes('AIF-') || upper.includes('PRACTITIONER')) {
    return 'Foundational';
  }
  if (upper.includes('SAA-') || upper.includes('DVA-') || upper.includes('SOA-') || upper.includes('DEA-') || upper.includes('MLA-') || upper.includes('ASSOCIATE')) {
    return 'Associate';
  }
  if (upper.includes('SAP-') || upper.includes('DOP-') || upper.includes('AIP-') || upper.includes('PROFESSIONAL')) {
    return 'Professional';
  }
  if (upper.includes('ANS-') || upper.includes('SCS-') || upper.includes('MLS-') || upper.includes('SPECIALTY')) {
    return 'Specialty';
  }
  return 'Custom';
}

function extractCoverMetadata(page: ParsedPage): Partial<DraftExamSection> | null {
  const fullText = page.lines.map((l) => l.text).join('\n');
  const hasCoverMarkers =
    /EXAM CODE/i.test(fullText) ||
    /OFFICIAL EXAM BLUEPRINT/i.test(fullText) ||
    /PEARSON VUE TESTING INTERFACE/i.test(fullText) ||
    /PRACTICE EXAM\s+\d+\s+OF\s+\d+/i.test(fullText);

  if (!hasCoverMarkers) return null;

  const codeMatch = fullText.match(/\b([A-Z]{2,4}-C\d{2})\b/);
  const code = codeMatch ? codeMatch[1] : 'AWS-CUSTOM';

  // Find certification title (line starting with AWS Certified ... or line right before Full-Length...)
  let title = '';
  for (const line of page.lines) {
    if (/^AWS Certified\s+/i.test(line.text)) {
      title = line.text;
      break;
    }
  }
  if (!title) {
    const idx = page.lines.findIndex((l) => /Full-Length|Practice Examination/i.test(l.text));
    if (idx > 0) title = page.lines[idx - 1].text;
  }
  if (!title) title = `AWS Practice Exam (${code})`;

  const subtitleLine = page.lines.find((l) => /PRACTICE EXAM\s+\d+/i.test(l.text));
  const timeMatch = fullText.match(/(\d+)\s*Minutes/i);
  const passMatch = fullText.match(/(\d{3,4})\s*\/\s*1000/);

  const domains: ExamDomainBlueprint[] = [];
  for (const line of page.lines) {
    const dm = line.text.match(/^(Domain\s*\d+\s*:\s*.+?)\s+(\d+)%\s*\((\d+)\s*Scored\)/i);
    if (dm) {
      domains.push({
        id: `D${domains.length + 1}`,
        name: cleanText(dm[1]),
        weightPercent: Number(dm[2]),
        scoredCount: Number(dm[3]),
      });
    }
  }

  const instructions: string[] = [];
  const instrIdx = page.lines.findIndex((l) => /OFFICIAL CANDIDATE INSTRUCTIONS/i.test(l.text));
  if (instrIdx >= 0) {
    let current = '';
    for (let i = instrIdx + 1; i < page.lines.length; i++) {
      const txt = page.lines[i].text;
      if (/^\d+\.\s+/.test(txt)) {
        if (current) instructions.push(cleanText(current));
        current = txt.replace(/^\d+\.\s+/, '');
      } else if (current) {
        current += ' ' + txt;
      }
    }
    if (current) instructions.push(cleanText(current));
  }

  return {
    code,
    title,
    subtitle: subtitleLine?.text,
    level: inferLevelFromCode(code, title),
    timeAllowedMinutes: timeMatch ? Number(timeMatch[1]) : 90,
    passingScore: passMatch ? Number(passMatch[1]) : 700,
    domains,
    instructions,
  };
}

function isAnswerSheetPage(page: ParsedPage): boolean {
  const top = page.lines.slice(0, 6).map((l) => l.text).join(' ');
  return /PRINTABLE CANDIDATE ANSWER SHEET/i.test(top);
}

function isSpoilerDividerPage(page: ParsedPage): boolean {
  const txt = page.lines.map((l) => l.text).join(' ');
  return /STOP\s*[—–-]\s*SPOILER WARNING/i.test(txt) || /DO NOT READ BEFORE COMPLETING THE EXAMS/i.test(txt);
}

function isAnswerKeyPage(page: ParsedPage): boolean {
  const txt = page.lines.map((l) => l.text).join('\n');
  return (
    /COMPLETE ANSWER KEY\s*&\s*SCORING GUIDE/i.test(txt) ||
    (/(?:^|\s)Q#(?:\s|$)/.test(txt) && /\bAnswer\b/i.test(txt) && /\bDomain\b/i.test(txt))
  );
}

function parseOptionsFromLines(lines: string[]): QuestionOption[] {
  const options: QuestionOption[] = [];
  let currentId: string | null = null;
  let currentText = '';

  const flush = () => {
    if (currentId) {
      options.push({ id: currentId, text: cleanText(currentText) });
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (/^Final Sequence\s*\(/i.test(line)) break;
    if (/^Write the sequence number/i.test(line)) continue;

    // Some OCR lines have "D." alone on one line followed by text on next line
    const soloLabel = line.match(/^([A-E])\.$/);
    if (soloLabel) {
      flush();
      currentId = soloLabel[1];
      currentText = '';
      continue;
    }

    const optMatch = line.match(/^([A-E])\.\s+(.+)$/);
    if (optMatch) {
      flush();
      currentId = optMatch[1];
      currentText = optMatch[2];
    } else if (currentId) {
      currentText += (currentText ? ' ' : '') + line;
    }
  }
  flush();
  return options;
}

function parseMatchingBlock(
  blockLines: PageLine[],
  pageWidth: number,
  qNumber: number,
): ExamQuestion | null {
  const splitX = pageWidth * 0.43;
  const headerIdx = blockLines.findIndex(
    (l) => /AWS Services\s*\/\s*Techniques/i.test(l.text) || /Business Use Cases/i.test(l.text),
  );

  const promptLines =
    headerIdx > 0
      ? blockLines.slice(1, headerIdx).map((l) => l.text)
      : blockLines.slice(1).filter((l) => !/^[A-E]\.\s+/.test(l.text) && !/^\d+\.\s+/.test(l.text)).map((l) => l.text);

  const bodyLines = headerIdx >= 0 ? blockLines.slice(headerIdx + 1) : blockLines.slice(1);

  const leftItems: PositionedItem[] = [];
  const rightItems: PositionedItem[] = [];

  for (const line of bodyLines) {
    for (const item of line.items) {
      if (item.x < splitX) leftItems.push(item);
      else rightItems.push(item);
    }
  }

  const leftLines = groupItemsToLines(leftItems).map((l) => l.text);
  const rightLines = groupItemsToLines(rightItems).map((l) => l.text);

  const options = parseOptionsFromLines(leftLines);
  const matchingPrompts: MatchingItem[] = [];
  let currentNum: string | null = null;
  let currentText = '';

  for (const line of rightLines) {
    const m = line.match(/^(\d+)\.\s+(.+)$/);
    if (m) {
      if (currentNum) matchingPrompts.push({ id: currentNum, text: cleanText(currentText) });
      currentNum = m[1];
      currentText = m[2];
    } else if (currentNum) {
      currentText += ' ' + line;
    }
  }
  if (currentNum) matchingPrompts.push({ id: currentNum, text: cleanText(currentText) });

  if (options.length === 0 || matchingPrompts.length === 0) return null;

  return {
    number: qNumber,
    type: 'matching',
    prompt: cleanText(promptLines.join(' ')),
    options,
    matchingPrompts,
    scored: true,
    domain: 'General',
    explanation: '',
  };
}

function parseQuestionBlock(
  blockLines: PageLine[],
  pageWidth: number,
  qNumber: number,
): ExamQuestion | null {
  const fullText = blockLines.map((l) => l.text).join('\n');

  // Check if matching question
  if (/match each/i.test(fullText) && (/use cases/i.test(fullText) || /Write A, B, C/i.test(fullText))) {
    const matched = parseMatchingBlock(blockLines, pageWidth, qNumber);
    if (matched) return matched;
  }

  // Separate prompt lines and option lines
  const textLines = blockLines.slice(1).map((l) => l.text);
  const firstOptIdx = textLines.findIndex((l) => /^([A-E])\.(\s|$)/.test(l));
  if (firstOptIdx < 0) return null;

  const rawPromptLines = textLines
    .slice(0, firstOptIdx)
    .filter((l) => !/^Write the sequence number/i.test(l));
  const prompt = cleanText(rawPromptLines.join(' '));
  const options = parseOptionsFromLines(textLines.slice(firstOptIdx));

  if (options.length < 2) return null;

  const isOrdering = /arrange the following|correct .* order|final sequence|write the sequence number/i.test(
    fullText,
  );

  if (isOrdering) {
    return {
      number: qNumber,
      type: 'ordering',
      prompt,
      options,
      scored: true,
      domain: 'General',
      explanation: '',
    };
  }

  const chooseMatch = prompt.match(/\(Choose\s+(TWO|THREE|FOUR|2|3|4)\.?\)?/i);
  let selectCount = 1;
  if (chooseMatch) {
    const token = chooseMatch[1].toUpperCase();
    selectCount = token === 'TWO' ? 2 : token === 'THREE' ? 3 : token === 'FOUR' ? 4 : Number(token);
  } else if (/which\s+two\b/i.test(prompt)) {
    selectCount = 2;
  } else if (/which\s+three\b/i.test(prompt)) {
    selectCount = 3;
  }

  return {
    number: qNumber,
    type: selectCount > 1 ? 'multiple' : 'single',
    selectCount,
    prompt,
    options,
    scored: true,
    domain: 'General',
    explanation: '',
  };
}

function parseAnswerKeyPages(pages: ParsedPage[]): ParsedAnswerSection[] {
  const sections: ParsedAnswerSection[] = [];
  let currentSection: ParsedAnswerSection | null = null;
  let colBounds: [number, number, number, number] | null = null;

  for (const page of pages) {
    const fullText = page.lines.map((l) => l.text).join('\n');
    const isNewExamHeader = /COMPLETE ANSWER KEY/i.test(fullText);

    if (isNewExamHeader || !currentSection) {
      const titleLine = page.lines.find((l) => /^AWS Certified\s+/i.test(l.text));
      const codeMatch = fullText.match(/\(([A-Z]{2,4}-C\d{2})\)/) || fullText.match(/\b([A-Z]{2,4}-C\d{2})\b/);
      currentSection = {
        examCode: codeMatch ? codeMatch[1] : undefined,
        examTitle: titleLine?.text.replace(/\s*\([A-Z0-9-]+\)\s*$/, ''),
        rows: new Map(),
      };
      sections.push(currentSection);
    }

    // Locate Q# Answer Type Domain Brief Explanation header line
    let headerIdx = -1;
    for (let i = 0; i < page.lines.length; i++) {
      const line = page.lines[i];
      if (/(?:^|\s)Q#(?:\s|$)/.test(line.text) && /\bAnswer\b/i.test(line.text) && /\bDomain\b/i.test(line.text)) {
        headerIdx = i;
        const qItem = line.items.find((it) => /Q#/.test(it.str));
        const ansItem = line.items.find((it) => /Answer/i.test(it.str));
        const typeItem = line.items.find((it) => /Type/i.test(it.str));
        const domItem = line.items.find((it) => /Domain/i.test(it.str));
        const expItem = line.items.find((it) => /Explanation/i.test(it.str));
        if (qItem && ansItem && typeItem && domItem && expItem) {
          colBounds = [
            (qItem.x + ansItem.x) / 2,
            (ansItem.x + typeItem.x) / 2,
            (typeItem.x + domItem.x) / 2,
            (domItem.x + expItem.x) / 2,
          ];
        }
        break;
      }
    }

    if (headerIdx < 0 || !colBounds || !currentSection) continue;

    let activeRow: {
      number: number;
      ansParts: string[];
      typeParts: string[];
      domParts: string[];
      expParts: string[];
    } | null = null;

    const flushRow = () => {
      if (!activeRow || !currentSection) return;
      const typeStr = cleanText(activeRow.typeParts.join(' '));
      currentSection.rows.set(activeRow.number, {
        number: activeRow.number,
        rawAnswer: cleanText(activeRow.ansParts.join(' ')),
        scored: !/UNSCORED/i.test(typeStr),
        domain: cleanText(activeRow.domParts.join(' ')) || 'General',
        explanation: cleanText(activeRow.expParts.join(' ')),
      });
    };

    for (let i = headerIdx + 1; i < page.lines.length; i++) {
      const line = page.lines[i];
      const buckets: string[][] = [[], [], [], [], []];
      for (const item of line.items) {
        const x = item.x;
        if (x < colBounds[0]) buckets[0].push(item.str);
        else if (x < colBounds[1]) buckets[1].push(item.str);
        else if (x < colBounds[2]) buckets[2].push(item.str);
        else if (x < colBounds[3]) buckets[3].push(item.str);
        else buckets[4].push(item.str);
      }

      const qText = cleanText(buckets[0].join(' '));
      const qMatch = qText.match(/^(\d{1,3})$/);

      if (qMatch) {
        flushRow();
        activeRow = {
          number: Number(qMatch[1]),
          ansParts: [buckets[1].join(' ')],
          typeParts: [buckets[2].join(' ')],
          domParts: [buckets[3].join(' ')],
          expParts: [buckets[4].join(' ')],
        };
      } else if (activeRow) {
        if (buckets[1].length) activeRow.ansParts.push(buckets[1].join(' '));
        if (buckets[2].length) activeRow.typeParts.push(buckets[2].join(' '));
        if (buckets[3].length) activeRow.domParts.push(buckets[3].join(' '));
        if (buckets[4].length) activeRow.expParts.push(buckets[4].join(' '));
      }
    }
    flushRow();
  }

  return sections;
}

function applyAnswerRowToQuestion(q: ExamQuestion, row: ParsedAnswerRow): boolean {
  q.scored = row.scored;
  if (row.domain && row.domain !== 'General') {
    q.domain = row.domain;
  }
  if (row.explanation) {
    q.explanation = row.explanation;
  }

  const raw = row.rawAnswer.toUpperCase();
  if (q.type === 'matching') {
    const mapping: Record<string, string> = {};
    const pairs = raw.matchAll(/(\d+)\s*[-:]\s*([A-E])/g);
    for (const m of pairs) {
      mapping[m[1]] = m[2];
    }
    if (Object.keys(mapping).length > 0) {
      q.correctMapping = mapping;
      return true;
    }
    return false;
  }

  if (q.type === 'ordering') {
    const letters = raw.match(/[A-E]/g);
    if (letters && letters.length >= 2) {
      q.correctAnswer = letters;
      return true;
    }
    return false;
  }

  const letters = raw.match(/[A-E]/g);
  if (letters && letters.length > 0) {
    q.correctAnswer = Array.from(new Set(letters));
    return true;
  }
  return false;
}

/**
 * Pure parser transforming pre-extracted PDF pages into Exam objects.
 * Exported separately so unit verification tests can run in Node without PDF binary rendering.
 */
export function parseStructuredPagesToExams(pages: ParsedPage[]): ParseResult {
  const warnings: string[] = [];
  const draftExams: DraftExamSection[] = [];
  const answerKeyPages: ParsedPage[] = [];

  let currentDraft: DraftExamSection | null = null;
  let inAnswerKeySection = false;
  let activeCaseStudies: CaseStudy[] = [];
  let collectingCaseStudy: {
    title: string;
    questionRange: string;
    startQ: number;
    endQ: number;
    lines: string[];
  } | null = null;

  const ensureDraft = (): DraftExamSection => {
    if (!currentDraft) {
      currentDraft = {
        code: `CUSTOM-${draftExams.length + 1}`,
        title: `Imported AWS Practice Exam ${draftExams.length + 1}`,
        level: 'Custom',
        timeAllowedMinutes: 90,
        passingScore: 700,
        domains: [],
        instructions: [
          'Read each question carefully and select the best response(s).',
          'Use Flag for Review to mark questions to revisit before submitting.',
        ],
        questions: [],
      };
      draftExams.push(currentDraft);
    }
    return currentDraft;
  };

  for (const page of pages) {
    if (isAnswerSheetPage(page) || isSpoilerDividerPage(page)) {
      continue;
    }

    if (isAnswerKeyPage(page)) {
      inAnswerKeySection = true;
    }

    if (inAnswerKeySection) {
      answerKeyPages.push(page);
      continue;
    }

    const coverMeta = extractCoverMetadata(page);
    if (coverMeta) {
      currentDraft = {
        code: coverMeta.code || `CUSTOM-${draftExams.length + 1}`,
        title: coverMeta.title || 'AWS Practice Exam',
        subtitle: coverMeta.subtitle,
        level: coverMeta.level || 'Custom',
        timeAllowedMinutes: coverMeta.timeAllowedMinutes ?? 90,
        passingScore: coverMeta.passingScore ?? 700,
        domains: coverMeta.domains ?? [],
        instructions:
          coverMeta.instructions && coverMeta.instructions.length > 0
            ? coverMeta.instructions
            : [
                'Answer every question within the allotted time.',
                'Multiple-response, ordering, and matching questions require an exact match for credit.',
              ],
        questions: [],
      };
      draftExams.push(currentDraft);
      activeCaseStudies = [];
      collectingCaseStudy = null;
      continue;
    }

    // Parse question blocks on this page
    const lines = page.lines;
    let i = 0;
    while (i < lines.length) {
      const lineText = lines[i].text;

      // Check for Case Study header
      const csMatch = lineText.match(/^(Case Study:\s*.+?)\s*\(Questions?\s*(\d+)\s*[–-]\s*(\d+)\)/i);
      if (csMatch) {
        collectingCaseStudy = {
          title: cleanText(csMatch[1]),
          questionRange: `Questions ${csMatch[2]}–${csMatch[3]}`,
          startQ: Number(csMatch[2]),
          endQ: Number(csMatch[3]),
          lines: [],
        };
        i += 1;
        while (i < lines.length && !/^Question\s+\d+\b/i.test(lines[i].text)) {
          collectingCaseStudy.lines.push(lines[i].text);
          i += 1;
        }
        activeCaseStudies.push({
          id: `cs-${collectingCaseStudy.startQ}-${collectingCaseStudy.endQ}`,
          title: collectingCaseStudy.title,
          questionRange: collectingCaseStudy.questionRange,
          content: cleanText(collectingCaseStudy.lines.join(' ')),
        });
        collectingCaseStudy = null;
        continue;
      }

      // Check for Question N header
      const qHeaderMatch = lineText.match(/^Question\s+(\d+)\b/i);
      if (qHeaderMatch) {
        const qNum = Number(qHeaderMatch[1]);
        const blockLines: PageLine[] = [lines[i]];
        i += 1;
        while (
          i < lines.length &&
          !/^Question\s+\d+\b/i.test(lines[i].text) &&
          !/^Case Study:/i.test(lines[i].text)
        ) {
          blockLines.push(lines[i]);
          i += 1;
        }

        const draft = ensureDraft();
        const parsedQ = parseQuestionBlock(blockLines, page.width, qNum);
        if (parsedQ) {
          // Attach Case Study if qNum falls inside its range
          for (const cs of activeCaseStudies) {
            const rm = cs.questionRange.match(/(\d+)\s*[–-]\s*(\d+)/);
            if (rm && qNum >= Number(rm[1]) && qNum <= Number(rm[2])) {
              parsedQ.caseStudy = cs;
              break;
            }
          }
          // Avoid duplicates if question repeated across page boundary
          const existingIdx = draft.questions.findIndex((q) => q.number === parsedQ.number);
          if (existingIdx >= 0) {
            draft.questions[existingIdx] = parsedQ;
          } else {
            draft.questions.push(parsedQ);
          }
        } else {
          warnings.push(`Could not cleanly parse Question ${qNum} on page ${page.pageNumber}.`);
        }
        continue;
      }

      i += 1;
    }
  }

  // Parse answer keys and merge into exams
  const answerSections = parseAnswerKeyPages(answerKeyPages);
  let matchedAnswersCount = 0;

  for (let idx = 0; idx < draftExams.length; idx++) {
    const draft = draftExams[idx];
    const matchedSection =
      answerSections.find((s) => s.examCode && s.examCode === draft.code) ?? answerSections[idx];

    if (!matchedSection) {
      warnings.push(`No matching Answer Key table found for ${draft.code}.`);
      continue;
    }

    for (const q of draft.questions) {
      const row = matchedSection.rows.get(q.number);
      if (row && applyAnswerRowToQuestion(q, row)) {
        matchedAnswersCount += 1;
      }
    }
  }

  const typeCounts: Record<QuestionType, number> = {
    single: 0,
    multiple: 0,
    ordering: 0,
    matching: 0,
  };

  let totalQuestionsParsed = 0;
  const exams: Exam[] = draftExams
    .filter((d) => d.questions.length > 0)
    .map((d, idx) => {
      d.questions.sort((a, b) => a.number - b.number);
      const scoredQuestionsCount = d.questions.filter((q) => q.scored).length;
      const unscoredQuestionsCount = d.questions.length - scoredQuestionsCount;

      for (const q of d.questions) {
        totalQuestionsParsed += 1;
        typeCounts[q.type] += 1;
      }

      // Build fallback domains if none were on cover page
      let domains = d.domains;
      if (domains.length === 0) {
        const domainCounts = new Map<string, number>();
        for (const q of d.questions) {
          if (q.scored) {
            domainCounts.set(q.domain, (domainCounts.get(q.domain) ?? 0) + 1);
          }
        }
        domains = Array.from(domainCounts.entries()).map(([name, scoredCount], i) => ({
          id: `D${i + 1}`,
          name,
          weightPercent: scoredQuestionsCount > 0 ? Math.round((scoredCount / scoredQuestionsCount) * 100) : 0,
          scoredCount,
        }));
      }

      return {
        id: `pdf-${d.code.toLowerCase()}-${Date.now()}-${idx}`,
        code: d.code,
        title: d.title,
        subtitle: d.subtitle || `Imported from PDF (${d.questions.length} Questions)`,
        level: d.level,
        timeAllowedMinutes: d.timeAllowedMinutes,
        passingScore: d.passingScore,
        totalQuestions: d.questions.length,
        scoredQuestionsCount,
        unscoredQuestionsCount,
        domains,
        instructions: d.instructions,
        questions: d.questions,
        source: 'pdf',
        createdAt: new Date().toISOString(),
      };
    });

  if (exams.length === 0) {
    warnings.push(
      'No AWS-formatted questions ("Question 1", "Question 2", ...) were detected in this PDF. Try converting with the AI Prompt Studio to JSON.',
    );
  }

  return {
    exams,
    warnings,
    stats: {
      pageCount: pages.length,
      examsFound: exams.length,
      totalQuestionsParsed,
      matchedAnswersCount,
      typeCounts,
    },
  };
}

/**
 * Parses an uploaded PDF File in the browser using pdfjs-dist.
 */
export async function parseExamPdf(
  file: File,
  onProgress?: (currentPage: number, totalPages: number) => void,
): Promise<ParseResult> {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;

  const parsedPages: ParsedPage[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    onProgress?.(p, pdf.numPages);
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1.0 });
    const textContent = await page.getTextContent();

    const items: PositionedItem[] = [];
    for (const rawItem of textContent.items) {
      if ('str' in rawItem && rawItem.str) {
        const tx = rawItem.transform;
        items.push({
          str: rawItem.str,
          x: tx[4],
          y: tx[5],
          width: rawItem.width ?? 0,
          height: rawItem.height ?? 10,
        });
      }
    }

    parsedPages.push({
      pageNumber: p,
      width: viewport.width,
      height: viewport.height,
      items,
      lines: groupItemsToLines(items),
    });
  }

  return parseStructuredPagesToExams(parsedPages);
}

/**
 * Validates and normalizes JSON exam data (single Exam object or Exam[] array).
 */
export function parseExamsFromJson(rawJson: string): ParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    throw new Error(
      `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse JSON'}`,
    );
  }

  const rawList: unknown[] = Array.isArray(parsed) ? parsed : [parsed];
  if (rawList.length === 0) {
    throw new Error('JSON array is empty. Expected at least one exam object.');
  }

  const warnings: string[] = [];
  const exams: Exam[] = [];
  const typeCounts: Record<QuestionType, number> = {
    single: 0,
    multiple: 0,
    ordering: 0,
    matching: 0,
  };
  let totalQuestionsParsed = 0;
  let matchedAnswersCount = 0;

  rawList.forEach((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Exam entry #${idx + 1} must be a JSON object.`);
    }
    const obj = item as Record<string, unknown>;
    const code = typeof obj.code === 'string' && obj.code.trim() ? obj.code.trim() : `CUSTOM-${idx + 1}`;
    const title =
      typeof obj.title === 'string' && obj.title.trim()
        ? obj.title.trim()
        : `Custom AWS Practice Exam (${code})`;

    if (!Array.isArray(obj.questions) || obj.questions.length === 0) {
      throw new Error(`Exam "${code}" must include a non-empty "questions" array.`);
    }

    const questions: ExamQuestion[] = obj.questions.map((rawQ, qIdx) => {
      if (!rawQ || typeof rawQ !== 'object') {
        throw new Error(`Exam "${code}" Question #${qIdx + 1} is not an object.`);
      }
      const q = rawQ as Record<string, unknown>;
      const num = typeof q.number === 'number' ? q.number : qIdx + 1;
      const type: QuestionType =
        q.type === 'multiple' || q.type === 'ordering' || q.type === 'matching' ? q.type : 'single';
      const prompt = typeof q.prompt === 'string' ? cleanText(q.prompt) : '';
      if (!prompt) {
        throw new Error(`Exam "${code}" Question ${num} is missing a "prompt".`);
      }

      const options: QuestionOption[] = Array.isArray(q.options)
        ? q.options.map((o, oIdx) => {
            const oo = o as Record<string, unknown>;
            return {
              id: typeof oo.id === 'string' ? oo.id : String.fromCharCode(65 + oIdx),
              text: typeof oo.text === 'string' ? cleanText(oo.text) : '',
            };
          })
        : [];

      if (options.length < 2) {
        throw new Error(`Exam "${code}" Question ${num} must have at least 2 options.`);
      }

      const matchingPrompts: MatchingItem[] | undefined = Array.isArray(q.matchingPrompts)
        ? q.matchingPrompts.map((m, mIdx) => {
            const mm = m as Record<string, unknown>;
            return {
              id: typeof mm.id === 'string' ? mm.id : String(mIdx + 1),
              text: typeof mm.text === 'string' ? cleanText(mm.text) : '',
            };
          })
        : undefined;

      const correctAnswer = Array.isArray(q.correctAnswer)
        ? q.correctAnswer.map((v) => String(v).toUpperCase())
        : undefined;

      const correctMapping =
        q.correctMapping && typeof q.correctMapping === 'object'
          ? Object.fromEntries(
              Object.entries(q.correctMapping as Record<string, unknown>).map(([k, v]) => [
                String(k),
                String(v).toUpperCase(),
              ]),
            )
          : undefined;

      const hasKey =
        type === 'matching'
          ? Boolean(correctMapping && Object.keys(correctMapping).length > 0)
          : Boolean(correctAnswer && correctAnswer.length > 0);
      if (hasKey) matchedAnswersCount += 1;
      else warnings.push(`${code} Q${num} is missing an official answer key.`);

      typeCounts[type] += 1;
      totalQuestionsParsed += 1;

      const caseStudy =
        q.caseStudy && typeof q.caseStudy === 'object'
          ? (q.caseStudy as CaseStudy)
          : undefined;

      return {
        number: num,
        type,
        selectCount:
          typeof q.selectCount === 'number'
            ? q.selectCount
            : type === 'multiple'
              ? correctAnswer?.length ?? 2
              : 1,
        prompt,
        options,
        matchingPrompts,
        caseStudy,
        correctAnswer,
        correctMapping,
        scored: typeof q.scored === 'boolean' ? q.scored : true,
        domain: typeof q.domain === 'string' && q.domain.trim() ? q.domain.trim() : 'D1: General',
        explanation:
          typeof q.explanation === 'string' ? cleanText(q.explanation) : 'Chưa có giải thích chi tiết.',
      };
    });

    const scoredCount = questions.filter((q) => q.scored).length;
    const domains: ExamDomainBlueprint[] = Array.isArray(obj.domains)
      ? (obj.domains as ExamDomainBlueprint[])
      : Array.from(
          questions.reduce((acc, q) => {
            if (q.scored) acc.set(q.domain, (acc.get(q.domain) ?? 0) + 1);
            return acc;
          }, new Map<string, number>()),
        ).map(([name, count], dIdx) => ({
          id: `D${dIdx + 1}`,
          name,
          weightPercent: scoredCount > 0 ? Math.round((count / scoredCount) * 100) : 0,
          scoredCount: count,
        }));

    exams.push({
      id: `json-${code.toLowerCase()}-${Date.now()}-${idx}`,
      code,
      title,
      subtitle: typeof obj.subtitle === 'string' ? obj.subtitle : `Imported via JSON (${questions.length} Questions)`,
      level:
        obj.level === 'Foundational' ||
        obj.level === 'Associate' ||
        obj.level === 'Professional' ||
        obj.level === 'Specialty'
          ? obj.level
          : inferLevelFromCode(code, title),
      timeAllowedMinutes:
        typeof obj.timeAllowedMinutes === 'number' && obj.timeAllowedMinutes > 0
          ? obj.timeAllowedMinutes
          : 90,
      passingScore:
        typeof obj.passingScore === 'number' && obj.passingScore >= 100
          ? obj.passingScore
          : 700,
      totalQuestions: questions.length,
      scoredQuestionsCount: scoredCount,
      unscoredQuestionsCount: questions.length - scoredCount,
      domains,
      instructions: Array.isArray(obj.instructions)
        ? obj.instructions.map(String)
        : [
            'Answer every question within the allotted time.',
            'Multiple-response, ordering, and matching questions require an exact match for credit.',
          ],
      questions,
      source: 'json',
      createdAt: new Date().toISOString(),
      author: typeof obj.author === 'string' && obj.author.trim() ? obj.author.trim() : undefined,
      tags: Array.isArray(obj.tags) ? obj.tags.map(String).filter(Boolean) : undefined,
    });
  });

  return {
    exams,
    warnings,
    stats: {
      pageCount: 0,
      examsFound: exams.length,
      totalQuestionsParsed,
      matchedAnswersCount,
      typeCounts,
    },
  };
}
