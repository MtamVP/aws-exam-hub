import { AiProviderId, AiQuestionContext, AiSettings } from '../types/ai';
import { formatAnswerSummary, formatCorrectAnswer } from './scoring';

const AI_SETTINGS_KEY = 'aws_sim_ai_settings_v1';

export interface AiProviderMeta {
  id: AiProviderId;
  name: string;
  defaultModel: string;
  models: string[];
  baseUrl?: string;
  keyPlaceholder: string;
  helpUrl?: string;
  badge?: string;
}

export const AI_PROVIDERS: AiProviderMeta[] = [
  {
    id: 'gemini',
    name: 'Google Gemini (AI Studio)',
    defaultModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    keyPlaceholder: 'AIzaSy...',
    helpUrl: 'https://aistudio.google.com/apikey',
    badge: 'Miễn phí tốt nhất',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4o'],
    baseUrl: 'https://api.openai.com/v1',
    keyPlaceholder: 'sk-...',
    helpUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    defaultModel: 'google/gemini-2.5-flash',
    models: [
      'google/gemini-2.5-flash',
      'openai/gpt-4o-mini',
      'anthropic/claude-3.5-haiku',
    ],
    baseUrl: 'https://openrouter.ai/api/v1',
    keyPlaceholder: 'sk-or-v1-...',
    helpUrl: 'https://openrouter.ai/keys',
  },
  {
    id: 'groq',
    name: 'Groq (Ultra-Fast)',
    defaultModel: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    baseUrl: 'https://api.groq.com/openai/v1',
    keyPlaceholder: 'gsk_...',
    helpUrl: 'https://console.groq.com/keys',
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-Compatible',
    defaultModel: 'gpt-4o-mini',
    models: [],
    keyPlaceholder: 'sk-...',
  },
];

const DEFAULT_SETTINGS: AiSettings = {
  provider: 'gemini',
  apiKey: '',
  model: 'gemini-2.5-flash',
  customBaseUrl: '',
  language: 'vi',
};

export function loadAiSettings(): AiSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_SETTINGS;
    const raw = window.localStorage.getItem(AI_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AiSettings>;
    return {
      provider: parsed.provider ?? DEFAULT_SETTINGS.provider,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: typeof parsed.model === 'string' && parsed.model.trim() ? parsed.model : DEFAULT_SETTINGS.model,
      customBaseUrl: typeof parsed.customBaseUrl === 'string' ? parsed.customBaseUrl : '',
      language: parsed.language === 'en' ? 'en' : 'vi',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveAiSettings(settings: AiSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(settings));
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

export function buildQuestionSystemPrompt(
  context: AiQuestionContext | null,
  language: 'vi' | 'en',
  spoilerFreeHint: boolean,
): string {
  const langInstruction =
    language === 'vi'
      ? 'Trả lời bằng Tiếng Việt rõ ràng, súc tích, dễ hiểu; giữ nguyên tên các dịch vụ AWS bằng tiếng Anh (ví dụ: Amazon S3, AWS KMS, Amazon Bedrock).'
      : 'Respond in clear, concise English focused on AWS Certification exam reasoning.';

  const baseRole = `You are an expert AWS Certified Solutions Architect & Certification Instructor helping a candidate prepare for AWS Certification exams. ${langInstruction}`;

  if (!context) {
    return `${baseRole}\n\nNo specific question is attached right now. Answer general AWS concepts, service comparisons, exam strategies, and study roadmap questions clearly.`;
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
    lines.push(
      'Explain clearly why the official answer is correct, why the distractors are incorrect, and highlight the key AWS exam trap to remember.',
    );
  } else {
    lines.push(
      'CRITICAL SPOILER RULE: Do NOT reveal the final answer letter(s) or directly state which option is correct. Instead, give conceptual hints, explain the relevant AWS services, and help the candidate eliminate wrong distractors on their own.',
    );
  }

  return lines.join('\n');
}

function mapHttpError(status: number, bodyText: string, providerName: string): string {
  let detail = '';
  try {
    const parsed = JSON.parse(bodyText) as { error?: { message?: string }; message?: string };
    detail = parsed?.error?.message || parsed?.message || '';
  } catch {
    detail = bodyText.slice(0, 180);
  }

  if (status === 401 || status === 403) {
    return `API Key của ${providerName} không hợp lệ hoặc thiếu quyền truy cập (HTTP ${status}).${detail ? ` Chi tiết: ${detail}` : ''}`;
  }
  if (status === 429) {
    return `${providerName} báo vượt hạn mức / hết quota miễn phí tạm thời (HTTP 429). Hãy đợi vài giây hoặc đổi sang model nhẹ hơn.${detail ? ` (${detail})` : ''}`;
  }
  if (status === 404) {
    return `Model bạn chọn không tồn tại hoặc chưa được hỗ trợ trên ${providerName} (HTTP 404). Hãy kiểm tra lại tên Model.${detail ? ` (${detail})` : ''}`;
  }
  return `Lỗi từ ${providerName} (HTTP ${status})${detail ? `: ${detail}` : '.'}`;
}

export async function sendAiChatRequest(
  settings: AiSettings,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  systemPrompt: string,
): Promise<string> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Bạn chưa nhập API Key. Hãy mở phần Cài đặt (⚙) để dán API Key trước.');
  }

  const providerMeta = AI_PROVIDERS.find((p) => p.id === settings.provider);
  const model = settings.model.trim() || providerMeta?.defaultModel || 'gemini-2.5-flash';

  if (settings.provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    let resp: Response;
    try {
      resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 1600,
          },
        }),
      });
    } catch (err) {
      throw new Error(
        `Không thể kết nối tới Google Gemini (${err instanceof Error ? err.message : 'Network error'}).`,
      );
    }

    const rawText = await resp.text();
    if (!resp.ok) {
      throw new Error(mapHttpError(resp.status, rawText, 'Google Gemini'));
    }

    const data = JSON.parse(rawText) as {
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

  // OpenAI / OpenRouter / Groq / Custom OpenAI-compatible
  const baseUrl = (
    settings.provider === 'custom'
      ? settings.customBaseUrl?.trim()
      : providerMeta?.baseUrl
  )?.replace(/\/+$/, '');

  if (!baseUrl) {
    throw new Error('Vui lòng nhập Base URL hợp lệ cho Custom Provider (ví dụ: https://api.openai.com/v1).');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  };
  if (settings.provider === 'openrouter' && typeof window !== 'undefined') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'AWS Certification Exam Hub';
  }

  let resp: Response;
  try {
    resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
    });
  } catch (err) {
    throw new Error(
      `Lỗi kết nối mạng / CORS tới ${providerMeta?.name ?? 'Provider'}: ${err instanceof Error ? err.message : 'Network error'}.`,
    );
  }

  const rawText = await resp.text();
  if (!resp.ok) {
    throw new Error(mapHttpError(resp.status, rawText, providerMeta?.name ?? 'AI Provider'));
  }

  const data = JSON.parse(rawText) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const reply = data.choices?.[0]?.message?.content?.trim();
  if (!reply) {
    throw new Error('AI Provider trả về phản hồi rỗng.');
  }
  return reply;
}

export async function testAiConnection(settings: AiSettings): Promise<string> {
  return sendAiChatRequest(
    settings,
    [{ role: 'user', content: 'Reply with exactly: OK' }],
    'You are a connection check responder. Reply concisely.',
  );
}
