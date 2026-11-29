import {
  AiQuestionContext,
  AiSettings,
  BilingualQuestionTranslation,
  NativeLanguageCode,
} from '../types/ai';
import { ExamQuestion } from '../types/exam';
import { formatAnswerSummary, formatCorrectAnswer } from './scoring';

const GEMINI_SETTINGS_KEY = 'aws_sim_gemini_settings_v1';
const LEGACY_SETTINGS_KEY = 'aws_sim_ai_settings_v1';
const TRANSLATIONS_CACHE_KEY = 'aws_sim_translations_v1';

export interface GeminiModelMeta {
  id: string;
  label: string;
  badge?: string;
}

export const GEMINI_MODELS: GeminiModelMeta[] = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', badge: 'New' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
  { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', badge: 'Mặc định' },
  { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite' },
];

export const NATIVE_LANGUAGES: Array<{
  code: NativeLanguageCode;
  name: string;
  englishName: string;
}> = [
  { code: 'vi', name: 'Tiếng Việt', englishName: 'Vietnamese' },
  { code: 'ja', name: '日本語', englishName: 'Japanese' },
  { code: 'ko', name: '한국어', englishName: 'Korean' },
  { code: 'zh', name: '中文', englishName: 'Simplified Chinese' },
  { code: 'es', name: 'Español', englishName: 'Spanish' },
  { code: 'fr', name: 'Français', englishName: 'French' },
];

const DEFAULT_SETTINGS: AiSettings = {
  apiKey: '',
  model: 'gemini-3.5-flash-lite',
  nativeLanguage: 'vi',
};

export function loadAiSettings(): AiSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_SETTINGS;

    const raw = window.localStorage.getItem(GEMINI_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AiSettings>;
      const apiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey : '';
      const rawModel = typeof parsed.model === 'string' ? parsed.model.trim() : '';
      const resolvedModel =
        !rawModel || (!apiKey && rawModel === 'gemini-2.5-flash')
          ? DEFAULT_SETTINGS.model
          : rawModel;
      return {
        apiKey,
        model: resolvedModel,
        nativeLanguage: NATIVE_LANGUAGES.some((l) => l.code === parsed.nativeLanguage)
          ? (parsed.nativeLanguage as NativeLanguageCode)
          : 'vi',
      };
    }

    // Migrate seamlessly if the user previously saved a Gemini key in the legacy settings key
    const legacyRaw = window.localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as {
        provider?: string;
        apiKey?: string;
        model?: string;
        language?: string;
      };
      if (legacy.provider === 'gemini' && legacy.apiKey) {
        const migrated: AiSettings = {
          apiKey: legacy.apiKey,
          model: legacy.model?.startsWith('gemini-') ? legacy.model : DEFAULT_SETTINGS.model,
          nativeLanguage: 'vi',
        };
        saveAiSettings(migrated);
        return migrated;
      }
    }

    return DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveAiSettings(settings: AiSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(GEMINI_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function clearAiApiKey(): AiSettings {
  const current = loadAiSettings();
  const cleared: AiSettings = { ...current, apiKey: '' };
  saveAiSettings(cleared);
  return cleared;
}

export function getTranslationCacheKey(
  examId: string,
  questionNumber: number,
  lang: NativeLanguageCode,
): string {
  return `${examId}::Q${questionNumber}::${lang}`;
}

export function loadTranslationsCache(): Record<string, BilingualQuestionTranslation> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(TRANSLATIONS_CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, BilingualQuestionTranslation>;
  } catch {
    return {};
  }
}

export function saveTranslationToCache(
  key: string,
  data: BilingualQuestionTranslation,
): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const all = loadTranslationsCache();
    all[key] = data;
    window.localStorage.setItem(TRANSLATIONS_CACHE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

/**
 * Builds a systematic AWS Certification Tutor system prompt for Google Gemini.
 */
export function buildQuestionSystemPrompt(
  context: AiQuestionContext | null,
  nativeLanguage: NativeLanguageCode,
  spoilerFreeHint: boolean,
): string {
  const langMeta =
    NATIVE_LANGUAGES.find((l) => l.code === nativeLanguage) ?? NATIVE_LANGUAGES[0];

  const langRule = `Respond in ${langMeta.englishName} (${langMeta.name}), while ALWAYS keeping official AWS service names, architecture terms, and exam keywords in English (e.g., Amazon S3, AWS KMS, Amazon GuardDuty, Shared Responsibility Model, Availability Zone) so the candidate recognizes them on the real English exam.`;

  const baseRole = `You are a Principal AWS Solutions Architect & AWS Certified Instructor tutoring a candidate for AWS Certification exams. ${langRule}`;

  if (!context) {
    return `${baseRole}

No specific question is attached right now.
When explaining AWS concepts or comparing services:
- Use clear structured headings and bullet points.
- Highlight "When to choose X vs Y" and common AWS exam traps.`;
  }

  const q = context.question;
  const lines: string[] = [
    baseRole,
    '',
    `Exam: ${context.examCode} — ${context.examTitle}`,
    `Question #${q.number} (${q.type.toUpperCase()}) | Domain: ${q.domain}`,
  ];

  if (q.caseStudy) {
    lines.push(`Case Study (${q.caseStudy.title}): ${q.caseStudy.content}`);
  }

  lines.push(`Question Prompt: ${q.prompt}`);
  lines.push('Options:');
  for (const opt of q.options) {
    lines.push(`- ${opt.id}. ${opt.text}`);
  }

  if (q.type === 'matching' && q.matchingPrompts) {
    lines.push('Matching Prompts:');
    for (const mp of q.matchingPrompts) {
      lines.push(`- ${mp.id}. ${mp.text}`);
    }
  }

  const userSummary = formatAnswerSummary(q, context.userAnswer);
  lines.push(`Candidate Current Selection: ${userSummary}`);

  const allowAnswerInPrompt = context.revealOfficialAnswer && !spoilerFreeHint;
  if (allowAnswerInPrompt) {
    lines.push(`Official Correct Answer: ${formatCorrectAnswer(q)}`);
    if (q.explanation) {
      lines.push(`Reference Explanation: ${q.explanation}`);
    }
    lines.push('');
    lines.push(
      `MANDATORY SYSTEMATIC EXPLANATION FORMAT (follow these exact 4 sections unless the user asks a very brief follow-up):
### 1. Từ khóa quyết định (Key Clues)
List the exact scenario constraints/keywords in the prompt that dictate the architecture choice.

### 2. Tại sao đáp án ĐÚNG được chọn
Explain clearly why the official correct answer (${formatCorrectAnswer(q)}) satisfies ALL constraints above.

### 3. Phân tích loại trừ từng đáp án SAI (Why NOT the others)
Go through EVERY single incorrect option (${q.options.map((o) => o.id).join(', ')}) one by one: state what that service/concept actually does AND the exact reason it does NOT fit this scenario. Never skip any distractor.

### 4. Bẫy thi & Quy tắc nhớ nhanh (AWS Exam Trap)
Give 1–2 crisp rules of thumb to distinguish the correct service from the closest distractor on the real Pearson VUE exam.`,
    );
  } else {
    lines.push('');
    lines.push(
      'CRITICAL SPOILER RULE: Do NOT reveal the final answer letter(s) or directly state which option is correct. Instead, highlight the key clues in the question, explain what each service mentioned in the options is generally used for, and guide the candidate to eliminate wrong distractors on their own.',
    );
  }

  return lines.join('\n');
}

function mapGeminiHttpError(status: number, bodyText: string): string {
  let detail = '';
  try {
    const parsed = JSON.parse(bodyText) as { error?: { message?: string }; message?: string };
    detail = parsed?.error?.message || parsed?.message || '';
  } catch {
    detail = bodyText.slice(0, 180);
  }

  if (status === 400 || status === 401 || status === 403) {
    return `Gemini API Key không hợp lệ, bị thu hồi hoặc yêu cầu không hợp lệ (HTTP ${status}).${detail ? ` Chi tiết: ${detail}` : ''}`;
  }
  if (status === 429) {
    return `Google Gemini tạm thời vượt hạn mức miễn phí (HTTP 429). Hãy đợi vài giây hoặc chuyển sang Gemini 3.5 Flash-Lite / 3.1 Flash-Lite.${detail ? ` (${detail})` : ''}`;
  }
  if (status === 404) {
    return `Model Gemini bạn chọn không tồn tại hoặc chưa khả dụng với API Key này (HTTP 404). Hãy bấm "Đồng bộ model từ API Key" trong Cài đặt hoặc chọn "gemini-3.5-flash-lite".${detail ? ` (${detail})` : ''}`;
  }
  return `Lỗi từ Google Gemini (HTTP ${status})${detail ? `: ${detail}` : '.'}`;
}

function normalizeModelToken(value: string): string {
  return value
    .replace(/^models\//i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Fetches live generateContent-capable Gemini models available for the given API Key.
 */
export async function fetchAvailableGeminiModels(apiKey: string): Promise<GeminiModelMeta[]> {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    throw new Error('Vui lòng nhập Google Gemini API Key trước khi đồng bộ model.');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
    trimmed,
  )}&pageSize=100`;

  let resp: Response;
  try {
    resp = await fetch(endpoint);
  } catch (err) {
    throw new Error(
      `Không thể tải danh sách model từ Google Gemini (${err instanceof Error ? err.message : 'Network error'}).`,
    );
  }

  const rawText = await resp.text();
  if (!resp.ok) {
    throw new Error(mapGeminiHttpError(resp.status, rawText));
  }

  const data = JSON.parse(rawText) as {
    models?: Array<{
      name?: string;
      displayName?: string;
      supportedGenerationMethods?: string[];
    }>;
  };

  return (data.models ?? [])
    .filter((m) => m.name && m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => {
      const id = (m.name ?? '').replace(/^models\//i, '');
      return {
        id,
        label: m.displayName?.trim() || id,
      };
    });
}

/**
 * Resolves a requested curated model slug or display name against live API model IDs.
 */
export function resolveModelSlug(
  requestedModel: string,
  liveModels: GeminiModelMeta[],
): string | null {
  const reqRaw = requestedModel.trim().replace(/^models\//i, '');
  if (!reqRaw || liveModels.length === 0) return null;
  const reqLower = reqRaw.toLowerCase();

  // 1. Exact ID match
  const exact = liveModels.find((m) => m.id.toLowerCase() === reqLower);
  if (exact) return exact.id;

  // 2. Prefix match (e.g., gemini-3.5-flash-lite -> gemini-3.5-flash-lite-preview)
  const prefix = liveModels.find(
    (m) => m.id.toLowerCase().startsWith(reqLower) || reqLower.startsWith(m.id.toLowerCase()),
  );
  if (prefix) return prefix.id;

  // 3. Normalized alphanumeric match against ID or display label
  const normReq = normalizeModelToken(reqRaw);
  if (!normReq) return null;

  const curatedMatch = GEMINI_MODELS.find(
    (c) => normalizeModelToken(c.id) === normReq || normalizeModelToken(c.label) === normReq,
  );
  const candidateTokens = curatedMatch
    ? [normalizeModelToken(curatedMatch.id), normalizeModelToken(curatedMatch.label)]
    : [normReq];

  const normExact = liveModels.find((m) => {
    const idTok = normalizeModelToken(m.id);
    const lblTok = normalizeModelToken(m.label);
    return candidateTokens.some((tok) => idTok === tok || lblTok === tok);
  });
  if (normExact) return normExact.id;

  const normContains = liveModels.find((m) => {
    const idTok = normalizeModelToken(m.id);
    const lblTok = normalizeModelToken(m.label);
    return candidateTokens.some(
      (tok) => idTok.includes(tok) || tok.includes(idTok) || lblTok.includes(tok),
    );
  });
  return normContains ? normContains.id : null;
}

async function postGenerateContent(
  apiKey: string,
  modelId: string,
  payload: Record<string, unknown>,
): Promise<{ status: number; ok: boolean; rawText: string }> {
  const cleanId = modelId.trim().replace(/^models\//i, '');
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    cleanId,
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let resp: Response;
  try {
    resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    throw new Error(
      `Không thể kết nối tới Google Gemini (${err instanceof Error ? err.message : 'Network error'}).`,
    );
  }

  const rawText = await resp.text();
  return { status: resp.status, ok: resp.ok, rawText };
}

export async function sendGeminiChatRequest(
  settings: AiSettings,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  systemPrompt: string,
  options?: { temperature?: number; maxOutputTokens?: number; responseMimeType?: string },
): Promise<string> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Bạn chưa nhập Gemini API Key. Hãy mở Cài đặt (⚙) để dán key miễn phí từ Google AI Studio.');
  }

  const requestedModel = settings.model.trim() || DEFAULT_SETTINGS.model;
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const generationConfig: Record<string, unknown> = {
    temperature: options?.temperature ?? 0.35,
    maxOutputTokens: options?.maxOutputTokens ?? 2048,
  };
  if (options?.responseMimeType) {
    generationConfig.responseMimeType = options.responseMimeType;
  }

  const payload: Record<string, unknown> = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents,
    generationConfig,
  };

  let result = await postGenerateContent(apiKey, requestedModel, payload);

  // If the curated slug returns 404 (e.g. needs a -preview or date suffix), discover live models and retry once
  if (!result.ok && result.status === 404) {
    try {
      const liveModels = await fetchAvailableGeminiModels(apiKey);
      const resolved = resolveModelSlug(requestedModel, liveModels);
      if (resolved && resolved.toLowerCase() !== requestedModel.replace(/^models\//i, '').toLowerCase()) {
        result = await postGenerateContent(apiKey, resolved, payload);
      }
    } catch {
      // Fall through to report the original 404 error clearly
    }
  }

  if (!result.ok) {
    throw new Error(mapGeminiHttpError(result.status, result.rawText));
  }

  const data = JSON.parse(result.rawText) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const reply = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();

  if (!reply) {
    throw new Error('Google Gemini không trả về nội dung văn bản.');
  }
  return reply;
}

export async function testGeminiConnection(settings: AiSettings): Promise<string> {
  return sendGeminiChatRequest(
    settings,
    [{ role: 'user', content: 'Reply with exactly: OK' }],
    'You are a connection check responder. Reply concisely.',
    { temperature: 0, maxOutputTokens: 32 },
  );
}

/**
 * Parses and validates Gemini's JSON response for bilingual translation + systematic option breakdown.
 */
export function parseBilingualTranslationJson(
  rawText: string,
  lang: NativeLanguageCode,
): BilingualQuestionTranslation {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    throw new Error(
      `Gemini trả về JSON dịch không hợp lệ: ${err instanceof Error ? err.message : 'Parse error'}`,
    );
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Dữ liệu dịch từ Gemini không đúng cấu trúc JSON.');
  }

  const obj = parsed as Record<string, unknown>;
  const translatedPrompt =
    typeof obj.translatedPrompt === 'string' ? obj.translatedPrompt.trim() : '';
  if (!translatedPrompt) {
    throw new Error('Dữ liệu dịch từ Gemini bị thiếu trường translatedPrompt.');
  }

  const translatedOptions: Record<string, string> = {};
  if (obj.translatedOptions && typeof obj.translatedOptions === 'object') {
    for (const [k, v] of Object.entries(obj.translatedOptions as Record<string, unknown>)) {
      if (typeof v === 'string') translatedOptions[k.toUpperCase()] = v.trim();
    }
  }

  const translatedMatchingPrompts: Record<string, string> | undefined =
    obj.translatedMatchingPrompts && typeof obj.translatedMatchingPrompts === 'object'
      ? Object.fromEntries(
          Object.entries(obj.translatedMatchingPrompts as Record<string, unknown>).map(
            ([k, v]) => [String(k), String(v ?? '').trim()],
          ),
        )
      : undefined;

  const optionBreakdowns: Record<string, { isCorrect: boolean; reason: string }> = {};
  if (obj.optionBreakdowns && typeof obj.optionBreakdowns === 'object') {
    for (const [k, v] of Object.entries(obj.optionBreakdowns as Record<string, unknown>)) {
      if (v && typeof v === 'object') {
        const vv = v as Record<string, unknown>;
        optionBreakdowns[k.toUpperCase()] = {
          isCorrect: Boolean(vv.isCorrect),
          reason: typeof vv.reason === 'string' ? vv.reason.trim() : '',
        };
      }
    }
  }

  const keyClues = Array.isArray(obj.keyClues)
    ? obj.keyClues.map((c) => String(c).trim()).filter(Boolean)
    : [];

  return {
    language: lang,
    translatedPrompt,
    translatedCaseStudy:
      typeof obj.translatedCaseStudy === 'string' && obj.translatedCaseStudy.trim()
        ? obj.translatedCaseStudy.trim()
        : undefined,
    translatedOptions,
    translatedMatchingPrompts,
    keyClues,
    whyCorrect: typeof obj.whyCorrect === 'string' ? obj.whyCorrect.trim() : '',
    optionBreakdowns,
    examTrap: typeof obj.examTrap === 'string' ? obj.examTrap.trim() : '',
    generatedAt: new Date().toISOString(),
  };
}

export async function translateAndExplainQuestion(
  settings: AiSettings,
  examCode: string,
  examTitle: string,
  question: ExamQuestion,
  lang: NativeLanguageCode,
): Promise<BilingualQuestionTranslation> {
  const langMeta = NATIVE_LANGUAGES.find((l) => l.code === lang) ?? NATIVE_LANGUAGES[0];

  const systemPrompt = `You are a bilingual AWS Certification Expert. Translate the given English AWS exam question into ${langMeta.englishName} (${langMeta.name}) AND produce a systematic option-by-option analysis.

Rules:
1. Keep official AWS service names and core cloud terms in English (e.g., Amazon S3, AWS KMS, Amazon GuardDuty, VPC, IAM Role, Availability Zone) inside the ${langMeta.englishName} translation so the candidate learns the real exam vocabulary.
2. In "optionBreakdowns", cover EVERY single option (${question.options.map((o) => o.id).join(', ')}) systematically: explain why the correct option(s) satisfy all scenario constraints and why each incorrect option is eliminated.
3. Return ONLY valid JSON matching the exact schema requested.`;

  const payloadLines = [
    `Exam: ${examCode} — ${examTitle}`,
    `Question #${question.number} (${question.type}) | Domain: ${question.domain}`,
    question.caseStudy
      ? `Case Study (${question.caseStudy.title}): ${question.caseStudy.content}`
      : '',
    `Prompt: ${question.prompt}`,
    'Options:',
    ...question.options.map((o) => `${o.id}. ${o.text}`),
    ...(question.matchingPrompts
      ? ['Matching Prompts:', ...question.matchingPrompts.map((m) => `${m.id}. ${m.text}`)]
      : []),
    `Official Correct Answer: ${formatCorrectAnswer(question)}`,
    question.explanation ? `Reference Note: ${question.explanation}` : '',
    '',
    'Output JSON schema:',
    JSON.stringify({
      translatedPrompt: '...',
      ...(question.caseStudy ? { translatedCaseStudy: '...' } : {}),
      translatedOptions: Object.fromEntries(question.options.map((o) => [o.id, '...'])),
      ...(question.matchingPrompts
        ? {
            translatedMatchingPrompts: Object.fromEntries(
              question.matchingPrompts.map((m) => [m.id, '...']),
            ),
          }
        : {}),
      keyClues: ['Keyword/constraint 1', 'Keyword/constraint 2'],
      whyCorrect: 'Concise summary of why the official answer fits best',
      optionBreakdowns: Object.fromEntries(
        question.options.map((o) => [
          o.id,
          { isCorrect: false, reason: 'Systematic reason why this option is chosen or eliminated' },
        ]),
      ),
      examTrap: 'Key distinction / trap to remember for the real AWS exam',
    }),
  ].filter(Boolean);

  const rawReply = await sendGeminiChatRequest(
    settings,
    [{ role: 'user', content: payloadLines.join('\n') }],
    systemPrompt,
    { temperature: 0.2, maxOutputTokens: 2400, responseMimeType: 'application/json' },
  );

  return parseBilingualTranslationJson(rawReply, lang);
}
