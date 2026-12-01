import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BUILTIN_EXAMS } from './data/exams';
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
import { ExamLobby } from './components/ExamLobby';
import { ExamRunner } from './components/ExamRunner';
import { ScoreReport } from './components/ScoreReport';
import { ImportExamModal } from './components/ImportExamModal';
import { AiAutoPromptRequest, AiTutorSidebar } from './components/AiTutorSidebar';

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
  const [aiContext, setAiContext] = useState<AiQuestionContext | null>(null);
  const [aiAutoPrompt, setAiAutoPrompt] = useState<AiAutoPromptRequest | null>(null);
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => loadAiSettings());
  const [geminiSettingsSignal, setGeminiSettingsSignal] = useState(0);
  const [saaExams, setSaaExams] = useState<Exam[]>([]);
  const [loadingSaaExams, setLoadingSaaExams] = useState(true);

  useEffect(() => {
    let cancelled = false;
    import('./data/generated/saa-exams.json')
      .then((mod) => {
        if (!cancelled) {
          setSaaExams((mod.default ?? []) as Exam[]);
          setLoadingSaaExams(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingSaaExams(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const allExams = useMemo(
    () => [...BUILTIN_EXAMS, ...saaExams, ...customExams],
    [saaExams, customExams],
  );

  const findExam = useCallback(
    (examId: string) => allExams.find((e) => e.id === examId),
    [allExams],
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

  const handleStartNewExam = useCallback((exam: Exam, config: ExamLaunchConfig) => {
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
    [allExams, customExams],
  );

  return (
    <>
      {view.name === 'dashboard' && (
        <div translate="no" className="notranslate">
          <Dashboard
            exams={allExams}
            loadingExtraExams={loadingSaaExams}
            attempts={attempts}
            activeSessions={activeSessions}
            bookmarks={bookmarks}
            statusBanner={statusBanner}
            onDismissBanner={() => setStatusBanner(null)}
            onImportSessionFile={handleImportSessionFile}
            onSelectExam={(exam, preset) =>
              setView({ name: 'lobby', examId: exam.id, preset })
            }
            onResumeSession={(exam) => setView({ name: 'running', examId: exam.id })}
            onDiscardSession={handleDiscardSession}
            onOpenImportModal={(tab = 'pdf') => setImportModalTab(tab)}
            onDeleteCustomExam={handleDeleteCustomExam}
            onViewAttemptReport={(att) => setView({ name: 'report', attemptId: att.id })}
            onDeleteAttempt={handleDeleteAttempt}
            onToggleBookmark={handleToggleBookmark}
            onAskAiTopic={(_title, prompt) => {
              setAiContext(null);
              setAiAutoPrompt({
                id: `learn_${Date.now()}`,
                text: prompt,
                spoilerFree: false,
              });
              setAiSidebarOpen(true);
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
              <ExamLobby
                exam={exam}
                defaultCandidateName={candidateName}
                initialPreset={view.preset}
                onBack={() => setView({ name: 'dashboard' })}
                onStartExam={(config) => handleStartNewExam(exam, config)}
              />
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
              <ExamRunner
                exam={exam}
                session={session}
                isBookmarked={isBookmarked}
                onToggleBookmark={handleToggleBookmark}
                onUpdateSession={handleUpdateSession}
                onSubmitSession={handleSubmitSession}
                onSaveAndExit={handleSaveAndExit}
                onSyncAiContext={setAiContext}
                onOpenAiTutor={() => setAiSidebarOpen(true)}
              />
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
            <ScoreReport
              exam={exam}
              attempt={attempt}
              aiSettings={aiSettings}
              onUpdateAiSettings={setAiSettings}
              onOpenGeminiSettings={() => {
                setGeminiSettingsSignal((n) => n + 1);
                setAiSidebarOpen(true);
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
                setAiSidebarOpen(true);
              }}
            />
          );
        })()}

      {importModalTab && (
        <div translate="no" className="notranslate">
          <ImportExamModal
            initialTab={importModalTab}
            onClose={() => setImportModalTab(null)}
            onImportExams={handleImportExams}
          />
        </div>
      )}

      <div translate="no" className="notranslate">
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
      </div>
    </>
  );
};

export default App;
