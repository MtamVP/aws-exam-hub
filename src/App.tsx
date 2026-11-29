import React, { useCallback, useMemo, useState } from 'react';
import { BUILTIN_EXAMS } from './data/exams';
import { Exam, ExamAttempt, ExamMode, ExamSession } from './types/exam';
import { calculateExamResult } from './utils/scoring';
import {
  clearActiveSession,
  loadActiveSessions,
  loadAttempts,
  loadCandidateName,
  loadCustomExams,
  parseSessionImportJson,
  saveActiveSession,
  saveAttempts,
  saveCandidateName,
  saveCustomExams,
} from './utils/storage';
import { Dashboard } from './components/Dashboard';
import { ExamLobby } from './components/ExamLobby';
import { ExamRunner } from './components/ExamRunner';
import { ScoreReport } from './components/ScoreReport';
import { ImportExamModal } from './components/ImportExamModal';

type ViewState =
  | { name: 'dashboard' }
  | { name: 'lobby'; examId: string }
  | { name: 'running'; examId: string }
  | { name: 'report'; attemptId: string };

export const App: React.FC = () => {
  const [customExams, setCustomExams] = useState<Exam[]>(() => loadCustomExams());
  const [attempts, setAttempts] = useState<ExamAttempt[]>(() => loadAttempts());
  const [activeSessions, setActiveSessions] = useState<Record<string, ExamSession>>(() =>
    loadActiveSessions(),
  );
  const [candidateName, setCandidateName] = useState<string>(
    () => loadCandidateName() || 'AWS Candidate',
  );
  const [view, setView] = useState<ViewState>({ name: 'dashboard' });
  const [importModalTab, setImportModalTab] = useState<'pdf' | 'json' | 'prompt' | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const allExams = useMemo(() => [...BUILTIN_EXAMS, ...customExams], [customExams]);

  const findExam = useCallback(
    (examId: string) => allExams.find((e) => e.id === examId),
    [allExams],
  );

  const handleStartNewExam = (
    exam: Exam,
    name: string,
    mode: ExamMode,
    questionSubset?: number[],
  ) => {
    const cleanName = name.trim() || 'AWS Candidate';
    setCandidateName(cleanName);
    saveCandidateName(cleanName);

    const newSession: ExamSession = {
      examId: exam.id,
      candidateName: cleanName,
      mode,
      startedAt: new Date().toISOString(),
      remainingSeconds: exam.timeAllowedMinutes * 60,
      currentQuestionIndex: 0,
      answers: {},
      flagged: [],
      strikethroughs: {},
      scratchpad: '',
      questionFilterSubset: questionSubset,
    };

    saveActiveSession(newSession);
    setActiveSessions((prev) => ({ ...prev, [exam.id]: newSession }));
    setView({ name: 'running', examId: exam.id });
  };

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
        <Dashboard
          exams={allExams}
          attempts={attempts}
          activeSessions={activeSessions}
          statusBanner={statusBanner}
          onDismissBanner={() => setStatusBanner(null)}
          onImportSessionFile={handleImportSessionFile}
          onSelectExam={(exam) => setView({ name: 'lobby', examId: exam.id })}
          onResumeSession={(exam) => setView({ name: 'running', examId: exam.id })}
          onDiscardSession={handleDiscardSession}
          onOpenImportModal={(tab = 'pdf') => setImportModalTab(tab)}
          onDeleteCustomExam={handleDeleteCustomExam}
          onViewAttemptReport={(att) => setView({ name: 'report', attemptId: att.id })}
          onDeleteAttempt={handleDeleteAttempt}
        />
      )}

      {view.name === 'lobby' &&
        (() => {
          const exam = findExam(view.examId);
          if (!exam) {
            setView({ name: 'dashboard' });
            return null;
          }
          return (
            <ExamLobby
              exam={exam}
              defaultCandidateName={candidateName}
              onBack={() => setView({ name: 'dashboard' })}
              onStartExam={(name, mode) => handleStartNewExam(exam, name, mode)}
            />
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
            <ExamRunner
              exam={exam}
              session={session}
              onUpdateSession={handleUpdateSession}
              onSubmitSession={handleSubmitSession}
              onSaveAndExit={handleSaveAndExit}
            />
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
              onBackToDashboard={() => setView({ name: 'dashboard' })}
              onRetakeFull={() => handleStartNewExam(exam, attempt.candidateName, attempt.mode)}
              onPracticeIncorrect={(missedNums) =>
                handleStartNewExam(exam, attempt.candidateName, 'practice', missedNums)
              }
            />
          );
        })()}

      {importModalTab && (
        <ImportExamModal
          initialTab={importModalTab}
          onClose={() => setImportModalTab(null)}
          onImportExams={handleImportExams}
        />
      )}
    </>
  );
};

export default App;
