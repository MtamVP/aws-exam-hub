import React, { Suspense, lazy, useCallback, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { BUILTIN_EXAM_METAS, loadBuiltinExamById } from './data/exams/meta';
import saaExamsMeta from './data/generated/saa-exams-meta.json';
import { AiQuestionContext, AiSettings } from './types/ai';
import { loadAiSettings } from './utils/aiClient';
import {
  BookmarkEntry,
  Exam,
  ExamAttempt,
  ExamLaunchConfig,
  ExamSession,
} from './types/exam';
import {
  buildOptionOrderMap,
  buildQuestionOrder,
  computeTimeAllowedSeconds,
} from './utils/examBuilder';
import { calculateExamResult } from './utils/scoring';
import {
  clearActiveSession,
  loadActiveSessions,
  loadAttempts,
  loadBookmarks,
  loadCandidateName,
  loadCustomExams,
  parseSessionImportJson,
  saveActiveSession,
  saveAttempts,
  saveBookmarks,
  saveCandidateName,
  saveCustomExams,
} from './utils/storage';
import { Dashboard } from './components/Dashboard';
import { GeminiSparkleIcon } from './components/GeminiSparkleIcon';
import type { AiAutoPromptRequest } from './components/AiTutorSidebar';

const ExamLobby = lazy(() =>
  import('./components/ExamLobby').then((m) => ({ default: m.ExamLobby })),
);
const ExamRunner = lazy(() =>
  import('./components/ExamRunner').then((m) => ({ default: m.ExamRunner })),
);
const ScoreReport = lazy(() =>
  import('./components/ScoreReport').then((m) => ({ default: m.ScoreReport })),
);
const ImportExamModal = lazy(() =>
  import('./components/ImportExamModal').then((m) => ({ default: m.ImportExamModal })),
);
const AiTutorSidebar = lazy(() =>
  import('./components/AiTutorSidebar').then((m) => ({ default: m.AiTutorSidebar })),
);

const LazyFallback: React.FC<{ label?: string }> = ({ label = 'Đang tải giao diện...' }) => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-600 p-8">
    <Loader2 className="w-7 h-7 animate-spin text-[#0073BB]" />
    <span className="text-sm font-semibold">{label}</span>
  </div>
);

type ViewState =
  | { name: 'dashboard' }
  | { name: 'lobby'; examId: string; preset?: Partial<ExamLaunchConfig> }
  | { name: 'running'; examId: string }
  | { name: 'report'; attemptId: string };

export const App: React.FC = () => {
  const [customExams, setCustomExams] = useState<Exam[]>(() => loadCustomExams());
  const [attempts, setAttempts] = useState<ExamAttempt[]>(() => loadAttempts());
  const [activeSessions, setActiveSessions] = useState<Record<string, ExamSession>>(() =>
    loadActiveSessions(),
  );
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>(() => loadBookmarks());
  const [candidateName, setCandidateName] = useState<string>(
    () => loadCandidateName() || 'AWS Candidate',
  );
  const [view, setView] = useState<ViewState>({ name: 'dashboard' });
  const [importModalTab, setImportModalTab] = useState<'pdf' | 'json' | 'prompt' | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [aiSidebarOpen, setAiSidebarOpen] = useState(false);
  const [aiSidebarMounted, setAiSidebarMounted] = useState(false);
  const [aiContext, setAiContext] = useState<AiQuestionContext | null>(null);
  const [aiAutoPrompt, setAiAutoPrompt] = useState<AiAutoPromptRequest | null>(null);
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => loadAiSettings());
  const [geminiSettingsSignal, setGeminiSettingsSignal] = useState(0);
  const [loadedExams, setLoadedExams] = useState<Record<string, Exam>>({});
  const loadedExamsRef = useRef<Record<string, Exam>>({});
  const inflightExamLoadsRef = useRef<Map<string, Promise<Exam | null>>>(new Map());
  const [loadingExamId, setLoadingExamId] = useState<string | null>(null);

  const openAiSidebar = useCallback(() => {
    setAiSidebarMounted(true);
    setAiSidebarOpen(true);
  }, []);

  const allExams = useMemo(
    () =>
      [...BUILTIN_EXAM_METAS, ...(saaExamsMeta as Exam[]), ...customExams].map(
        (e) => loadedExams[e.id] ?? e,
      ),
    [loadedExams, customExams],
  );

  const findExam = useCallback(
    (examId: string) => allExams.find((e) => e.id === examId),
    [allExams],
  );

  const ensureExamLoaded = useCallback(
    async (examId: string): Promise<Exam | null> => {
      const cached = loadedExamsRef.current[examId];
      if (cached && cached.questions.length > 0) return cached;

      const candidate =
        [...BUILTIN_EXAM_METAS, ...(saaExamsMeta as Exam[]), ...customExams].find(
          (e) => e.id === examId,
        ) ?? null;
      if (!candidate) return null;
      if (candidate.questions.length > 0) return candidate;

      const inflight = inflightExamLoadsRef.current.get(examId);
      if (inflight) return inflight;

      const loadPromise = (async (): Promise<Exam | null> => {
        try {
          let fullExam: Exam | null = null;
          if (candidate.lazyDataUrl) {
            const res = await fetch(candidate.lazyDataUrl);
            if (!res.ok) {
              throw new Error(`Không thể tải dữ liệu đề thi (${res.status})`);
            }
            const parsed = (await res.json()) as Exam;
            if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
              throw new Error('Dữ liệu đề thi trống hoặc không hợp lệ.');
            }
            fullExam = { ...parsed, lazyDataUrl: candidate.lazyDataUrl };
          } else {
            fullExam = await loadBuiltinExamById(examId);
          }

          if (fullExam && fullExam.questions.length > 0) {
            loadedExamsRef.current = { ...loadedExamsRef.current, [examId]: fullExam };
            setLoadedExams((prev) => ({ ...prev, [examId]: fullExam! }));
            return fullExam;
          }
          return null;
        } finally {
          inflightExamLoadsRef.current.delete(examId);
        }
      })();

      inflightExamLoadsRef.current.set(examId, loadPromise);
      return loadPromise;
    },
    [customExams],
  );

  const ensureExamsLoaded = useCallback(
    async (examIds: string[]): Promise<Record<string, Exam>> => {
      const uniqueIds = Array.from(new Set(examIds));
      const results = await Promise.all(
        uniqueIds.map(async (id) => {
          const loaded = await ensureExamLoaded(id);
          return [id, loaded] as const;
        }),
      );
      const map: Record<string, Exam> = {};
      for (const [id, exam] of results) {
        if (exam) map[id] = exam;
      }
      return map;
    },
    [ensureExamLoaded],
  );

  const openWithLoadedExam = useCallback(
    async (examId: string, nextView: ViewState) => {
      const existing = findExam(examId);
      if (existing && existing.questions.length > 0) {
        setView(nextView);
        return;
      }
      setLoadingExamId(examId);
      setStatusBanner(null);
      try {
        const loaded = await ensureExamLoaded(examId);
        if (!loaded) {
          throw new Error('Không tìm thấy dữ liệu câu hỏi của đề thi này.');
        }
        setView(nextView);
      } catch (err) {
        setStatusBanner({
          type: 'error',
          text: err instanceof Error ? err.message : 'Không thể tải dữ liệu đề thi.',
        });
      } finally {
        setLoadingExamId((cur) => (cur === examId ? null : cur));
      }
    },
    [ensureExamLoaded, findExam],
  );

  const isBookmarked = useCallback(
    (examId: string, questionNumber: number) =>
      bookmarks.some((b) => b.examId === examId && b.questionNumber === questionNumber),
    [bookmarks],
  );

  const handleToggleBookmark = useCallback(
    (examId: string, questionNumber: number) => {
      setBookmarks((prev) => {
        const exists = prev.some(
          (b) => b.examId === examId && b.questionNumber === questionNumber,
        );
        const next = exists
          ? prev.filter(
              (b) => !(b.examId === examId && b.questionNumber === questionNumber),
            )
          : [
              { examId, questionNumber, savedAt: new Date().toISOString() },
              ...prev,
            ];
        saveBookmarks(next);
        return next;
      });
    },
    [],
  );

  const handleStartNewExam = useCallback((rawExam: Exam, config: ExamLaunchConfig) => {
    const exam = loadedExamsRef.current[rawExam.id] ?? rawExam;
    const cleanName = config.candidateName.trim() || 'AWS Candidate';
    setCandidateName(cleanName);
    saveCandidateName(cleanName);

    const questionOrder = buildQuestionOrder(exam, config);
    const optionOrderMap = buildOptionOrderMap(
      exam,
      questionOrder,
      config.shuffleOptions,
    );
    const { timeAllowedSeconds, untimed } = computeTimeAllowedSeconds(
      exam,
      questionOrder.length,
      config.timePreset,
    );

    const newSession: ExamSession = {
      examId: exam.id,
      candidateName: cleanName,
      mode: config.mode,
      startedAt: new Date().toISOString(),
      remainingSeconds: timeAllowedSeconds,
      currentQuestionIndex: 0,
      answers: {},
      flagged: [],
      strikethroughs: {},
      scratchpad: '',
      questionFilterSubset: questionOrder,
      questionOrder,
      optionOrderMap,
      untimed,
      elapsedSeconds: 0,
      timeAllowedSeconds,
      configSummary: {
        shuffleQuestions: config.shuffleQuestions,
        shuffleOptions: config.shuffleOptions,
        timePreset: config.timePreset,
        domainFilterCount: config.selectedDomains.length,
      },
    };

    saveActiveSession(newSession);
    setActiveSessions((prev) => ({ ...prev, [exam.id]: newSession }));
    setView({ name: 'running', examId: exam.id });
  }, []);

  const handleUpdateSession = useCallback((updated: ExamSession) => {
    saveActiveSession(updated);
    setActiveSessions((prev) => ({ ...prev, [updated.examId]: updated }));
  }, []);

  const handleSubmitSession = useCallback(
    (finalSession: ExamSession) => {
      const exam = findExam(finalSession.examId);
      if (!exam) return;

      const attempt = calculateExamResult(exam, finalSession);
      const nextAttempts = [attempt, ...attempts];
      setAttempts(nextAttempts);
      saveAttempts(nextAttempts);

      clearActiveSession(exam.id);
      setActiveSessions((prev) => {
        const copy = { ...prev };
        delete copy[exam.id];
        return copy;
      });

      setView({ name: 'report', attemptId: attempt.id });
    },
    [attempts, findExam],
  );

  const handleSaveAndExit = useCallback((session: ExamSession) => {
    saveActiveSession(session);
    setActiveSessions((prev) => ({ ...prev, [session.examId]: session }));
    setView({ name: 'dashboard' });
  }, []);

  const handleDiscardSession = useCallback((examId: string) => {
    clearActiveSession(examId);
    setActiveSessions((prev) => {
      const copy = { ...prev };
      delete copy[examId];
      return copy;
    });
  }, []);

  const handleImportExams = useCallback(
    (newExams: Exam[]) => {
      const updated = [...newExams, ...customExams];
      setCustomExams(updated);
      saveCustomExams(updated);
      setStatusBanner({
        type: 'success',
        text: `Đã thêm ${newExams.length} đề thi mới vào Dashboard!`,
      });
    },
    [customExams],
  );

  const handleDeleteCustomExam = useCallback(
    (examId: string) => {
      const updated = customExams.filter((e) => e.id !== examId);
      setCustomExams(updated);
      saveCustomExams(updated);
      handleDiscardSession(examId);
    },
    [customExams, handleDiscardSession],
  );

  const handleDeleteAttempt = useCallback(
    (attemptId: string) => {
      const updated = attempts.filter((a) => a.id !== attemptId);
      setAttempts(updated);
      saveAttempts(updated);
    },
    [attempts],
  );

  const handleImportSessionFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const { exam, session, shouldSaveCustomExam } = parseSessionImportJson(text, allExams);
        if (shouldSaveCustomExam) {
          const updatedCustom = [exam, ...customExams];
          setCustomExams(updatedCustom);
          saveCustomExams(updatedCustom);
        } else if (exam.questions.length === 0) {
          const full = await ensureExamLoaded(exam.id);
          if (!full) {
            throw new Error(`Không thể tải dữ liệu câu hỏi cho đề ${exam.code}.`);
          }
        }
        saveActiveSession(session);
        setActiveSessions((prev) => ({ ...prev, [exam.id]: session }));
        setStatusBanner(null);
        setView({ name: 'running', examId: exam.id });
      } catch (err) {
        setStatusBanner({
          type: 'error',
          text: err instanceof Error ? err.message : 'Không thể nhập file phiên làm bài.',
        });
      }
    },
    [allExams, customExams, ensureExamLoaded],
  );

  const hasApiKey = Boolean(aiSettings.apiKey?.trim());

  return (
    <>
      {view.name === 'dashboard' && (
        <div translate="no" className="notranslate">
          <Dashboard
            exams={allExams}
            loadingExamId={loadingExamId}
            attempts={attempts}
            activeSessions={activeSessions}
            bookmarks={bookmarks}
            statusBanner={statusBanner}
            onDismissBanner={() => setStatusBanner(null)}
            onImportSessionFile={handleImportSessionFile}
            onEnsureExamLoaded={ensureExamLoaded}
            onEnsureExamsLoaded={ensureExamsLoaded}
            onSelectExam={(exam, preset) =>
              void openWithLoadedExam(exam.id, { name: 'lobby', examId: exam.id, preset })
            }
            onResumeSession={(exam) =>
              void openWithLoadedExam(exam.id, { name: 'running', examId: exam.id })
            }
            onDiscardSession={handleDiscardSession}
            onOpenImportModal={(tab = 'pdf') => setImportModalTab(tab)}
            onDeleteCustomExam={handleDeleteCustomExam}
            onViewAttemptReport={(att) =>
              void openWithLoadedExam(att.examId, { name: 'report', attemptId: att.id })
            }
            onDeleteAttempt={handleDeleteAttempt}
            onToggleBookmark={handleToggleBookmark}
            onAskAiTopic={(_title, prompt) => {
              setAiContext(null);
              setAiAutoPrompt({
                id: `learn_${Date.now()}`,
                text: prompt,
                spoilerFree: false,
              });
              openAiSidebar();
            }}
          />
        </div>
      )}

      {view.name === 'lobby' &&
        (() => {
          const exam = findExam(view.examId);
          if (!exam) {
            setView({ name: 'dashboard' });
            return null;
          }
          return (
            <div translate="no" className="notranslate">
              <Suspense fallback={<LazyFallback label="Đang mở phòng chờ thi..." />}>
                <ExamLobby
                  exam={exam}
                  defaultCandidateName={candidateName}
                  initialPreset={view.preset}
                  onBack={() => setView({ name: 'dashboard' })}
                  onStartExam={(config) => handleStartNewExam(exam, config)}
                />
              </Suspense>
            </div>
          );
        })()}

      {view.name === 'running' &&
        (() => {
          const exam = findExam(view.examId);
          const session = activeSessions[view.examId];
          if (!exam || !session) {
            setView({ name: 'dashboard' });
            return null;
          }
          return (
            <div translate="no" className="notranslate">
              <Suspense fallback={<LazyFallback label="Đang khởi tạo bài thi..." />}>
                <ExamRunner
                  exam={exam}
                  session={session}
                  isBookmarked={isBookmarked}
                  onToggleBookmark={handleToggleBookmark}
                  onUpdateSession={handleUpdateSession}
                  onSubmitSession={handleSubmitSession}
                  onSaveAndExit={handleSaveAndExit}
                  onSyncAiContext={setAiContext}
                  onOpenAiTutor={openAiSidebar}
                />
              </Suspense>
            </div>
          );
        })()}

      {view.name === 'report' &&
        (() => {
          const attempt = attempts.find((a) => a.id === view.attemptId);
          const exam = attempt ? findExam(attempt.examId) : undefined;
          if (!attempt || !exam) {
            setView({ name: 'dashboard' });
            return null;
          }
          return (
            <Suspense fallback={<LazyFallback label="Đang tải báo cáo điểm số..." />}>
              <ScoreReport
                exam={exam}
                attempt={attempt}
                aiSettings={aiSettings}
                onUpdateAiSettings={setAiSettings}
                onOpenGeminiSettings={() => {
                  setGeminiSettingsSignal((n) => n + 1);
                  openAiSidebar();
                }}
                isBookmarked={isBookmarked}
                onToggleBookmark={handleToggleBookmark}
                onBackToDashboard={() => setView({ name: 'dashboard' })}
                onRetakeFull={() =>
                  handleStartNewExam(exam, {
                    candidateName: attempt.candidateName,
                    mode: attempt.mode,
                    shuffleQuestions: attempt.configSummary?.shuffleQuestions ?? false,
                    shuffleOptions: attempt.configSummary?.shuffleOptions ?? false,
                    selectedDomains: [],
                    questionLimit: 'all',
                    timePreset:
                      attempt.configSummary?.timePreset === 'esl30' ||
                      attempt.configSummary?.timePreset === 'fast' ||
                      attempt.configSummary?.timePreset === 'untimed'
                        ? attempt.configSummary.timePreset
                        : 'standard',
                  })
                }
                onPracticeIncorrect={(missedNums) =>
                  handleStartNewExam(exam, {
                    candidateName: attempt.candidateName,
                    mode: 'practice',
                    shuffleQuestions: true,
                    shuffleOptions: true,
                    selectedDomains: [],
                    questionLimit: 'all',
                    timePreset: 'untimed',
                    customQuestionSubset: missedNums,
                  })
                }
                onAskAiQuestion={(q, userAns) => {
                  setAiContext({
                    examCode: exam.code,
                    examTitle: exam.title,
                    question: q,
                    userAnswer: userAns,
                    isStrictExam: false,
                    revealOfficialAnswer: true,
                  });
                  setAiAutoPrompt({
                    id: `ask_${exam.id}_${q.number}_${Date.now()}`,
                    text: `Giải thích chi tiết Question ${q.number}: tại sao đáp án đúng lại đúng, tại sao các lựa chọn còn lại sai và mẹo nhớ nhanh cho kỳ thi ${exam.code}.`,
                    spoilerFree: false,
                  });
                  openAiSidebar();
                }}
              />
            </Suspense>
          );
        })()}

      {importModalTab && (
        <div translate="no" className="notranslate">
          <Suspense fallback={null}>
            <ImportExamModal
              initialTab={importModalTab}
              onClose={() => setImportModalTab(null)}
              onImportExams={handleImportExams}
            />
          </Suspense>
        </div>
      )}

      <div translate="no" className="notranslate">
        {!aiSidebarMounted ? (
          <button
            type="button"
            onClick={openAiSidebar}
            aria-label="Mở Gemini AWS Tutor"
            title={
              hasApiKey
                ? 'Mở Gemini AWS Tutor (Đã kết nối)'
                : 'Mở Gemini AWS Tutor (Chưa nhập API Key)'
            }
            className="no-print fixed bottom-3 right-3 z-40 w-10 h-10 rounded-full bg-white hover:bg-[#F8FAFD] shadow-md border border-slate-200 flex items-center justify-center transition hover:shadow-lg hover:scale-105 cursor-pointer"
          >
            <GeminiSparkleIcon className="w-5 h-5" />
            <span
              className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                hasApiKey ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
          </button>
        ) : (
          <Suspense fallback={null}>
            <AiTutorSidebar
              isOpen={aiSidebarOpen}
              onToggleOpen={setAiSidebarOpen}
              questionContext={view.name === 'dashboard' || view.name === 'lobby' ? null : aiContext}
              autoPrompt={aiAutoPrompt}
              onConsumeAutoPrompt={() => setAiAutoPrompt(null)}
              settingsOpenSignal={geminiSettingsSignal}
              externalSettings={aiSettings}
              onSettingsChange={setAiSettings}
            />
          </Suspense>
        )}
      </div>
    </>
  );
};

export default App;
