import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  AiChatMessage,
  AiProviderId,
  AiQuestionContext,
  AiSettings,
} from '../types/ai';
import {
  AI_PROVIDERS,
  buildQuestionSystemPrompt,
  clearAiApiKey,
  loadAiSettings,
  saveAiSettings,
  sendAiChatRequest,
  testAiConnection,
} from '../utils/aiClient';

export interface AiAutoPromptRequest {
  id: string;
  text: string;
  spoilerFree?: boolean;
}

interface AiTutorSidebarProps {
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  questionContext: AiQuestionContext | null;
  autoPrompt?: AiAutoPromptRequest | null;
  onConsumeAutoPrompt?: () => void;
}

/**
 * Lightweight markdown formatter for bold, inline code, code blocks, and bullet lists.
 */
function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-[#16191F]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="px-1 py-0.5 rounded bg-slate-200/80 text-[#0F172A] font-mono text-[11px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function renderMessageContent(content: string): React.ReactNode {
  const segments = content.split(/(```[\s\S]*?```)/g);
  return (
    <div className="space-y-2 text-xs sm:text-[13px] leading-relaxed text-slate-800">
      {segments.map((seg, sIdx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '');
          return (
            <pre
              key={sIdx}
              className="bg-slate-900 text-slate-100 rounded-md p-2.5 overflow-x-auto font-mono text-[11px]"
            >
              <code>{inner.trim()}</code>
            </pre>
          );
        }

        const lines = seg.split('\n');
        return (
          <div key={sIdx} className="space-y-1">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={lIdx} className="h-1" />;
              const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
              if (bulletMatch) {
                return (
                  <div key={lIdx} className="flex items-start gap-1.5 pl-1">
                    <span className="text-[#FF9900] font-bold mt-0.5">•</span>
                    <span className="flex-1">{renderInlineMarkdown(bulletMatch[1])}</span>
                  </div>
                );
              }
              const numMatch = trimmed.match(/^(\d+\.)\s+(.+)$/);
              if (numMatch) {
                return (
                  <div key={lIdx} className="flex items-start gap-1.5 pl-1">
                    <span className="font-bold text-[#0073BB] shrink-0">{numMatch[1]}</span>
                    <span className="flex-1">{renderInlineMarkdown(numMatch[2])}</span>
                  </div>
                );
              }
              return <p key={lIdx}>{renderInlineMarkdown(trimmed)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

export const AiTutorSidebar: React.FC<AiTutorSidebarProps> = ({
  isOpen,
  onToggleOpen,
  questionContext,
  autoPrompt,
  onConsumeAutoPrompt,
}) => {
  const [settings, setSettings] = useState<AiSettings>(() => loadAiSettings());
  const [draftSettings, setDraftSettings] = useState<AiSettings>(() => loadAiSettings());
  const [showSettings, setShowSettings] = useState<boolean>(() => !loadAiSettings().apiKey.trim());
  const [showApiKey, setShowApiKey] = useState(false);

  const [testingConn, setTestingConn] = useState(false);
  const [connStatus, setConnStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [attachContext, setAttachContext] = useState(true);
  const [strictUnlocked, setStrictUnlocked] = useState(false);

  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const lastAutoPromptIdRef = useRef<string | null>(null);

  const hasApiKey = Boolean(settings.apiKey.trim());
  const providerMeta = useMemo(
    () => AI_PROVIDERS.find((p) => p.id === draftSettings.provider) ?? AI_PROVIDERS[0],
    [draftSettings.provider],
  );
  const activeProviderMeta = useMemo(
    () => AI_PROVIDERS.find((p) => p.id === settings.provider) ?? AI_PROVIDERS[0],
    [settings.provider],
  );

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, isOpen]);

  // Reset strict unlock if switching into a new strict exam session
  useEffect(() => {
    if (!questionContext?.isStrictExam) {
      setStrictUnlocked(false);
    }
  }, [questionContext?.examCode, questionContext?.isStrictExam]);

  const handleSelectProvider = (providerId: AiProviderId) => {
    const meta = AI_PROVIDERS.find((p) => p.id === providerId) ?? AI_PROVIDERS[0];
    setDraftSettings((prev) => ({
      ...prev,
      provider: providerId,
      model: meta.defaultModel,
    }));
    setConnStatus(null);
  };

  const handleSaveSettings = () => {
    const cleaned: AiSettings = {
      ...draftSettings,
      apiKey: draftSettings.apiKey.trim(),
      model: draftSettings.model.trim() || providerMeta.defaultModel,
      customBaseUrl: draftSettings.customBaseUrl?.trim() ?? '',
    };
    saveAiSettings(cleaned);
    setSettings(cleaned);
    setConnStatus({
      type: 'success',
      text: 'Đã lưu cấu hình BYOK API Key vào trình duyệt!',
    });
    if (cleaned.apiKey) {
      setTimeout(() => setShowSettings(false), 600);
    }
  };

  const handleTestConnection = async () => {
    setTestingConn(true);
    setConnStatus(null);
    try {
      const reply = await testAiConnection(draftSettings);
      saveAiSettings(draftSettings);
      setSettings(draftSettings);
      setConnStatus({
        type: 'success',
        text: `Kết nối thành công! (${draftSettings.model} phản hồi: "${reply.slice(0, 40)}")`,
      });
    } catch (err) {
      setConnStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Kiểm tra kết nối thất bại.',
      });
    } finally {
      setTestingConn(false);
    }
  };

  const handleClearKey = () => {
    const cleared = clearAiApiKey();
    setSettings(cleared);
    setDraftSettings(cleared);
    setConnStatus({ type: 'success', text: 'Đã xóa API Key khỏi trình duyệt.' });
  };

  const sendMessage = async (rawPrompt: string, forceSpoilerFree?: boolean) => {
    const text = rawPrompt.trim();
    if (!text || sending) return;

    if (!settings.apiKey.trim()) {
      setShowSettings(true);
      setChatError('Vui lòng nhập API Key của bạn trước khi chat với AI.');
      return;
    }

    const userMsg: AiChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputText('');
    setChatError(null);
    setSending(true);

    try {
      const activeCtx = attachContext ? questionContext : null;
      const spoilerFree =
        forceSpoilerFree === true ||
        Boolean(activeCtx?.isStrictExam && !strictUnlocked && !activeCtx.revealOfficialAnswer);

      const sysPrompt = buildQuestionSystemPrompt(activeCtx, settings.language, spoilerFree);
      const replyText = await sendAiChatRequest(
        settings,
        nextHistory.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        sysPrompt,
      );

      const botMsg: AiChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: replyText,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi gọi AI.');
    } finally {
      setSending(false);
    }
  };

  // Handle autoPrompt triggered from ScoreReport "Hỏi AI" button
  useEffect(() => {
    if (!autoPrompt || autoPrompt.id === lastAutoPromptIdRef.current) return;
    lastAutoPromptIdRef.current = autoPrompt.id;
    if (!hasApiKey) {
      setShowSettings(true);
      onConsumeAutoPrompt?.();
      return;
    }
    setShowSettings(false);
    setAttachContext(true);
    void sendMessage(autoPrompt.text, autoPrompt.spoilerFree);
    onConsumeAutoPrompt?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPrompt]);

  const handleCopyMessage = async (msg: AiChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const quickChips =
    attachContext && questionContext
      ? [
          {
            label: 'Giải thích chi tiết & bẫy thi',
            prompt:
              'Giải thích chi tiết tại sao đáp án đúng lại đúng, phân tích các đáp án nhiễu còn lại và nêu bẫy thi thường gặp trong câu này.',
            spoilerFree: false,
          },
          {
            label: 'So sánh các dịch vụ trong câu',
            prompt:
              'Hãy lập bảng hoặc gạch đầu dòng so sánh nhanh sự khác biệt giữa các dịch vụ/khái niệm AWS xuất hiện trong 4-5 đáp án của câu này.',
            spoilerFree: false,
          },
          {
            label: 'Gợi ý (không lộ đáp án)',
            prompt:
              'Đừng nói đáp án đúng là chữ cái nào. Hãy cho tôi gợi ý về từ khóa quan trọng trong đề bài và cách loại trừ các phương án sai.',
            spoilerFree: true,
          },
          {
            label: 'Tạo 1 câu tương tự để luyện',
            prompt:
              'Hãy tạo thêm 1 câu hỏi trắc nghiệm mới (4 đáp án A-D + đáp án đúng + giải thích ngắn) kiểm tra cùng khái niệm AWS của câu này.',
            spoilerFree: false,
          },
        ]
      : [
          {
            label: 'Lộ trình ôn thi CLF-C02 / AIF-C01',
            prompt:
              'Cho tôi checklist ôn tập trọng tâm trong 7 ngày để thi đậu AWS CLF-C02 và AIF-C01 với điểm >= 800.',
            spoilerFree: false,
          },
          {
            label: 'So sánh S3 vs EBS vs EFS',
            prompt:
              'So sánh nhanh Amazon S3, Amazon EBS và Amazon EFS kèm từ khóa nhận diện trong đề thi AWS.',
            spoilerFree: false,
          },
          {
            label: 'Phân biệt GuardDuty, Inspector, Macie',
            prompt:
              'Phân biệt nhanh Amazon GuardDuty, Amazon Inspector, Amazon Macie, AWS WAF và AWS Shield kèm mẹo nhớ khi đi thi.',
            spoilerFree: false,
          },
        ];

  return (
    <>
      {/* Floating Toggle Button (when closed) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => onToggleOpen(true)}
          aria-label="Mở Trợ lý AI BYOK"
          className="no-print fixed bottom-16 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#232F3E] hover:bg-[#161E27] text-white shadow-lg border-2 border-[#FF9900] text-xs sm:text-sm font-bold transition hover:scale-[1.02] cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#FF9900]" />
          <span>Hỏi AI Tutor</span>
          <span
            className={`w-2 h-2 rounded-full ${hasApiKey ? 'bg-emerald-400' : 'bg-amber-400'}`}
            title={hasApiKey ? 'Đã kết nối BYOK API Key' : 'Chưa nhập API Key'}
          />
        </button>
      )}

      {/* Collapsible Right Sidebar */}
      {isOpen && (
        <aside className="no-print fixed top-0 right-0 h-full w-full sm:w-[440px] z-50 bg-white shadow-2xl border-l border-slate-300 flex flex-col">
          {/* Header */}
          <div className="bg-[#232F3E] text-white px-4 py-3 flex items-center justify-between border-b-2 border-[#FF9900] shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#161E27] border border-slate-600 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-[#FF9900]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">AWS AI Study Tutor (BYOK)</div>
                <div className="text-[11px] text-slate-300 truncate">
                  {hasApiKey
                    ? `${activeProviderMeta.name.split(' ')[0]} · ${settings.model}`
                    : 'Chưa cấu hình API Key'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setDraftSettings(settings);
                  setShowSettings((v) => !v);
                }}
                title="Cài đặt BYOK API Key"
                className={`p-1.5 rounded transition cursor-pointer ${
                  showSettings
                    ? 'bg-[#FF9900] text-[#16191F]'
                    : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setChatError(null);
                  }}
                  title="Xóa đoạn chat hiện tại"
                  className="p-1.5 rounded text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleOpen(false)}
                title="Thu gọn sidebar"
                className="p-1.5 rounded text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* BYOK API Key Settings Panel */}
          {showSettings ? (
            <div className="flex-1 overflow-y-auto exam-scroll p-4 space-y-4 bg-slate-50">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                <KeyRound className="w-4 h-4 text-[#0073BB] shrink-0 mt-0.5" />
                <div>
                  <strong>BYOK (Bring Your Own Key):</strong> API Key của bạn chỉ được lưu trong{' '}
                  <code>localStorage</code> của trình duyệt và gọi trực tiếp tới AI Provider — không
                  đi qua máy chủ trung gian.
                </div>
              </div>

              <div className="space-y-3 bg-white border border-slate-200 rounded-lg p-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    1. Chọn Nhà Cung Cấp AI
                  </label>
                  <select
                    value={draftSettings.provider}
                    onChange={(e) => handleSelectProvider(e.target.value as AiProviderId)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0073BB]"
                  >
                    {AI_PROVIDERS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.badge ? `— ${p.badge}` : ''}
                      </option>
                    ))}
                  </select>
                  {providerMeta.helpUrl && (
                    <a
                      href={providerMeta.helpUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0073BB] hover:underline"
                    >
                      <span>Lấy API Key từ {providerMeta.name}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    2. Nhập API Key
                  </label>
                  <div className="relative">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={draftSettings.apiKey}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, apiKey: e.target.value }))
                      }
                      placeholder={providerMeta.keyPlaceholder}
                      className="w-full pl-3 pr-9 py-2 text-xs sm:text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0073BB]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {draftSettings.provider === 'custom' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Base URL (OpenAI-Compatible)
                    </label>
                    <input
                      type="url"
                      value={draftSettings.customBaseUrl ?? ''}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, customBaseUrl: e.target.value }))
                      }
                      placeholder="https://api.example.com/v1"
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0073BB]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">3. Model</label>
                  {providerMeta.models.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {providerMeta.models.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDraftSettings((p) => ({ ...p, model: m }))}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                            draftSettings.model === m
                              ? 'bg-[#232F3E] text-white border-[#232F3E]'
                              : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  )}
                  <input
                    type="text"
                    value={draftSettings.model}
                    onChange={(e) =>
                      setDraftSettings((p) => ({ ...p, model: e.target.value }))
                    }
                    placeholder="Nhập tên model..."
                    className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ngôn ngữ AI trả lời
                  </label>
                  <div className="flex gap-2">
                    {[
                      { id: 'vi' as const, label: 'Tiếng Việt' },
                      { id: 'en' as const, label: 'English' },
                    ].map((lang) => (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() =>
                          setDraftSettings((p) => ({ ...p, language: lang.id }))
                        }
                        className={`flex-1 py-1.5 rounded border text-xs font-semibold cursor-pointer ${
                          draftSettings.language === lang.id
                            ? 'bg-[#0073BB] text-white border-[#0073BB]'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                </div>

                {connStatus && (
                  <div
                    className={`rounded-md p-2.5 text-xs flex items-start gap-2 ${
                      connStatus.type === 'success'
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border border-rose-200 text-rose-900'
                    }`}
                  >
                    {connStatus.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{connStatus.text}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={testingConn || !draftSettings.apiKey.trim()}
                    onClick={handleTestConnection}
                    className="px-3.5 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {testingConn && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Test Kết Nối</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveSettings}
                    className="flex-1 px-4 py-2 rounded-md bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-xs font-extrabold cursor-pointer"
                  >
                    Lưu &amp; Bắt Đầu Chat
                  </button>
                  {draftSettings.apiKey && (
                    <button
                      type="button"
                      onClick={handleClearKey}
                      className="px-3 py-2 rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                    >
                      Xóa Key
                    </button>
                  )}
                </div>
              </div>

              {hasApiKey && (
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="w-full py-2 text-xs font-bold text-[#0073BB] hover:underline cursor-pointer"
                >
                  ← Quay lại khung chat AI
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Attached Question Context Banner */}
              {questionContext && (
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 space-y-2 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block px-1.5 py-0.5 rounded bg-[#232F3E] text-white font-mono text-[10px] font-bold mr-1.5">
                        {questionContext.examCode}
                      </span>
                      <span className="text-xs font-bold text-[#16191F]">
                        Question {questionContext.question.number}
                      </span>
                      <span className="text-[11px] text-slate-500 ml-1.5 truncate">
                        · {questionContext.question.domain}
                      </span>
                    </div>
                    <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={attachContext}
                        onChange={(e) => setAttachContext(e.target.checked)}
                        className="accent-[#0073BB]"
                      />
                      <span>Đính kèm câu này</span>
                    </label>
                  </div>

                  {/* Strict Exam Integrity Guard */}
                  {attachContext &&
                    questionContext.isStrictExam &&
                    !questionContext.revealOfficialAnswer && (
                      <div
                        className={`rounded border px-2.5 py-2 text-[11px] flex items-center justify-between gap-2 ${
                          strictUnlocked
                            ? 'bg-amber-50 border-amber-200 text-amber-900'
                            : 'bg-blue-50 border-blue-200 text-blue-950'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          {strictUnlocked ? (
                            <Unlock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-[#0073BB] shrink-0" />
                          )}
                          <span>
                            {strictUnlocked
                              ? 'Đã mở khóa hỏi đáp tự do (vẫn ẩn đáp án gốc của đề).'
                              : 'Strict Exam Mode: AI chỉ gợi ý khái niệm, không làm lộ đáp án.'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStrictUnlocked((v) => !v)}
                          className="font-bold text-[#0073BB] hover:underline shrink-0 cursor-pointer"
                        >
                          {strictUnlocked ? 'Khóa lại' : 'Mở khóa'}
                        </button>
                      </div>
                    )}
                </div>
              )}

              {/* Quick Prompt Chips */}
              <div className="px-4 py-2 border-b border-slate-200 bg-white flex flex-wrap gap-1.5 shrink-0">
                {quickChips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    disabled={sending}
                    onClick={() => sendMessage(chip.prompt, chip.spoilerFree)}
                    className="px-2.5 py-1 rounded-full border border-slate-300 bg-slate-50 hover:bg-amber-50 hover:border-[#FF9900] text-[11px] font-semibold text-slate-700 transition cursor-pointer disabled:opacity-50"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {/* Chat Messages Feed */}
              <div className="flex-1 overflow-y-auto exam-scroll p-4 space-y-3 bg-[#F8FAFC]">
                {messages.length === 0 ? (
                  <div className="text-center py-8 px-4 space-y-2.5">
                    <div className="w-11 h-11 rounded-full bg-amber-100 text-[#C45500] flex items-center justify-center mx-auto">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-bold text-[#16191F]">
                      Sẵn sàng giải đáp mọi thắc mắc AWS!
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {questionContext
                        ? `Tôi đã đọc sẵn Question ${questionContext.question.number} (${questionContext.examCode}). Bạn có thể bấm các nút gợi ý nhanh ở trên hoặc gõ câu hỏi bất kỳ bên dưới.`
                        : 'Hãy chọn các chủ đề gợi ý nhanh ở trên hoặc hỏi bất kỳ khái niệm/dịch vụ AWS nào bạn muốn ôn tập.'}
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === 'user' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[92%] rounded-lg px-3.5 py-2.5 shadow-2xs ${
                          msg.role === 'user'
                            ? 'bg-[#232F3E] text-white text-xs sm:text-[13px]'
                            : 'bg-white border border-slate-200'
                        }`}
                      >
                        {msg.role === 'user' ? (
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        ) : (
                          renderMessageContent(msg.content)
                        )}
                      </div>
                      {msg.role === 'assistant' && (
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg)}
                          className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-700">Đã copy</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  ))
                )}

                {sending && (
                  <div className="flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 w-fit">
                    <Loader2 className="w-4 h-4 text-[#FF9900] animate-spin" />
                    <span>Đang phân tích câu hỏi...</span>
                  </div>
                )}

                {chatError && (
                  <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-xs text-rose-800 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div>{chatError}</div>
                      <button
                        type="button"
                        onClick={() => setShowSettings(true)}
                        className="font-bold underline cursor-pointer"
                      >
                        Mở Cài đặt API Key
                      </button>
                    </div>
                  </div>
                )}

                <div ref={feedEndRef} />
              </div>

              {/* Input Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(inputText);
                }}
                className="p-3 border-t border-slate-200 bg-white shrink-0 space-y-2"
              >
                <div className="flex items-end gap-2">
                  <textarea
                    rows={2}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void sendMessage(inputText);
                      }
                    }}
                    placeholder={
                      hasApiKey
                        ? 'Hỏi AI về câu này hoặc khái niệm AWS... (Enter để gửi)'
                        : 'Nhập API Key trong Cài đặt (⚙) để bắt đầu...'
                    }
                    className="flex-1 px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[#0073BB]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !inputText.trim()}
                    className="h-10 px-3.5 rounded-lg bg-[#FF9900] hover:bg-[#EC7211] disabled:opacity-40 text-[#16191F] font-bold inline-flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </>
          )}
        </aside>
      )}
    </>
  );
};
