import {
  FreeQuestionTranslation,
  FreeTranslationEngine,
  NativeLanguageCode,
} from '../types/ai';
import { ExamQuestion } from '../types/exam';

const MT_STRING_CACHE_KEY = 'aws_sim_mt_cache_v1';
const FREE_Q_CACHE_KEY = 'aws_sim_free_qtrans_v1';
const MAX_STRING_CACHE_ENTRIES = 600;
const MAX_QUESTION_CACHE_ENTRIES = 300;

export class TranslationQuotaError extends Error {
  readonly code = 'QUOTA_EXCEEDED';

  constructor(message: string) {
    super(message);
    this.name = 'TranslationQuotaError';
  }
}

interface BrowserTranslatorInstance {
  translate(input: string): Promise<string>;
}

interface BrowserTranslatorStatic {
  availability?(options: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
  create(options: { sourceLanguage: string; targetLanguage: string }): Promise<BrowserTranslatorInstance>;
}

export type CustomChunkTranslator = (
  chunk: string,
  lang: NativeLanguageCode,
) => Promise<{ text: string; engine: FreeTranslationEngine }>;

const translatorCache = new Map<NativeLanguageCode, Promise<BrowserTranslatorInstance | null>>();

const AWS_TERM_PATTERNS: RegExp[] = [
  /\bAmazon [A-Z0-9][A-Za-z0-9-]*(?: (?!In\b|On\b|At\b|For\b|To\b|Of\b|And\b|Or\b|With\b|By\b|From\b|Is\b|Are\b|That\b|This\b|The\b|Which\b|What\b|How\b)[A-Z0-9][A-Za-z0-9-]*){0,3}/g,
  /\bAWS [A-Z0-9][A-Za-z0-9-]*(?: (?!In\b|On\b|At\b|For\b|To\b|Of\b|And\b|Or\b|With\b|By\b|From\b|Is\b|Are\b|That\b|This\b|The\b|Which\b|What\b|How\b)[A-Z0-9][A-Za-z0-9-]*){0,3}/g,
  /\b(?:Multi-AZ|Auto Scaling|Spot Instances?|Reserved Instances?|Savings Plans?|On-Demand|Shared Responsibility Model|Least Privilege|Zero-Shot|Few-Shot|Chain-of-Thought|Fine-Tuning|Guardrails|Embeddings?|Vector Database|Foundation Models?|CapEx|OpEx|IAM|VPC|KMS|S3|EC2|EBS|EFS|RDS|ALB|NLB|CDN|DNS|DDoS|WAF|VPN|SLA|RTO|RPO|RAG|LLM|LLMs|FM|FMs|RLHF|LoRA|BLEU|ROUGE|BERTScore|API|SDK|CLI|JSON|SQL|NoSQL|HIPAA|PCI DSS|GDPR|SOC 2|ISO 27001)\b/g,
];

/**
 * Masks AWS service names and key cloud/AI acronyms so machine translation
 * keeps proper technical nouns intact.
 */
export function protectAwsTerms(text: string): { masked: string; tokens: string[] } {
  const tokens: string[] = [];
  const tokenToIdx = new Map<string, number>();

  const registerToken = (term: string): string => {
    let idx = tokenToIdx.get(term);
    if (idx === undefined) {
      idx = tokens.length;
      tokens.push(term);
      tokenToIdx.set(term, idx);
    }
    return `__AWS${idx}__`;
  };

  let masked = text;
  for (const pattern of AWS_TERM_PATTERNS) {
    masked = masked.replace(pattern, (match) => registerToken(match));
  }

  return { masked, tokens };
}

export interface TextSegment {
  text: string;
  isAwsTerm: boolean;
}

/**
 * Splits text into plain-prose segments and protected AWS service/acronym segments
 * so Chrome Translate can translate surrounding prose while keeping AWS terms verbatim.
 */
export function segmentAwsTerms(text: string): TextSegment[] {
  if (!text) return [];
  const { masked, tokens } = protectAwsTerms(text);
  const parts = masked.split(/(__AWS\d+__)/g);
  const segments: TextSegment[] = [];

  for (const part of parts) {
    if (!part) continue;
    const match = /^__AWS(\d+)__$/.exec(part);
    if (match) {
      segments.push({
        text: tokens[Number(match[1])] ?? part,
        isAwsTerm: true,
      });
    } else {
      segments.push({ text: part, isAwsTerm: false });
    }
  }

  return segments;
}

/**
 * Restores masked AWS service names after machine translation (tolerable to
 * minor case or whitespace shifts introduced by MT engines).
 */
export function restoreAwsTerms(text: string, tokens: string[]): string {
  return text.replace(/__\s*AWS\s*(\d+)\s*__/gi, (match, idxStr: string) => {
    const idx = Number(idxStr);
    return tokens[idx] ?? match;
  });
}

/**
 * Splits long text into sentence-aligned chunks <= maxChars for public MT endpoints.
 */
export function splitIntoChunks(text: string, maxChars = 420): string[] {
  const normalized = text.trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  const sentences = normalized.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = '';

  const pushOversized = (longText: string) => {
    const words = longText.split(/\s+/);
    let buf = '';
    for (const word of words) {
      if (!buf) {
        if (word.length > maxChars) {
          for (let i = 0; i < word.length; i += maxChars) {
            chunks.push(word.slice(i, i + maxChars));
          }
        } else {
          buf = word;
        }
      } else if (buf.length + 1 + word.length <= maxChars) {
        buf += ` ${word}`;
      } else {
        chunks.push(buf);
        buf = word;
      }
    }
    if (buf) chunks.push(buf);
  };

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      pushOversized(sentence);
      continue;
    }

    if (!current) {
      current = sentence;
    } else if (current.length + 1 + sentence.length <= maxChars) {
      current += ` ${sentence}`;
    } else {
      chunks.push(current);
      current = sentence;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

export function isLikelyVietnamese(text: string): boolean {
  return /[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i.test(
    text,
  );
}

export function getFreeTranslationCacheKey(
  examId: string,
  questionNumber: number,
  lang: NativeLanguageCode,
): string {
  return `${examId}::q${questionNumber}::${lang}`;
}

function hashText(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}

function loadStringCache(): Record<string, string> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(MT_STRING_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveStringCacheEntry(cacheKey: string, value: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const cache = loadStringCache();
    delete cache[cacheKey];
    cache[cacheKey] = value;

    const keys = Object.keys(cache);
    if (keys.length > MAX_STRING_CACHE_ENTRIES) {
      for (const oldKey of keys.slice(0, keys.length - MAX_STRING_CACHE_ENTRIES)) {
        delete cache[oldKey];
      }
    }
    window.localStorage.setItem(MT_STRING_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage quota errors
  }
}

export function loadFreeQuestionCache(): Record<string, FreeQuestionTranslation> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(FREE_Q_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, FreeQuestionTranslation>) : {};
  } catch {
    return {};
  }
}

export function saveFreeQuestionCache(
  key: string,
  translation: FreeQuestionTranslation,
): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const cache = loadFreeQuestionCache();
    delete cache[key];
    cache[key] = translation;

    const keys = Object.keys(cache);
    if (keys.length > MAX_QUESTION_CACHE_ENTRIES) {
      for (const oldKey of keys.slice(0, keys.length - MAX_QUESTION_CACHE_ENTRIES)) {
        delete cache[oldKey];
      }
    }
    window.localStorage.setItem(FREE_Q_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage quota errors
  }
}

function getBrowserTranslatorStatic(): BrowserTranslatorStatic | null {
  if (typeof window === 'undefined' || !('Translator' in window)) return null;
  const candidate = (window as unknown as { Translator?: BrowserTranslatorStatic }).Translator;
  return candidate && typeof candidate.create === 'function' ? candidate : null;
}

export function isBrowserTranslatorSupported(): boolean {
  return getBrowserTranslatorStatic() !== null;
}

async function getBrowserTranslator(
  targetLang: NativeLanguageCode,
): Promise<BrowserTranslatorInstance | null> {
  const api = getBrowserTranslatorStatic();
  if (!api) return null;

  const cachedPromise = translatorCache.get(targetLang);
  if (cachedPromise) return cachedPromise;

  const creationPromise = (async (): Promise<BrowserTranslatorInstance | null> => {
    try {
      if (typeof api.availability === 'function') {
        const status = await api.availability({
          sourceLanguage: 'en',
          targetLanguage: targetLang,
        });
        if (status !== 'available' && status !== 'downloadable') {
          return null;
        }
      }
      return await api.create({
        sourceLanguage: 'en',
        targetLanguage: targetLang,
      });
    } catch {
      return null;
    }
  })();

  translatorCache.set(targetLang, creationPromise);
  return creationPromise;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

export async function translateViaMyMemory(
  chunk: string,
  targetLang: NativeLanguageCode,
): Promise<string> {
  const mtLang = targetLang === 'zh' ? 'zh-CN' : targetLang;
  const endpoint = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    chunk,
  )}&langpair=en|${encodeURIComponent(mtLang)}`;

  let resp: Response;
  try {
    resp = await fetch(endpoint);
  } catch (err) {
    throw new Error(
      `Không thể kết nối dịch máy miễn phí (${err instanceof Error ? err.message : 'Network error'}).`,
    );
  }

  let data: {
    responseData?: { translatedText?: string };
    quotaFinished?: boolean;
    responseStatus?: number;
    responseDetails?: string;
  };

  try {
    data = (await resp.json()) as typeof data;
  } catch {
    if (resp.status === 429) {
      throw new TranslationQuotaError('Dịch vụ dịch miễn phí tạm đạt giới hạn lượt trong ngày.');
    }
    throw new Error(`Dịch vụ dịch miễn phí trả về lỗi (HTTP ${resp.status}).`);
  }

  if (
    resp.status === 429 ||
    data.quotaFinished === true ||
    data.responseStatus === 429
  ) {
    throw new TranslationQuotaError(
      data.responseDetails || 'Dịch vụ dịch miễn phí MyMemory tạm hết hạn mức hôm nay.',
    );
  }

  if (!resp.ok || (data.responseStatus && data.responseStatus !== 200)) {
    throw new Error(
      data.responseDetails || `Dịch máy miễn phí lỗi (HTTP ${data.responseStatus ?? resp.status}).`,
    );
  }

  const translated = data.responseData?.translatedText?.trim();
  if (!translated) {
    throw new Error('Dịch máy miễn phí không trả về văn bản.');
  }

  return decodeHtmlEntities(translated);
}

/**
 * Translates an arbitrary English string using Tier 0 (localStorage cache),
 * Tier 1 (Chrome/Edge offline Translator), and Tier 2 (MyMemory public REST API),
 * while preserving AWS service names and technical acronyms.
 */
export async function translateTextFree(
  text: string,
  targetLang: NativeLanguageCode,
  customTranslator?: CustomChunkTranslator,
): Promise<{ text: string; engine: FreeTranslationEngine }> {
  const trimmed = text.trim();
  if (!trimmed) return { text: '', engine: 'cached' };

  const cacheKey = `${targetLang}:${hashText(trimmed)}`;
  if (!customTranslator) {
    const cachedMap = loadStringCache();
    if (cachedMap[cacheKey]) {
      return { text: cachedMap[cacheKey], engine: 'cached' };
    }
  }

  const { masked, tokens } = protectAwsTerms(trimmed);
  const chunks = splitIntoChunks(masked, 420);

  let usedEngine: FreeTranslationEngine = 'cached';
  const translatedChunks: string[] = [];

  for (const chunk of chunks) {
    if (customTranslator) {
      const res = await customTranslator(chunk, targetLang);
      usedEngine = res.engine;
      translatedChunks.push(res.text);
      continue;
    }

    const browserTranslator = await getBrowserTranslator(targetLang);
    if (browserTranslator) {
      try {
        const localOut = await browserTranslator.translate(chunk);
        if (localOut && localOut.trim()) {
          usedEngine = 'browser-offline';
          translatedChunks.push(localOut.trim());
          continue;
        }
      } catch {
        // Fallback to MyMemory if browser offline translation throws
      }
    }

    const mtOut = await translateViaMyMemory(chunk, targetLang);
    usedEngine = 'mymemory-free';
    translatedChunks.push(mtOut);
  }

  const restored = restoreAwsTerms(translatedChunks.join(' '), tokens).trim();
  if (!customTranslator && restored) {
    saveStringCacheEntry(cacheKey, restored);
  }

  return { text: restored, engine: usedEngine };
}

function pickPrimaryEngine(engines: FreeTranslationEngine[]): FreeTranslationEngine {
  if (engines.includes('browser-offline')) return 'browser-offline';
  if (engines.includes('mymemory-free')) return 'mymemory-free';
  return 'cached';
}

/**
 * Translates any ExamQuestion (built-in or newly uploaded PDF/JSON) into the
 * candidate's native language with zero AI tokens or API keys.
 */
export async function translateQuestionFree(
  q: ExamQuestion,
  targetLang: NativeLanguageCode,
  customTranslator?: CustomChunkTranslator,
): Promise<FreeQuestionTranslation> {
  const engines: FreeTranslationEngine[] = [];

  const promptRes = await translateTextFree(q.prompt, targetLang, customTranslator);
  engines.push(promptRes.engine);

  let translatedCaseStudy: string | undefined;
  if (q.caseStudy?.content?.trim()) {
    const csRes = await translateTextFree(q.caseStudy.content, targetLang, customTranslator);
    engines.push(csRes.engine);
    translatedCaseStudy = csRes.text;
  }

  const translatedOptions: Record<string, string> = {};
  for (const opt of q.options) {
    const optRes = await translateTextFree(opt.text, targetLang, customTranslator);
    engines.push(optRes.engine);
    translatedOptions[opt.id] = optRes.text;
  }

  let translatedMatchingPrompts: Record<string, string> | undefined;
  if (q.type === 'matching' && q.matchingPrompts && q.matchingPrompts.length > 0) {
    translatedMatchingPrompts = {};
    for (const mp of q.matchingPrompts) {
      const mpRes = await translateTextFree(mp.text, targetLang, customTranslator);
      engines.push(mpRes.engine);
      translatedMatchingPrompts[mp.id] = mpRes.text;
    }
  }

  let translatedExplanation: string | undefined;
  if (q.explanation?.trim()) {
    if (targetLang === 'vi' && isLikelyVietnamese(q.explanation)) {
      translatedExplanation = q.explanation;
    } else {
      const expRes = await translateTextFree(q.explanation, targetLang, customTranslator);
      engines.push(expRes.engine);
      translatedExplanation = expRes.text;
    }
  }

  return {
    language: targetLang,
    engine: pickPrimaryEngine(engines),
    translatedPrompt: promptRes.text,
    ...(translatedCaseStudy ? { translatedCaseStudy } : {}),
    translatedOptions,
    ...(translatedMatchingPrompts ? { translatedMatchingPrompts } : {}),
    ...(translatedExplanation ? { translatedExplanation } : {}),
    generatedAt: new Date().toISOString(),
  };
}
