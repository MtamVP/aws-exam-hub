import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  Send,
  Settings,
  ShieldAlert,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  AiChatMessage,
  AiQuestionContext,
  AiSettings,
  NativeLanguageCode,
} from '../types/ai';
import {
  GEMINI_MODELS,
  GeminiModelMeta,
  NATIVE_LANGUAGES,
  buildQuestionSystemPrompt,
  clearAiApiKey,
  fetchAvailableGeminiModels,
  loadAiSettings,
  saveAiSettings,
  sendGeminiChatRequest,
  testGeminiConnection,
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
  settingsOpenSignal?: number;
  externalSettings?: AiSettings;
  onSettingsChange?: (next: AiSettings) => void;
}

/**
 * Authentic Google Gemini 4-point sparkle SVG with blue-violet-coral gradient.
 */
export const GeminiSparkleIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => {
  const gradId = useId();
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="50%" stopColor="#8E75FF" />
          <stop offset="100%" stopColor="#D96570" />
        </linearGradient>
      </defs>
      <path
        d="M12 2C12.4 7.1 16.9 11.6 22 12C16.9 12.4 12.4 16.9 12 22C11.6 16.9 7.1 12.4 2 12C7.1 11.6 11.6 7.1 12 2Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
};

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#1F1F1F]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-[#F0F4F9] text-[#0B57D0] font-mono text-[11px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function renderGeminiMessage(content: string): React.ReactNode {
  const segments = content.split(/(```[\s\S]*?```)/g);
  return (
    <div className="space-y-2.5 text-[13px] leading-relaxed text-[#1F1F1F]">
      {segments.map((seg, sIdx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '');
          return (
            <pre
              key={sIdx}
              className="bg-[#1E1F20] text-[#E3E3E3] rounded-xl p-3 overflow-x-auto font-mono text-[11px]"
            >
              <code>{inner.trim()}</code>
            </pre>
          );
        }

        const lines = seg.split('\n');
        return (
          <div key={sIdx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={lIdx} className="h-1" />;

              const headingMatch = trimmed.match(/^#{2,4}\s+(.+)$/);
              if (headingMatch) {
                return (
                  <h4
                    key={lIdx}
                    className="pt-1.5 font-bold text-[13px] text-[#0B57D0] border-b border-[#E8EEF7] pb-0.5"
                  >
                    {renderInlineMarkdown(headingMatch[1])}
                  </h4>
                );
              }

              const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
              if (bulletMatch) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="text-[#4285F4] font-bold mt-0.5">•</span>
                    <span className="flex-1">{renderInlineMarkdown(bulletMatch[1])}</span>
                  </div>
                );
              }

              const numMatch = trimmed.match(/^(\d+\.)\s+(.+)$/);
              if (numMatch) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="font-bold text-[#0B57D0] shrink-0">{numMatch[1]}</span>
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
  settingsOpenSignal,
  externalSettings,
  onSettingsChange,
}) => {
  const [settings, setSettings] = useState<AiSettings>(() => loadAiSettings());
  const [draftSettings, setDraftSettings] = useState<AiSettings>(() => loadAiSettings());
  const [showSettings, setShowSettings] = useState<boolean>(() => !loadAiSettings().apiKey.trim());
  const [showApiKey, setShowApiKey] = useState(false);

  const [testingConn, setTestingConn] = useState(false);
  const [syncingModels, setSyncingModels] = useState(false);
  const [liveModels, setLiveModels] = useState<GeminiModelMeta[]>([]);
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
  const availableModelOptions = useMemo(() => {
    const seen = new Set(GEMINI_MODELS.map((m) => m.id));
    const extras = liveModels
      .filter((m) => !seen.has(m.id))
      .map((m) => ({ ...m, badge: 'Từ API Key' }));
    return [...GEMINI_MODELS, ...extras];
  }, [liveModels]);

  const activeModelMeta = useMemo(
    () => availableModelOptions.find((m) => m.id === settings.model),
    [availableModelOptions, settings.model],
  );

  // Sync when settings are changed externally (e.g. native language switcher in ScoreReport)
  useEffect(() => {
    if (externalSettings) {
      setSettings(externalSettings);
      setDraftSettings(externalSettings);
    }
  }, [externalSettings]);

  // Open Gemini Settings panel when triggered externally (e.g. clicking Translate without API key)
  useEffect(() => {
    if (settingsOpenSignal && settingsOpenSignal > 0) {
      setDraftSettings(settings);
      setShowSettings(true);
    }
  }, [settingsOpenSignal, settings]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, isOpen]);

  useEffect(() => {
    if (!questionContext?.isStrictExam) {
      setStrictUnlocked(false);
    }
  }, [questionContext?.examCode, questionContext?.isStrictExam]);

  const handleSaveSettings = () => {
    const cleaned: AiSettings = {
      apiKey: draftSettings.apiKey.trim(),
      model: draftSettings.model.trim() || 'gemini-3.5-flash-lite',
      nativeLanguage: draftSettings.nativeLanguage,
    };
    saveAiSettings(cleaned);
    setSettings(cleaned);
    onSettingsChange?.(cleaned);
    setConnStatus({
      type: 'success',
      text: 'Đã lưu Gemini API Key vào trình duyệt!',
    });
    if (cleaned.apiKey) {
      setTimeout(() => setShowSettings(false), 500);
    }
  };

  const handleSyncModels = async () => {
    setSyncingModels(true);
    setConnStatus(null);
    try {
      const fetched = await fetchAvailableGeminiModels(draftSettings.apiKey);
      setLiveModels(fetched);
      setConnStatus({
        type: 'success',
        text: `Đã đồng bộ ${fetched.length} model khả dụng từ Google Gemini API Key của bạn.`,
      });
    } catch (err) {
      setConnStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể đồng bộ danh sách model từ API Key.',
      });
    } finally {
      setSyncingModels(false);
    }
  };

  const handleTestConnection = async () => {
    setTestingConn(true);
    setConnStatus(null);
    try {
      const reply = await testGeminiConnection(draftSettings);
      saveAiSettings(draftSettings);
      setSettings(draftSettings);
      onSettingsChange?.(draftSettings);
      setConnStatus({
        type: 'success',
        text: `Kết nối Gemini thành công! (${draftSettings.model} phản hồi: "${reply.slice(0, 30)}")`,
      });
    } catch (err) {
      setConnStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Kiểm tra kết nối Gemini thất bại.',
      });
    } finally {
      setTestingConn(false);
    }
  };

  const handleClearKey = () => {
    const cleared = clearAiApiKey();
    setSettings(cleared);
    setDraftSettings(cleared);
    onSettingsChange?.(cleared);
    setConnStatus({ type: 'success', text: 'Đã xóa Gemini API Key khỏi trình duyệt.' });
  };

  const sendMessage = async (rawPrompt: string, forceSpoilerFree?: boolean) => {
    const text = rawPrompt.trim();
    if (!text || sending) return;

    if (!settings.apiKey.trim()) {
      setShowSettings(true);
      setChatError('Vui lòng nhập Google Gemini API Key của bạn trước khi hỏi.');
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

      const sysPrompt = buildQuestionSystemPrompt(
        activeCtx,
        settings.nativeLanguage,
        spoilerFree,
      );
      const replyText = await sendGeminiChatRequest(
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
      setChatError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi gọi Google Gemini.');
    } finally {
      setSending(false);
    }
  };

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
            label: 'Phân tích hệ thống từng đáp án A/B/C/D',
            desc: 'Giải thích tại sao chọn đáp án đúng và tại sao từng đáp án kia sai',
            prompt:
              'Hãy phân tích có hệ thống câu hỏi này theo 4 mục: (1) Từ khóa quyết định, (2) Tại sao đáp án đúng được chọn, (3) Giải thích rõ tại sao từng đáp án sai còn lại bị loại, (4) Bẫy thi cần nhớ.',
            spoilerFree: false,
          },
          {
            label: 'So sánh các dịch vụ AWS trong câu',
            desc: 'Tạo bảng phân biệt nhanh để không nhầm khi đi thi',
            prompt:
              'Lập bảng hoặc gạch đầu dòng phân biệt rõ vai trò của tất cả các dịch vụ AWS xuất hiện trong các lựa chọn của câu hỏi này.',
            spoilerFree: false,
          },
          {
            label: 'Gợi ý tư duy (không lộ đáp án)',
            desc: 'Chỉ gợi ý từ khóa & cách tự loại trừ',
            prompt:
              'Không tiết lộ chữ cái đáp án đúng. Hãy gợi ý cho tôi các từ khóa quyết định trong đề và chức năng chính của từng dịch vụ để tôi tự loại trừ.',
            spoilerFree: true,
          },
          {
            label: 'Tạo 1 câu luyện thêm cùng chủ đề',
            desc: 'Thực hành ngay khái niệm tương tự',
            prompt:
              'Tạo thêm 1 câu hỏi trắc nghiệm mới chuẩn Pearson VUE (tiếng Anh, 4 lựa chọn A-D) kiểm tra cùng khái niệm AWS, kèm phần giải thích có hệ thống tại sao chọn đáp án đúng và loại từng đáp án sai.',
            spoilerFree: false,
          },
        ]
      : [
          {
            label: 'Lộ trình ôn thi CLF-C02 / AIF-C01',
            desc: 'Checklist trọng tâm & phân bổ thời gian',
            prompt:
              'Cho tôi lộ trình ôn tập trọng tâm trong 7 ngày để đạt >= 800 điểm AWS CLF-C02 và AIF-C01.',
            spoilerFree: false,
          },
          {
            label: 'Phân biệt S3 vs EBS vs EFS',
            desc: 'Bảng so sánh Storage hay ra thi nhất',
            prompt:
              'So sánh chi tiết Amazon S3, Amazon EBS và Amazon EFS kèm từ khóa nhận diện trong đề thi AWS.',
            spoilerFree: false,
          },
          {
            label: 'GuardDuty vs Inspector vs Macie',
            desc: 'Tránh bẫy nhóm dịch vụ bảo mật AWS',
            prompt:
              'Phân biệt có hệ thống Amazon GuardDuty, Amazon Inspector, Amazon Macie, AWS Security Hub và AWS WAF kèm ví dụ tình huống dễ nhầm.',
            spoilerFree: false,
          },
        ];

  return (
    <>
      {/* Floating Google Gemini Pill Toggle (when closed) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => onToggleOpen(true)}
          aria-label="Mở Gemini AI Tutor"
          className="no-print fixed bottom-16 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-[#F8FAFD] text-[#1F1F1F] shadow-lg border border-slate-200 text-xs sm:text-sm font-semibold transition hover:shadow-xl hover:scale-[1.02] cursor-pointer"
        >
          <GeminiSparkleIcon className="w-5 h-5" />
          <span className="bg-gradient-to-r from-[#4285F4] via-[#8E75FF] to-[#D96570] bg-clip-text text-transparent font-bold">
            Gemini
          </span>
          <span className="text-xs text-slate-600 font-medium hidden sm:inline">AWS Tutor</span>
          <span
            className={`w-2 h-2 rounded-full ${hasApiKey ? 'bg-emerald-500' : 'bg-amber-400'}`}
            title={hasApiKey ? 'Gemini API Key đã sẵn sàng' : 'Chưa nhập Gemini API Key'}
          />
        </button>
      )}

      {/* Google Gemini Slide-Over Sidebar */}
      {isOpen && (
        <aside className="no-print fixed top-0 right-0 h-full w-full sm:w-[460px] z-50 bg-white shadow-2xl border-l border-slate-200 flex flex-col">
          {/* Clean Light Gemini Top Bar */}
          <div className="bg-white px-4 py-3 flex items-center justify-between border-b border-slate-200 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#F0F4F9] flex items-center justify-center shrink-0">
                <GeminiSparkleIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-semibold tracking-tight text-[#1F1F1F]">
                    Gemini
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#F0F4F9] text-[#444746] text-[10px] font-semibold">
                    AWS Tutor
                  </span>
                </div>
                <div className="text-[11px] text-[#5E5E5E] truncate">
                  {hasApiKey
                    ? activeModelMeta?.label ?? settings.model
                    : 'Chưa kết nối Gemini API Key'}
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
                title="Cài đặt Gemini API Key"
                className={`p-2 rounded-full transition cursor-pointer ${
                  showSettings
                    ? 'bg-[#E8F0FE] text-[#0B57D0]'
                    : 'text-[#444746] hover:bg-[#F0F4F9]'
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
                  title="Cuộc trò chuyện mới"
                  className="p-2 rounded-full text-[#444746] hover:bg-[#F0F4F9] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleOpen(false)}
                title="Đóng Gemini"
                className="p-2 rounded-full text-[#444746] hover:bg-[#F0F4F9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Gemini BYOK Settings Panel */}
          {showSettings ? (
            <div className="flex-1 overflow-y-auto exam-scroll p-5 space-y-4 bg-[#F8FAFD]">
              <div className="bg-[#E8F0FE] border border-[#D2E3FC] rounded-2xl p-3.5 text-xs text-[#1F1F1F] leading-relaxed flex items-start gap-2.5">
                <KeyRound className="w-4 h-4 text-[#0B57D0] shrink-0 mt-0.5" />
                <div>
                  <strong>Google Gemini BYOK:</strong> Dán Gemini API Key của riêng bạn (có gói miễn
                  phí trên Google AI Studio). Key chỉ lưu trong <code>localStorage</code> trình
                  duyệt và gọi trực tiếp tới Google Gemini API.
                </div>
              </div>

              <div className="space-y-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-[#1F1F1F]">
                      1. Google Gemini API Key
                    </label>
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B57D0] hover:underline"
                    >
                      <span>Lấy key miễn phí tại AI Studio</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="relative">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={draftSettings.apiKey}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, apiKey: e.target.value }))
                      }
                      placeholder="AIzaSy..."
                      className="w-full pl-3.5 pr-10 py-2.5 text-xs sm:text-sm font-mono bg-[#F0F4F9] border border-transparent focus:bg-white focus:border-[#4285F4] rounded-xl focus:outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-bold text-[#1F1F1F]">
                      2. Chọn Model Gemini
                    </label>
                    <button
                      type="button"
                      onClick={handleSyncModels}
                      disabled={syncingModels || !draftSettings.apiKey.trim()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F0F4F9] hover:bg-[#E8F0FE] text-[#0B57D0] text-[11px] font-semibold transition disabled:opacity-50 cursor-pointer"
                    >
                      {syncingModels ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3 h-3" />
                      )}
                      <span>Đồng bộ model từ API Key</span>
                    </button>
                  </div>
                  <div className="space-y-1.5 mb-2 max-h-60 overflow-y-auto exam-scroll pr-0.5">
                    {availableModelOptions.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setDraftSettings((p) => ({ ...p, model: m.id }))}
                        className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between text-xs transition cursor-pointer ${
                          draftSettings.model === m.id
                            ? 'bg-[#E8F0FE] border-[#4285F4] text-[#0B57D0] font-bold'
                            : 'bg-[#F8FAFD] border-slate-200 text-[#1F1F1F] hover:bg-[#F0F4F9]'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="truncate">{m.label}</div>
                          <div className="text-[10px] font-mono text-slate-400 truncate">
                            {m.id}
                          </div>
                        </div>
                        {m.badge && (
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${
                              m.badge === 'New'
                                ? 'bg-[#E8F0FE] border-[#D2E3FC] text-[#0B57D0]'
                                : 'bg-white border-slate-200 text-slate-600'
                            }`}
                          >
                            {m.badge}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={draftSettings.model}
                    onChange={(e) =>
                      setDraftSettings((p) => ({ ...p, model: e.target.value }))
                    }
                    placeholder="Hoặc nhập mã model Gemini khác (vd: gemini-3.5-flash-lite)..."
                    className="w-full px-3 py-1.5 text-xs font-mono bg-[#F0F4F9] border border-slate-200 rounded-lg"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Nếu gặp lỗi 404 do suffix preview của Google AI Studio, hệ thống sẽ tự dò slug khớp hoặc bạn có thể bấm &ldquo;Đồng bộ model từ API Key&rdquo;.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F1F1F] mb-1.5">
                    3. Ngôn ngữ bản ngữ của thí sinh (Dịch &amp; Giải thích)
                  </label>
                  <select
                    value={draftSettings.nativeLanguage}
                    onChange={(e) =>
                      setDraftSettings((p) => ({
                        ...p,
                        nativeLanguage: e.target.value as NativeLanguageCode,
                      }))
                    }
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-[#F0F4F9] border border-slate-200 rounded-xl focus:outline-none focus:border-[#4285F4]"
                  >
                    {NATIVE_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.name} ({lang.englishName})
                      </option>
                    ))}
                  </select>
                </div>

                {connStatus && (
                  <div
                    className={`rounded-xl p-3 text-xs flex items-start gap-2 ${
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
                    className="px-3.5 py-2 rounded-full border border-slate-300 bg-white hover:bg-[#F0F4F9] disabled:opacity-50 text-xs font-semibold text-[#1F1F1F] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {testingConn && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Test Kết Nối</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveSettings}
                    className="flex-1 px-4 py-2 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-bold cursor-pointer"
                  >
                    Lưu &amp; Bắt đầu
                  </button>
                  {draftSettings.apiKey && (
                    <button
                      type="button"
                      onClick={handleClearKey}
                      className="px-3 py-2 rounded-full border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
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
                  className="w-full py-2 text-xs font-semibold text-[#0B57D0] hover:underline cursor-pointer"
                >
                  ← Quay lại giao diện Gemini Chat
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Attached Question Context Strip */}
              {questionContext && (
                <div className="px-4 py-2.5 bg-[#F8FAFD] border-b border-slate-200 space-y-2 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-[#E8F0FE] text-[#0B57D0] font-mono text-[10px] font-bold mr-1.5">
                        {questionContext.examCode}
                      </span>
                      <span className="text-xs font-bold text-[#1F1F1F]">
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
                        className="accent-[#0B57D0]"
                      />
                      <span>Đính kèm</span>
                    </label>
                  </div>

                  {attachContext &&
                    questionContext.isStrictExam &&
                    !questionContext.revealOfficialAnswer && (
                      <div
                        className={`rounded-xl border px-3 py-2 text-[11px] flex items-center justify-between gap-2 ${
                          strictUnlocked
                            ? 'bg-amber-50 border-amber-200 text-amber-900'
                            : 'bg-[#E8F0FE] border-[#D2E3FC] text-[#1F1F1F]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          {strictUnlocked ? (
                            <Unlock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-[#0B57D0] shrink-0" />
                          )}
                          <span>
                            {strictUnlocked
                              ? 'Đã mở khóa thảo luận tự do (vẫn bảo mật đáp án gốc).'
                              : 'Strict Exam Mode: Gemini chỉ gợi ý khái niệm, không lộ đáp án.'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStrictUnlocked((v) => !v)}
                          className="font-bold text-[#0B57D0] hover:underline shrink-0 cursor-pointer"
                        >
                          {strictUnlocked ? 'Khóa lại' : 'Mở khóa'}
                        </button>
                      </div>
                    )}
                </div>
              )}

              {/* Chat Feed */}
              <div className="flex-1 overflow-y-auto exam-scroll p-4 space-y-5 bg-white">
                {messages.length === 0 ? (
                  <div className="py-4 space-y-5">
                    <div className="space-y-1.5 px-1">
                      <h3 className="text-2xl font-semibold tracking-tight bg-gradient-to-r from-[#4285F4] via-[#8E75FF] to-[#D96570] bg-clip-text text-transparent">
                        Xin chào, tôi là Gemini
                      </h3>
                      <p className="text-xs sm:text-sm text-[#5E5E5E] leading-relaxed">
                        {questionContext
                          ? `Tôi đã đọc Question ${questionContext.question.number} (${questionContext.examCode}). Chọn một gợi ý bên dưới để xem phân tích hệ thống từng đáp án A/B/C/D.`
                          : 'Trợ lý luyện thi AWS của riêng bạn. Hãy chọn gợi ý nhanh hoặc đặt câu hỏi bất kỳ bên dưới.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {quickChips.map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          disabled={sending}
                          onClick={() => sendMessage(chip.prompt, chip.spoilerFree)}
                          className="text-left p-3.5 rounded-2xl bg-[#F0F4F9] hover:bg-[#E2E7F0] transition cursor-pointer disabled:opacity-50"
                        >
                          <div className="text-xs sm:text-[13px] font-semibold text-[#1F1F1F]">
                            {chip.label}
                          </div>
                          <div className="text-[11px] text-[#5E5E5E] mt-0.5">{chip.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Compact horizontal prompt pills when conversation is active */}
                    <div className="flex flex-wrap gap-1.5 pb-1">
                      {quickChips.slice(0, 3).map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          disabled={sending}
                          onClick={() => sendMessage(chip.prompt, chip.spoilerFree)}
                          className="px-3 py-1 rounded-full bg-[#F0F4F9] hover:bg-[#E2E7F0] text-[11px] font-medium text-[#1F1F1F] transition cursor-pointer disabled:opacity-50"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>

                    {messages.map((msg) =>
                      msg.role === 'user' ? (
                        <div key={msg.id} className="flex justify-end">
                          <div className="max-w-[88%] rounded-2xl rounded-tr-sm px-4 py-2.5 bg-[#E8F0FE] text-[#1F1F1F] text-xs sm:text-[13px] leading-relaxed">
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                          </div>
                        </div>
                      ) : (
                        <div key={msg.id} className="flex items-start gap-3">
                          <div className="w-7 h-7 rounded-full bg-[#F0F4F9] flex items-center justify-center shrink-0 mt-0.5">
                            <GeminiSparkleIcon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            {renderGeminiMessage(msg.content)}
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(msg)}
                              className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#5E5E5E] hover:text-[#1F1F1F] cursor-pointer"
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
                          </div>
                        </div>
                      ),
                    )}
                  </>
                )}

                {sending && (
                  <div className="flex items-center gap-3 py-1">
                    <div className="w-7 h-7 rounded-full bg-[#F0F4F9] flex items-center justify-center shrink-0">
                      <GeminiSparkleIcon className="w-4 h-4 animate-pulse" />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#5E5E5E]">
                      <Loader2 className="w-3.5 h-3.5 text-[#4285F4] animate-spin" />
                      <span>Gemini đang phân tích câu hỏi...</span>
                    </div>
                  </div>
                )}

                {chatError && (
                  <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 text-xs text-rose-800 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div>{chatError}</div>
                      <button
                        type="button"
                        onClick={() => setShowSettings(true)}
                        className="font-bold underline cursor-pointer"
                      >
                        Mở Cài đặt Gemini API Key
                      </button>
                    </div>
                  </div>
                )}

                <div ref={feedEndRef} />
              </div>

              {/* Gemini Pill Input Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(inputText);
                }}
                className="p-3 bg-white border-t border-slate-100 shrink-0"
              >
                <div className="flex items-end gap-2 bg-[#F0F4F9] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#4285F4] rounded-3xl px-4 py-2 transition border border-transparent">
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
                        ? 'Hỏi Gemini về câu này hoặc khái niệm AWS...'
                        : 'Nhập Gemini API Key trong Cài đặt (⚙) để bắt đầu...'
                    }
                    className="flex-1 bg-transparent text-xs sm:text-sm text-[#1F1F1F] placeholder-[#5E5E5E] resize-none focus:outline-none py-1"
                  />
                  <button
                    type="submit"
                    disabled={sending || !inputText.trim()}
                    aria-label="Gửi cho Gemini"
                    className="w-9 h-9 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] disabled:bg-slate-300 text-white inline-flex items-center justify-center cursor-pointer shrink-0 transition"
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
