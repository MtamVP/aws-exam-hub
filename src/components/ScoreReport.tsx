import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Columns2,
  Copy,
  Flag,
  Languages,
  Loader2,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Target,
  XCircle,
} from 'lucide-react';
import {
  AiSettings,
  BilingualQuestionTranslation,
  FreeQuestionTranslation,
  NativeLanguageCode,
} from '../types/ai';
import { Exam, ExamAttempt, ExamQuestion, UserAnswer } from '../types/exam';
import {
  NATIVE_LANGUAGES,
  getTranslationCacheKey,
  loadTranslationsCache,
  saveAiSettings,
  saveTranslationToCache,
  translateAndExplainQuestion,
} from '../utils/aiClient';
import {
  TranslationQuotaError,
  getFreeTranslationCacheKey,
  isLikelyVietnamese,
  loadFreeQuestionCache,
  saveFreeQuestionCache,
  translateQuestionFree,
} from '../utils/translator';
import {
  formatAnswerSummary,
  formatCorrectAnswer,
  formatDuration,
} from '../utils/scoring';
import { GeminiSparkleIcon } from './GeminiSparkleIcon';
import { FormattedExamText } from './FormattedExamText';

type BilingualEngineMode = 'chrome-native' | 'api-auto';

interface ScoreReportProps {
  exam: Exam;
  attempt: ExamAttempt;
  aiSettings: AiSettings;
  onUpdateAiSettings: (next: AiSettings) => void;
  onOpenGeminiSettings: () => void;
  isBookmarked: (examId: string, qNum: number) => boolean;
  onToggleBookmark: (examId: string, qNum: number) => void;
  onBackToDashboard: () => void;
  onRetakeFull: () => void;
  onPracticeIncorrect: (missedQuestionNumbers: number[]) => void;
  onAskAiQuestion?: (q: ExamQuestion, userAns?: UserAnswer) => void;
}

export const ScoreReport: React.FC<ScoreReportProps> = ({
  exam,
  attempt,
  aiSettings,
  onUpdateAiSettings,
  onOpenGeminiSettings,
  isBookmarked,
  onToggleBookmark,
  onBackToDashboard,
  onRetakeFull,
  onPracticeIncorrect,
  onAskAiQuestion,
}) => {
  const [filterType, setFilterType] = useState<
    'all' | 'incorrect' | 'correct' | 'flagged' | 'scored' | 'unscored'
  >('all');
  const [domainFilter, setDomainFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedQNum, setCopiedQNum] = useState<number | null>(null);

  // Bilingual 2-pane review state (Chrome 1-side native translate + Zero-AI API auto + optional Gemini deep breakdown)
  const [bilingualView, setBilingualView] = useState(true);
  const [translationEngine, setTranslationEngine] = useState<BilingualEngineMode>('chrome-native');
  const [cardBilingualOverrides, setCardBilingualOverrides] = useState<Record<number, boolean>>({});
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [freeTranslations, setFreeTranslations] = useState<
    Record<string, FreeQuestionTranslation>
  >(() => loadFreeQuestionCache());
  const [freeTranslatingKeys, setFreeTranslatingKeys] = useState<Record<string, boolean>>({});
  const [freeTranslateErrors, setFreeTranslateErrors] = useState<Record<string, string>>({});
  const [quotaExhausted, setQuotaExhausted] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null);

  const [translations, setTranslations] = useState<
    Record<string, BilingualQuestionTranslation>
  >(() => loadTranslationsCache());
  const [translatingKey, setTranslatingKey] = useState<string | null>(null);
  const [translateErrors, setTranslateErrors] = useState<Record<string, string>>({});

  const nativeLang = aiSettings.nativeLanguage;
  const nativeLangMeta =
    NATIVE_LANGUAGES.find((l) => l.code === nativeLang) ?? NATIVE_LANGUAGES[0];

  const activeLangRef = useRef<NativeLanguageCode>(nativeLang);
  const queueRef = useRef<ExamQuestion[]>([]);
  const queuedKeysRef = useRef<Set<string>>(new Set());
  const processingQueueRef = useRef(false);
  const stopBatchRef = useRef(false);
  const cardRefsMap = useRef<Map<number, HTMLElement>>(new Map());
  const freeTranslationsRef = useRef(freeTranslations);
  freeTranslationsRef.current = freeTranslations;
  const translationsRef = useRef(translations);
  translationsRef.current = translations;
  const quotaExhaustedRef = useRef(quotaExhausted);
  quotaExhaustedRef.current = quotaExhausted;

  useEffect(() => {
    activeLangRef.current = nativeLang;
    queueRef.current = [];
    queuedKeysRef.current.clear();
    stopBatchRef.current = true;
    setQuotaExhausted(false);
    setBatchProgress(null);
  }, [nativeLang]);

  const handleChangeNativeLang = (lang: NativeLanguageCode) => {
    const updated: AiSettings = { ...aiSettings, nativeLanguage: lang };
    saveAiSettings(updated);
    onUpdateAiSettings(updated);
  };

  const runFreeTranslateSingle = useCallback(
    async (q: ExamQuestion, lang: NativeLanguageCode): Promise<FreeQuestionTranslation | null> => {
      const fKey = getFreeTranslationCacheKey(exam.id, q.number, lang);
      setFreeTranslatingKeys((prev) => ({ ...prev, [fKey]: true }));
      setFreeTranslateErrors((prev) => {
        if (!prev[fKey]) return prev;
        const copy = { ...prev };
        delete copy[fKey];
        return copy;
      });

      try {
        const res = await translateQuestionFree(q, lang);
        saveFreeQuestionCache(fKey, res);
        setFreeTranslations((prev) => ({ ...prev, [fKey]: res }));
        return res;
      } catch (err) {
        if (err instanceof TranslationQuotaError) {
          setQuotaExhausted(true);
          queueRef.current = [];
          queuedKeysRef.current.clear();
        }
        setFreeTranslateErrors((prev) => ({
          ...prev,
          [fKey]:
            err instanceof Error
              ? err.message
              : 'Không thể tự dịch câu hỏi lúc này.',
        }));
        return null;
      } finally {
        setFreeTranslatingKeys((prev) => {
          const copy = { ...prev };
          delete copy[fKey];
          return copy;
        });
      }
    },
    [exam.id],
  );

  const processQueue = useCallback(async () => {
    if (processingQueueRef.current) return;
    processingQueueRef.current = true;

    try {
      while (queueRef.current.length > 0) {
        if (quotaExhaustedRef.current) {
          queueRef.current = [];
          queuedKeysRef.current.clear();
          break;
        }

        const q = queueRef.current.shift();
        if (!q) break;

        const targetLang = activeLangRef.current;
        const fKey = getFreeTranslationCacheKey(exam.id, q.number, targetLang);
        const gKey = getTranslationCacheKey(exam.id, q.number, targetLang);
        queuedKeysRef.current.delete(fKey);

        if (freeTranslationsRef.current[fKey] || translationsRef.current[gKey]) {
          continue;
        }

        const res = await runFreeTranslateSingle(q, targetLang);
        if (res && res.engine === 'mymemory-free' && queueRef.current.length > 0) {
          await new Promise((r) => setTimeout(r, 180));
        }
      }
    } finally {
      processingQueueRef.current = false;
    }
  }, [exam.id, runFreeTranslateSingle]);

  const enqueueAutoTranslation = useCallback(
    (q: ExamQuestion, forceWhenCardOpen = false) => {
      if (
        translationEngine !== 'api-auto' ||
        (!bilingualView && !forceWhenCardOpen) ||
        !autoTranslate ||
        quotaExhaustedRef.current
      ) {
        return;
      }
      const lang = activeLangRef.current;
      const fKey = getFreeTranslationCacheKey(exam.id, q.number, lang);
      const gKey = getTranslationCacheKey(exam.id, q.number, lang);
      if (
        freeTranslationsRef.current[fKey] ||
        translationsRef.current[gKey] ||
        queuedKeysRef.current.has(fKey)
      ) {
        return;
      }

      queuedKeysRef.current.add(fKey);
      queueRef.current.push(q);
      void processQueue();
    },
    [autoTranslate, bilingualView, exam.id, processQueue, translationEngine],
  );

  const handleToggleCardBilingual = (q: ExamQuestion) => {
    const current = cardBilingualOverrides[q.number] ?? bilingualView;
    const next = !current;
    setCardBilingualOverrides((prev) => ({ ...prev, [q.number]: next }));
    if (next) {
      enqueueAutoTranslation(q, true);
    }
  };

  const handleManualFreeTranslate = (q: ExamQuestion) => {
    setQuotaExhausted(false);
    void runFreeTranslateSingle(q, nativeLang);
  };

  const handleTranslateQuestion = async (q: ExamQuestion) => {
    const cacheKey = getTranslationCacheKey(exam.id, q.number, nativeLang);
    if (!aiSettings.apiKey.trim()) {
      onOpenGeminiSettings();
      return;
    }

    setTranslatingKey(cacheKey);
    setTranslateErrors((prev) => {
      const copy = { ...prev };
      delete copy[cacheKey];
      return copy;
    });

    try {
      const result = await translateAndExplainQuestion(
        aiSettings,
        exam.code,
        exam.title,
        q,
        nativeLang,
      );
      saveTranslationToCache(cacheKey, result);
      setTranslations((prev) => ({ ...prev, [cacheKey]: result }));
    } catch (err) {
      setTranslateErrors((prev) => ({
        ...prev,
        [cacheKey]:
          err instanceof Error ? err.message : 'Không thể dịch câu hỏi với Gemini.',
      }));
    } finally {
      setTranslatingKey(null);
    }
  };

  const handleCopyQuestionMarkdown = async (q: ExamQuestion) => {
    const opts = q.options.map((o) => `- **${o.id}.** ${o.text}`).join('\n');
    const md = `### [${exam.code}] Question ${q.number} (${q.domain})\n\n${q.prompt}\n\n${opts}\n\n**Đáp án đúng:** \`${formatCorrectAnswer(q)}\`\n**Giải thích:** ${q.explanation}`;
    try {
      await navigator.clipboard.writeText(md);
      setCopiedQNum(q.number);
      setTimeout(() => setCopiedQNum(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const missedNumbers = useMemo(
    () =>
      exam.questions
        .filter((q) => attempt.questionResults[q.number] === false)
        .map((q) => q.number),
    [exam.questions, attempt.questionResults],
  );

  const uniqueDomains = useMemo(
    () => Array.from(new Set(exam.questions.map((q) => q.domain))),
    [exam.questions],
  );

  const reviewedQuestions = useMemo(() => {
    return exam.questions.filter((q) => {
      if (attempt.questionResults[q.number] === undefined) return false;
      const isCorrect = Boolean(attempt.questionResults[q.number]);
      const isFlagged = attempt.flagged.includes(q.number);

      if (filterType === 'incorrect' && isCorrect) return false;
      if (filterType === 'correct' && !isCorrect) return false;
      if (filterType === 'flagged' && !isFlagged) return false;
      if (filterType === 'scored' && !q.scored) return false;
      if (filterType === 'unscored' && q.scored) return false;

      if (domainFilter !== 'ALL' && q.domain !== domainFilter) return false;

      if (searchTerm.trim()) {
        const s = searchTerm.toLowerCase();
        const hit =
          q.prompt.toLowerCase().includes(s) ||
          q.explanation.toLowerCase().includes(s) ||
          q.options.some((o) => o.text.toLowerCase().includes(s));
        if (!hit) return false;
      }
      return true;
    });
  }, [exam.questions, attempt, filterType, domainFilter, searchTerm]);

  const questionByNum = useMemo(() => {
    const map = new Map<number, ExamQuestion>();
    for (const q of reviewedQuestions) map.set(q.number, q);
    return map;
  }, [reviewedQuestions]);

  // Observe visible question cards when API auto-translate mode is active
  useEffect(() => {
    if (
      translationEngine !== 'api-auto' ||
      !bilingualView ||
      !autoTranslate ||
      quotaExhausted
    ) {
      return;
    }
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const rawNum = (entry.target as HTMLElement).dataset.qnum;
          const qNum = rawNum ? Number(rawNum) : NaN;
          const q = questionByNum.get(qNum);
          if (q) enqueueAutoTranslation(q);
        }
      },
      { rootMargin: '250px 0px' },
    );

    cardRefsMap.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [
    translationEngine,
    bilingualView,
    autoTranslate,
    quotaExhausted,
    nativeLang,
    questionByNum,
    enqueueAutoTranslation,
  ]);

  const handleBatchFreeTranslate = async () => {
    if (batchProgress) {
      stopBatchRef.current = true;
      return;
    }

    const pending = reviewedQuestions.filter((q) => {
      const fKey = getFreeTranslationCacheKey(exam.id, q.number, nativeLang);
      const gKey = getTranslationCacheKey(exam.id, q.number, nativeLang);
      return !freeTranslationsRef.current[fKey] && !translationsRef.current[gKey];
    });
    if (pending.length === 0) return;

    setQuotaExhausted(false);
    stopBatchRef.current = false;
    setBatchProgress({ done: 0, total: pending.length });

    let completed = 0;
    for (const q of pending) {
      if (stopBatchRef.current || activeLangRef.current !== nativeLang) break;
      const res = await runFreeTranslateSingle(q, nativeLang);
      completed += 1;
      setBatchProgress({ done: completed, total: pending.length });
      if (!res && quotaExhaustedRef.current) break;
      if (res?.engine === 'mymemory-free' && completed < pending.length) {
        await new Promise((r) => setTimeout(r, 180));
      }
    }

    setBatchProgress(null);
  };

  const gaugePercent = Math.min(100, Math.max(0, ((attempt.scaledScore - 100) / 900) * 100));
  const passLinePercent = ((attempt.passingScore - 100) / 900) * 100;

  return (
    <div className="min-h-screen bg-[#F2F3F3] flex flex-col">
      {/* Top Bar */}
      <header translate="no" className="notranslate bg-[#232F3E] text-white border-b-4 border-[#FF9900] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-600 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Dashboard</span>
            </button>
            <div>
              <div className="text-[11px] font-bold uppercase text-[#FF9900]">
                OFFICIAL EXAMINATION SCORE REPORT
              </div>
              <div className="text-sm font-bold">
                {attempt.examCode} — {attempt.examTitle}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {missedNumbers.length > 0 && (
              <button
                type="button"
                onClick={() => onPracticeIncorrect(missedNumbers)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-xs font-extrabold cursor-pointer"
              >
                <Target className="w-4 h-4" />
                <span>Ôn lại {missedNumbers.length} câu sai</span>
              </button>
            )}
            <button
              type="button"
              onClick={onRetakeFull}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-slate-500 bg-[#1B2531] hover:bg-[#2E3C4E] text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Thi lại từ đầu</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-slate-500 bg-[#1B2531] hover:bg-[#2E3C4E] text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>In / Lưu PDF</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Official Score Card */}
        <section translate="no" className="notranslate bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
          <div
            className={`px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b ${
              attempt.passed
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-rose-50 border-rose-200'
            }`}
          >
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Candidate: {attempt.candidateName} ·{' '}
                {new Date(attempt.completedAt).toLocaleString('vi-VN')}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#16191F] mt-0.5">
                {attempt.examTitle} ({attempt.examCode})
              </h1>
            </div>

            <div
              className={`px-5 py-2 rounded-lg border-2 font-extrabold text-lg tracking-wider ${
                attempt.passed
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-rose-600 bg-rose-600 text-white'
              }`}
            >
              {attempt.passed ? 'PASS' : 'FAIL — REVIEW NEEDED'}
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Scaled Score Gauge */}
            <div className="space-y-2">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-xs font-bold uppercase text-slate-500">
                    Estimated Scaled Score (100 – 1000)
                  </div>
                  <div className="text-4xl font-black text-[#16191F] mt-0.5">
                    {attempt.scaledScore}{' '}
                    <span className="text-base font-semibold text-slate-500">
                      / 1000 (Passing: {attempt.passingScore})
                    </span>
                  </div>
                </div>
                <div className="text-right text-xs text-slate-600">
                  <div>
                    Thời gian làm bài: <strong>{formatDuration(attempt.timeUsedSeconds)}</strong>
                  </div>
                  <div>
                    Chế độ: <strong>{attempt.mode}</strong>
                  </div>
                </div>
              </div>

              <div className="relative h-5 bg-slate-200 rounded-full overflow-visible mt-4">
                <div
                  className={`h-full rounded-full transition-all ${
                    attempt.passed ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                  style={{ width: `${gaugePercent}%` }}
                />
                <div
                  className="absolute -top-1.5 bottom-[-6px] w-0.5 bg-[#232F3E]"
                  style={{ left: `${passLinePercent}%` }}
                  title={`Passing Score: ${attempt.passingScore}`}
                >
                  <span className="absolute -top-5 -translate-x-1/2 text-[10px] font-bold text-[#232F3E] whitespace-nowrap">
                    Pass ({attempt.passingScore})
                  </span>
                </div>
              </div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>100</span>
                <span>400</span>
                <span>700</span>
                <span>1000</span>
              </div>
            </div>

            {/* 4 Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
              <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-bold uppercase text-slate-500">
                  Scored Questions
                </div>
                <div className="text-xl font-bold text-[#16191F] mt-1">
                  {attempt.scoredCorrect} / {attempt.scoredTotal}
                </div>
                <div className="text-xs text-slate-500">Quyết định điểm quy đổi</div>
              </div>

              <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-bold uppercase text-slate-500">
                  Unscored Experimental
                </div>
                <div className="text-xl font-bold text-[#16191F] mt-1">
                  {attempt.unscoredCorrect} / {attempt.unscoredTotal}
                </div>
                <div className="text-xs text-slate-500">Không tính vào điểm thi</div>
              </div>

              <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-bold uppercase text-slate-500">Tổng số câu đúng</div>
                <div className="text-xl font-bold text-[#16191F] mt-1">
                  {attempt.totalCorrect} / {attempt.totalQuestions}
                </div>
                <div className="text-xs text-slate-500">
                  {Math.round((attempt.totalCorrect / Math.max(1, attempt.totalQuestions)) * 100)}%
                  toàn bài
                </div>
              </div>

              <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-bold uppercase text-slate-500">Câu gắn cờ Flag</div>
                <div className="text-xl font-bold text-[#16191F] mt-1">
                  {attempt.flagged.length}
                </div>
                <div className="text-xs text-slate-500">Đã đánh dấu xem lại</div>
              </div>
            </div>
          </div>
        </section>

        {/* Domain Performance Breakdown */}
        <section translate="no" className="notranslate bg-white rounded-lg border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#16191F] mb-1">
            Phân Tích Theo Từng Domain (Scored Questions Only)
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Đánh giá năng lực theo từng miền kiến thức dựa trên các câu SCORED (ngưỡng đạt chuẩn
            ≥ 70%).
          </p>

          <div className="overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-[#232F3E] text-white text-xs">
                  <th className="py-2.5 px-4">Exam Domain</th>
                  <th className="py-2.5 px-4 text-center">Scored</th>
                  <th className="py-2.5 px-4 text-center">Accuracy</th>
                  <th className="py-2.5 px-4">Competency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {attempt.domainResults.map((dom) => (
                  <tr key={dom.domain} className="bg-white">
                    <td className="py-3 px-4 font-medium text-[#16191F]">
                      {dom.domain}
                      {dom.weightPercent ? (
                        <span className="ml-2 text-xs text-slate-500">({dom.weightPercent}%)</span>
                      ) : null}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-semibold">
                      {dom.scoredTotal > 0
                        ? `${dom.scoredCorrect}/${dom.scoredTotal}`
                        : `${dom.allCorrect}/${dom.allTotal}`}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-2">
                        <div className="w-20 h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${
                              dom.meetsCompetency ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${dom.accuracyPercent}%` }}
                          />
                        </div>
                        <span className="font-bold text-xs w-9 text-right">
                          {dom.accuracyPercent}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {dom.meetsCompetency ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                          Meets Competencies
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                          Needs Improvement
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Detailed Question-by-Question Review (2-Pane Bilingual Option) */}
        <section className="space-y-4">
          <div translate="no" className="notranslate bg-white rounded-lg border border-slate-200 p-4 shadow-xs space-y-3 no-print">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#16191F]">
                  Xem Lại Đáp Án &amp; Song Ngữ Tự Động ({reviewedQuestions.length} câu)
                </h2>
                <p className="text-xs text-slate-500">
                  Màn hình trái giữ nguyên <strong>Tiếng Anh chuẩn thi thật</strong> · Màn hình phải
                  hỗ trợ <strong>Google Dịch tích hợp Chrome (chỉ 1 bên · 0 giới hạn)</strong> hoặc
                  dịch API tự động (0 AI). Gemini chỉ dùng khi bấm{' '}
                  <strong>Phân tích sâu A/B/C/D</strong>.
                </p>
              </div>

              {/* Bilingual Layout & Native Language Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setBilingualView(true);
                      setCardBilingualOverrides({});
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition ${
                      bilingualView
                        ? 'bg-[#232F3E] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    <span>2 màn hình (EN | {nativeLang.toUpperCase()})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBilingualView(false);
                      setCardBilingualOverrides({});
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition ${
                      !bilingualView
                        ? 'bg-[#232F3E] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>1 màn hình (EN)</span>
                  </button>
                </div>

                {/* Engine Mode Switcher: 1-side Chrome Translate vs Free API Auto */}
                <div className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setTranslationEngine('chrome-native')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition ${
                      translationEngine === 'chrome-native'
                        ? 'bg-[#0B57D0] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Languages className="w-3.5 h-3.5" />
                    <span>Google Dịch Chrome (0 giới hạn)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTranslationEngine('api-auto')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition ${
                      translationEngine === 'api-auto'
                        ? 'bg-[#0B57D0] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Tự dịch API (0 AI)</span>
                  </button>
                </div>

                <div className="inline-flex items-center gap-1.5 border border-slate-300 rounded-md px-2.5 py-1 bg-white">
                  <Languages className="w-3.5 h-3.5 text-[#0B57D0]" />
                  <select
                    value={nativeLang}
                    onChange={(e) =>
                      handleChangeNativeLang(e.target.value as NativeLanguageCode)
                    }
                    title="Chọn ngôn ngữ bản ngữ (dùng cho Tự dịch API & Gemini)"
                    className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                  >
                    {NATIVE_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>

                {translationEngine === 'api-auto' && (
                  <>
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={autoTranslate}
                        onChange={(e) => setAutoTranslate(e.target.checked)}
                        className="accent-[#0B57D0] cursor-pointer"
                      />
                      <span>Tự động dịch (0 AI)</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleBatchFreeTranslate}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold cursor-pointer transition ${
                        batchProgress
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-[#E8F0FE] hover:bg-[#D2E3FC] border-[#C2D7FA] text-[#0B57D0]'
                      }`}
                    >
                      {batchProgress ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>
                            Dừng dịch ({batchProgress.done}/{batchProgress.total})
                          </span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Dịch tất cả đang lọc (0 AI)</span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>

            {translationEngine === 'chrome-native' && (
              <div className="bg-[#E8F0FE]/70 border border-[#C2D7FA] rounded-md px-3 py-2 text-xs text-[#1E3A8A] flex items-start gap-2">
                <Languages className="w-4 h-4 text-[#0B57D0] shrink-0 mt-0.5" />
                <span>
                  <strong>Chế độ Google Dịch Chrome (chỉ dịch khung phải · nguyên bản):</strong>{' '}
                  Bấm <strong>Chuột phải → Dịch sang Tiếng Việt</strong> (hoặc biểu tượng Dịch trên
                  thanh địa chỉ Chrome). Chỉ có <strong>khung bên phải</strong> nhận Google Dịch
                  nguyên câu từ trình duyệt, còn <strong>khung trái Tiếng Anh gốc</strong> và giao
                  diện điều khiển được khóa giữ nguyên hoàn toàn.
                </span>
              </div>
            )}

            {translationEngine === 'api-auto' && bilingualView && quotaExhausted && (
              <div className="bg-amber-50 border border-amber-200 rounded-md px-3 py-2 text-xs text-amber-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Dịch máy miễn phí MyMemory tạm chạm giới hạn lượt hôm nay. Các câu đã dịch vẫn
                  được lưu trong cache; bạn có thể thử bấm <strong>Dịch nhanh (0 AI)</strong> lại
                  sau ít phút hoặc dùng nút <strong>Phân tích sâu (Gemini)</strong> cho các câu quan
                  trọng.
                </span>
              </div>
            )}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pt-1 border-t border-slate-100">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 'incorrect', label: `Câu sai (${missedNumbers.length})` },
                  {
                    id: 'correct',
                    label: `Câu đúng (${attempt.totalCorrect})`,
                  },
                  { id: 'flagged', label: `Flagged (${attempt.flagged.length})` },
                  { id: 'scored', label: 'Chỉ Scored' },
                  { id: 'unscored', label: 'Chỉ Unscored' },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() =>
                      setFilterType(
                        pill.id as
                          | 'all'
                          | 'incorrect'
                          | 'correct'
                          | 'flagged'
                          | 'scored'
                          | 'unscored',
                      )
                    }
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                      filterType === pill.id
                        ? 'bg-[#232F3E] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tìm từ khóa..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0073BB]"
                  />
                </div>

                <select
                  value={domainFilter}
                  onChange={(e) => setDomainFilter(e.target.value)}
                  className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                >
                  <option value="ALL">Tất cả Domain</option>
                  {uniqueDomains.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {reviewedQuestions.map((q) => {
            const isCorrect = Boolean(attempt.questionResults[q.number]);
            const userAns = attempt.answers[q.number];
            const isFlagged = attempt.flagged.includes(q.number);
            const freeKey = getFreeTranslationCacheKey(exam.id, q.number, nativeLang);
            const freeTrans = freeTranslations[freeKey];
            const isFreeTranslating = Boolean(freeTranslatingKeys[freeKey]);
            const freeErr = freeTranslateErrors[freeKey];

            const cacheKey = getTranslationCacheKey(exam.id, q.number, nativeLang);
            const cachedTranslation = translations[cacheKey];
            const isTranslating = translatingKey === cacheKey;
            const translateErr = translateErrors[cacheKey];
            const isCardBilingual = cardBilingualOverrides[q.number] ?? bilingualView;

            return (
              <article
                key={q.number}
                data-qnum={q.number}
                ref={(el) => {
                  if (el) cardRefsMap.current.set(q.number, el);
                  else cardRefsMap.current.delete(q.number);
                }}
                className={`bg-white rounded-lg border shadow-xs overflow-hidden ${
                  isCorrect ? 'border-slate-200' : 'border-rose-300'
                }`}
              >
                {/* Question Card Header (locked from browser translation) */}
                <div
                  translate="no"
                  className={`notranslate px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
                    isCorrect
                      ? 'bg-emerald-50/60 border-emerald-100'
                      : 'bg-rose-50/70 border-rose-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600" />
                    )}
                    <span className="font-bold text-sm text-[#16191F]">
                      Question {q.number}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        q.scored
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {q.scored ? 'SCORED' : 'UNSCORED'}
                    </span>
                    <span className="text-xs text-slate-600 font-medium">{q.domain}</span>
                    {isFlagged && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                        <Flag className="w-3 h-3 fill-[#FF9900] text-[#FF9900]" />
                        Flagged
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="text-slate-500">
                      Bạn chọn:{' '}
                      <strong className={isCorrect ? 'text-emerald-700' : 'text-rose-700'}>
                        {formatAnswerSummary(q, userAns)}
                      </strong>
                    </span>
                    {!isCorrect && (
                      <span className="text-emerald-800">
                        | Đáp án đúng: <strong>{formatCorrectAnswer(q)}</strong>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleCardBilingual(q)}
                      title={
                        isCardBilingual
                          ? 'Đang bật 2 màn hình — bấm để thu về 1 màn hình EN'
                          : `Bật 2 màn hình song ngữ EN | ${nativeLang.toUpperCase()} cho câu này`
                      }
                      className={`no-print inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-semibold cursor-pointer transition ${
                        isCardBilingual
                          ? 'bg-[#232F3E] border-[#232F3E] text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Columns2 className="w-3 h-3" />
                      <span>2 màn hình</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(exam.id, q.number)}
                      className={`no-print inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                        isBookmarked(exam.id, q.number)
                          ? 'bg-blue-100 border-[#0073BB] text-[#005B96]'
                          : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark
                        className={`w-3 h-3 ${
                          isBookmarked(exam.id, q.number) ? 'fill-[#0073BB] text-[#0073BB]' : ''
                        }`}
                      />
                      <span>{isBookmarked(exam.id, q.number) ? 'Đã lưu' : 'Lưu'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyQuestionMarkdown(q)}
                      className="no-print inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-[11px] font-semibold cursor-pointer"
                    >
                      {copiedQNum === q.number ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700">Đã copy</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy MD</span>
                        </>
                      )}
                    </button>
                    {onAskAiQuestion && (
                      <button
                        type="button"
                        onClick={() => onAskAiQuestion(q, userAns)}
                        title="Hỏi Google Gemini phân tích sâu câu này"
                        className="no-print inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white hover:bg-[#F0F4F9] border border-slate-300 text-[#1F1F1F] text-[11px] font-bold cursor-pointer"
                      >
                        <GeminiSparkleIcon className="w-3.5 h-3.5" />
                        <span>Hỏi Gemini</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Split 2-Pane or Single-Pane Body */}
                <div
                  className={
                    isCardBilingual
                      ? 'grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200'
                      : ''
                  }
                >
                  {/* LEFT PANE: ORIGINAL ENGLISH (strictly protected from browser auto-translation) */}
                  <div translate="no" className="notranslate p-5 space-y-3.5">
                    {isCardBilingual && (
                      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
                        <span>EN · Original Exam (Chuẩn Tiếng Anh)</span>
                        <span className="text-[10px] font-medium normal-case text-slate-400">
                          Giữ nguyên thuật ngữ AWS gốc
                        </span>
                      </div>
                    )}

                    {q.caseStudy && (
                      <div className="text-xs bg-blue-50 border border-blue-200 rounded p-2.5 text-slate-700">
                        <strong className="block mb-1">{q.caseStudy.title}:</strong>
                        <FormattedExamText text={q.caseStudy.content} />
                      </div>
                    )}

                    <div className="text-sm font-medium text-[#16191F] leading-relaxed">
                      <FormattedExamText text={q.prompt} />
                    </div>

                    {q.type === 'matching' && q.matchingPrompts ? (
                      <div className="grid grid-cols-1 gap-2 text-xs">
                        {q.matchingPrompts.map((mp) => {
                          const expected = q.correctMapping?.[mp.id];
                          const chosen = userAns?.mapping?.[mp.id];
                          const optText = q.options.find((o) => o.id === expected)?.text ?? '';
                          const ok = chosen === expected;
                          return (
                            <div
                              key={mp.id}
                              className={`p-2.5 rounded border ${
                                ok
                                  ? 'bg-emerald-50/50 border-emerald-200'
                                  : 'bg-rose-50/50 border-rose-200'
                              }`}
                            >
                              <div className="font-semibold text-slate-800">
                                {mp.id}. {mp.text}
                              </div>
                              <div className="mt-1">
                                Selected: <strong>{chosen || '—'}</strong> · Official:{' '}
                                <strong className="text-emerald-700">
                                  {expected} ({optText})
                                </strong>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="space-y-1.5 text-xs sm:text-sm">
                        {q.options.map((opt) => {
                          const isRightOpt = q.correctAnswer?.includes(opt.id);
                          const isUserOpt =
                            q.type === 'ordering'
                              ? false
                              : userAns?.selected?.includes(opt.id);

                          return (
                            <div
                              key={opt.id}
                              className={`px-3 py-2 rounded border flex items-start justify-between gap-2 ${
                                isRightOpt
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-medium'
                                  : isUserOpt
                                    ? 'bg-rose-50 border-rose-300 text-rose-950'
                                    : 'bg-slate-50/50 border-slate-200 text-slate-700'
                              }`}
                            >
                              <div className="flex-1 flex items-start gap-1.5 min-w-0">
                                <strong className="shrink-0">{opt.id}.</strong>
                                <div className="flex-1 min-w-0">
                                  <FormattedExamText text={opt.text} compact />
                                </div>
                              </div>
                              {isRightOpt && (
                                <span className="text-[11px] font-bold text-emerald-700 shrink-0">
                                  Correct
                                </span>
                              )}
                              {!isRightOpt && isUserOpt && (
                                <span className="text-[11px] font-bold text-rose-700 shrink-0">
                                  Your choice
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {!isCardBilingual && (
                      <div className="bg-amber-50/70 border-l-4 border-[#FF9900] rounded-r p-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed space-y-1.5">
                        <strong className="text-[#9A3412] block">Giải thích:</strong>
                        <FormattedExamText text={q.explanation} />
                      </div>
                    )}
                  </div>

                  {/* RIGHT PANE: ALWAYS MOUNTED & TOGGLED VIA CSS `hidden` SO CHROME TRANSLATE NEVER CAUSES removeChild CRASHES */}
                  <div
                    className={
                      isCardBilingual ? 'p-5 space-y-4 bg-[#FAFBFD]' : 'hidden'
                    }
                  >
                    <div
                      translate="no"
                      className="notranslate flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B57D0]">
                          {translationEngine === 'chrome-native' && !cachedTranslation
                            ? 'Bản dịch · Chrome Google Translate'
                            : `${nativeLangMeta.name} · Song ngữ`}
                        </span>
                        {cachedTranslation ? (
                          <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold">
                            Gemini · Phân tích sâu
                          </span>
                        ) : translationEngine === 'chrome-native' ? (
                          <span
                            title="Khung này mở nguyên văn tiếng Anh cho Google Dịch tích hợp của Chrome"
                            className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-bold"
                          >
                            Google Dịch · 1 bên
                          </span>
                        ) : freeTrans ? (
                          <span
                            title={
                              freeTrans.engine === 'browser-offline'
                                ? 'Dịch offline bằng trình duyệt (0 AI)'
                                : freeTrans.engine === 'mymemory-free'
                                  ? 'Dịch tự động miễn phí MyMemory (0 AI)'
                                  : 'Lấy từ bộ nhớ cache cục bộ (0 AI)'
                            }
                            className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold"
                          >
                            Tự dịch · 0 AI
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {translationEngine === 'api-auto' && !cachedTranslation && (
                          <button
                            type="button"
                            disabled={isFreeTranslating}
                            onClick={() => handleManualFreeTranslate(q)}
                            className="no-print inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-semibold cursor-pointer disabled:opacity-50 transition"
                          >
                            {isFreeTranslating ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>Đang dịch...</span>
                              </>
                            ) : (
                              <>
                                <RefreshCw className="w-3 h-3" />
                                <span>{freeTrans ? 'Dịch lại (0 AI)' : 'Dịch nhanh (0 AI)'}</span>
                              </>
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isTranslating}
                          onClick={() => handleTranslateQuestion(q)}
                          className="no-print inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F0FE] hover:bg-[#D2E3FC] text-[#0B57D0] text-[11px] font-bold cursor-pointer disabled:opacity-50 transition"
                        >
                          {isTranslating ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Gemini đang phân tích...</span>
                            </>
                          ) : cachedTranslation ? (
                            <>
                              <RefreshCw className="w-3 h-3" />
                              <span>Phân tích lại (Gemini)</span>
                            </>
                          ) : (
                            <>
                              <GeminiSparkleIcon className="w-3.5 h-3.5" />
                              <span>Phân tích loại trừ (Gemini)</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {translateErr && (
                      <div
                        translate="no"
                        className="notranslate bg-rose-50 border border-rose-200 rounded-lg p-3 text-xs text-rose-800 flex items-start gap-2"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{translateErr}</span>
                      </div>
                    )}

                    {translationEngine === 'api-auto' &&
                      freeErr &&
                      !freeTrans &&
                      !cachedTranslation && (
                        <div
                          translate="no"
                          className="notranslate bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-xs text-amber-900 flex items-start gap-2"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                          <span>{freeErr}</span>
                        </div>
                      )}

                    {cachedTranslation ? (
                      <div translate="no" className="notranslate space-y-3.5">
                        {cachedTranslation.translatedCaseStudy && (
                          <div className="text-xs bg-blue-50 border border-blue-200 rounded p-2.5 text-slate-700 leading-relaxed">
                            <strong>Tình huống (Case Study):</strong>{' '}
                            {cachedTranslation.translatedCaseStudy}
                          </div>
                        )}

                        {/* Translated Stem */}
                        <div className="text-sm font-medium text-[#1F1F1F] leading-relaxed">
                          {cachedTranslation.translatedPrompt}
                        </div>

                        {/* Key Clues */}
                        {cachedTranslation.keyClues.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-bold text-slate-500 mr-1">
                              Từ khóa:
                            </span>
                            {cachedTranslation.keyClues.map((clue, cIdx) => (
                              <span
                                key={cIdx}
                                className="px-2 py-0.5 rounded-full bg-[#E8F0FE] text-[#0B57D0] text-[11px] font-semibold"
                              >
                                {clue}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Translated Matching Prompts if matching question */}
                        {q.type === 'matching' &&
                          q.matchingPrompts &&
                          cachedTranslation.translatedMatchingPrompts && (
                            <div className="space-y-1.5 bg-white border border-slate-200 rounded-lg p-3 text-xs">
                              <div className="font-bold text-slate-600 uppercase text-[10px]">
                                Tình huống ghép cặp đã dịch:
                              </div>
                              {q.matchingPrompts.map((mp) => (
                                <div key={mp.id} className="text-slate-800">
                                  <strong>{mp.id}.</strong>{' '}
                                  {cachedTranslation.translatedMatchingPrompts?.[mp.id] || mp.text}
                                </div>
                              ))}
                            </div>
                          )}

                        {/* Systematic Option-by-Option Breakdown (Translation + Why Right / Why Eliminated) */}
                        <div className="space-y-2">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Phân tích có hệ thống từng lựa chọn:
                          </div>
                          {q.options.map((opt) => {
                            const transOpt = cachedTranslation.translatedOptions[opt.id];
                            const bd = cachedTranslation.optionBreakdowns[opt.id];
                            const isRightOpt = q.correctAnswer?.includes(opt.id) ?? bd?.isCorrect;

                            return (
                              <div
                                key={opt.id}
                                className={`p-3 rounded-lg border text-xs space-y-1 ${
                                  isRightOpt
                                    ? 'bg-emerald-50/70 border-emerald-200'
                                    : 'bg-white border-slate-200'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="font-semibold text-[#1F1F1F]">
                                    <span className="mr-1.5">{opt.id}.</span>
                                    {transOpt || opt.text}
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                                      isRightOpt
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-rose-100 text-rose-800'
                                    }`}
                                  >
                                    {isRightOpt ? '✓ CHỌN' : '✗ LOẠI'}
                                  </span>
                                </div>
                                {bd?.reason && (
                                  <p className="text-slate-700 leading-relaxed">{bd.reason}</p>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Exam Trap Callout */}
                        {cachedTranslation.examTrap && (
                          <div className="bg-amber-50 border-l-4 border-[#FF9900] rounded-r p-3 text-xs text-slate-800 leading-relaxed">
                            <strong className="text-[#9A3412]">Bẫy thi &amp; Mẹo nhớ: </strong>
                            {cachedTranslation.examTrap}
                          </div>
                        )}
                      </div>
                    ) : translationEngine === 'chrome-native' ? (
                      <div className="space-y-3.5">
                        <div lang="en" translate="yes" className="space-y-3.5">
                          {q.caseStudy && (
                            <div className="text-xs bg-blue-50 border border-blue-200 rounded p-2.5 text-slate-700 leading-relaxed">
                              <strong translate="no" className="notranslate block mb-1">
                                {q.caseStudy.title}:
                              </strong>
                              <FormattedExamText text={q.caseStudy.content} />
                            </div>
                          )}

                          <div className="text-sm font-medium text-[#1F1F1F] leading-relaxed">
                            <FormattedExamText text={q.prompt} />
                          </div>

                          {q.type === 'matching' && q.matchingPrompts ? (
                            <div className="grid grid-cols-1 gap-2 text-xs">
                              {q.matchingPrompts.map((mp) => {
                                const expected = q.correctMapping?.[mp.id];
                                const chosen = userAns?.mapping?.[mp.id];
                                const optText =
                                  q.options.find((o) => o.id === expected)?.text ?? '';
                                const ok = chosen === expected;
                                return (
                                  <div
                                    key={mp.id}
                                    className={`p-2.5 rounded border ${
                                      ok
                                        ? 'bg-emerald-50/50 border-emerald-200'
                                        : 'bg-rose-50/50 border-rose-200'
                                    }`}
                                  >
                                    <div className="font-semibold text-slate-800">
                                      <span translate="no" className="notranslate mr-1">
                                        {mp.id}.
                                      </span>
                                      <span>{mp.text}</span>
                                    </div>
                                    <div className="mt-1">
                                      <span translate="no" className="notranslate">
                                        Bạn chọn: <strong>{chosen || '—'}</strong> · Đáp án đúng:{' '}
                                        <strong className="text-emerald-700">{expected}</strong> (
                                      </span>
                                      <span className="text-emerald-700 font-semibold">
                                        {optText}
                                      </span>
                                      <span translate="no" className="notranslate">
                                        )
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="space-y-1.5 text-xs sm:text-sm">
                              {q.options.map((opt) => {
                                const isRightOpt = q.correctAnswer?.includes(opt.id);
                                const isUserOpt =
                                  q.type === 'ordering'
                                    ? false
                                    : userAns?.selected?.includes(opt.id);
                                return (
                                  <div
                                    key={opt.id}
                                    className={`px-3 py-2 rounded border flex items-start justify-between gap-2 ${
                                      isRightOpt
                                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-medium'
                                        : isUserOpt
                                          ? 'bg-rose-50 border-rose-300 text-rose-950'
                                          : 'bg-white border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    <div className="flex-1 flex items-start gap-1.5 min-w-0">
                                      <strong translate="no" className="notranslate shrink-0">
                                        {opt.id}.
                                      </strong>
                                      <div className="flex-1 min-w-0">
                                        <FormattedExamText text={opt.text} compact />
                                      </div>
                                    </div>
                                    {isRightOpt && (
                                      <span
                                        translate="no"
                                        className="notranslate text-[11px] font-bold text-emerald-700 shrink-0"
                                      >
                                        ✓ Đáp án đúng
                                      </span>
                                    )}
                                    {!isRightOpt && isUserOpt && (
                                      <span
                                        translate="no"
                                        className="notranslate text-[11px] font-bold text-rose-700 shrink-0"
                                      >
                                        ✗ Bạn chọn
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {q.explanation &&
                            (isLikelyVietnamese(q.explanation) ? (
                              <div
                                translate="no"
                                className="notranslate bg-amber-50/80 border-l-4 border-[#FF9900] rounded-r p-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed space-y-1.5"
                              >
                                <strong className="text-[#9A3412] block">Giải thích:</strong>
                                <FormattedExamText text={q.explanation} />
                              </div>
                            ) : (
                              <div
                                lang="en"
                                translate="yes"
                                className="bg-amber-50/80 border-l-4 border-[#FF9900] rounded-r p-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed space-y-1.5"
                              >
                                <strong
                                  translate="no"
                                  className="notranslate text-[#9A3412] block"
                                >
                                  Giải thích:
                                </strong>
                                <FormattedExamText text={q.explanation} />
                              </div>
                            ))}
                        </div>

                        <div
                          translate="no"
                          className="notranslate no-print flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70 text-[11px] text-slate-500"
                        >
                          <span>Cần giải thích sâu tại sao loại từng đáp án sai A/B/C/D?</span>
                          <button
                            type="button"
                            disabled={isTranslating}
                            onClick={() => handleTranslateQuestion(q)}
                            className="inline-flex items-center gap-1 font-bold text-[#0B57D0] hover:underline cursor-pointer disabled:opacity-50"
                          >
                            <GeminiSparkleIcon className="w-3 h-3" />
                            <span>Phân tích sâu bằng Gemini</span>
                          </button>
                        </div>
                      </div>
                    ) : freeTrans ? (
                      <div translate="no" className="notranslate space-y-3.5">
                        {freeTrans.translatedCaseStudy && (
                          <div className="text-xs bg-blue-50 border border-blue-200 rounded p-2.5 text-slate-700 leading-relaxed">
                            <strong>Tình huống (Case Study):</strong>{' '}
                            {freeTrans.translatedCaseStudy}
                          </div>
                        )}

                        <p className="text-sm font-medium text-[#1F1F1F] leading-relaxed">
                          {freeTrans.translatedPrompt}
                        </p>

                        {q.type === 'matching' && q.matchingPrompts ? (
                          <div className="grid grid-cols-1 gap-2 text-xs">
                            {q.matchingPrompts.map((mp) => {
                              const expected = q.correctMapping?.[mp.id];
                              const chosen = userAns?.mapping?.[mp.id];
                              const optTransText = expected
                                ? freeTrans.translatedOptions[expected] ||
                                  q.options.find((o) => o.id === expected)?.text ||
                                  ''
                                : '';
                              const ok = chosen === expected;
                              return (
                                <div
                                  key={mp.id}
                                  className={`p-2.5 rounded border ${
                                    ok
                                      ? 'bg-emerald-50/50 border-emerald-200'
                                      : 'bg-rose-50/50 border-rose-200'
                                  }`}
                                >
                                  <div className="font-semibold text-slate-800">
                                    {mp.id}. {freeTrans.translatedMatchingPrompts?.[mp.id] || mp.text}
                                  </div>
                                  <div className="mt-1">
                                    Bạn chọn: <strong>{chosen || '—'}</strong> · Đáp án đúng:{' '}
                                    <strong className="text-emerald-700">
                                      {expected} ({optTransText})
                                    </strong>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="space-y-1.5 text-xs sm:text-sm">
                            {q.options.map((opt) => {
                              const isRightOpt = q.correctAnswer?.includes(opt.id);
                              const isUserOpt =
                                q.type === 'ordering'
                                  ? false
                                  : userAns?.selected?.includes(opt.id);
                              return (
                                <div
                                  key={opt.id}
                                  className={`px-3 py-2 rounded border flex items-center justify-between gap-2 ${
                                    isRightOpt
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-medium'
                                      : isUserOpt
                                        ? 'bg-rose-50 border-rose-300 text-rose-950'
                                        : 'bg-white border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <span>
                                    <strong className="mr-1.5">{opt.id}.</strong>
                                    {freeTrans.translatedOptions[opt.id] || opt.text}
                                  </span>
                                  {isRightOpt && (
                                    <span className="text-[11px] font-bold text-emerald-700 shrink-0">
                                      ✓ Đáp án đúng
                                    </span>
                                  )}
                                  {!isRightOpt && isUserOpt && (
                                    <span className="text-[11px] font-bold text-rose-700 shrink-0">
                                      ✗ Bạn chọn
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {(freeTrans.translatedExplanation || q.explanation) && (
                          <div className="bg-amber-50/80 border-l-4 border-[#FF9900] rounded-r p-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed space-y-1.5">
                            <strong className="text-[#9A3412] block">Giải thích:</strong>
                            <FormattedExamText
                              text={freeTrans.translatedExplanation || q.explanation}
                            />
                          </div>
                        )}

                        <div className="no-print flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70 text-[11px] text-slate-500">
                          <span>Cần giải thích sâu tại sao loại từng đáp án sai A/B/C/D?</span>
                          <button
                            type="button"
                            disabled={isTranslating}
                            onClick={() => handleTranslateQuestion(q)}
                            className="inline-flex items-center gap-1 font-bold text-[#0B57D0] hover:underline cursor-pointer disabled:opacity-50"
                          >
                            <GeminiSparkleIcon className="w-3 h-3" />
                            <span>Phân tích sâu bằng Gemini</span>
                          </button>
                        </div>
                      </div>
                    ) : isFreeTranslating ? (
                      <div translate="no" className="notranslate space-y-3">
                        <div className="rounded-lg border border-[#D2E3FC] bg-[#E8F0FE]/60 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#0B57D0]">
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          <span>
                            Đang tự động dịch câu {q.number} sang {nativeLangMeta.name} (0 AI)...
                          </span>
                        </div>
                        {q.explanation && (
                          <div className="bg-amber-50/80 border-l-4 border-[#FF9900] rounded-r p-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed space-y-1.5">
                            <strong className="text-[#9A3412] block">Giải thích có sẵn:</strong>
                            <FormattedExamText text={q.explanation} />
                          </div>
                        )}
                      </div>
                    ) : (
                      <div translate="no" className="notranslate space-y-3">
                        {q.explanation && (
                          <div className="bg-amber-50/80 border-l-4 border-[#FF9900] rounded-r p-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed space-y-1.5">
                            <strong className="text-[#9A3412] block">Giải thích có sẵn:</strong>
                            <FormattedExamText text={q.explanation} />
                          </div>
                        )}

                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center space-y-2.5">
                          <p className="text-xs text-slate-600">
                            Dịch câu hỏi + đáp án sang <strong>{nativeLangMeta.name}</strong> miễn
                            phí (không cần Gemini Key), hoặc dùng Gemini khi cần phân tích loại trừ
                            sâu từng phương án.
                          </p>
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            <button
                              type="button"
                              disabled={isFreeTranslating}
                              onClick={() => handleManualFreeTranslate(q)}
                              className="no-print inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer transition"
                            >
                              <Languages className="w-3.5 h-3.5" />
                              <span>Dịch nhanh (0 AI)</span>
                            </button>
                            <button
                              type="button"
                              disabled={isTranslating}
                              onClick={() => handleTranslateQuestion(q)}
                              className="no-print inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-bold cursor-pointer transition"
                            >
                              <GeminiSparkleIcon className="w-3.5 h-3.5" />
                              <span>
                                {aiSettings.apiKey.trim()
                                  ? 'Phân tích sâu (Gemini)'
                                  : 'Phân tích sâu (Cần Gemini Key)'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
};
