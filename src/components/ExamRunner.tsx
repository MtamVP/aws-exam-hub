import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Flag,
  Grid,
  HelpCircle,
  LayoutList,
  Moon,
  NotebookPen,
  Pause,
  Play,
  Save,
  Shuffle,
  Sparkles,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import { AiQuestionContext } from '../types/ai';
import { Exam, ExamQuestion, ExamSession, UserAnswer } from '../types/exam';
import {
  formatCorrectAnswer,
  formatDuration,
  gradeQuestion,
  isQuestionAnswered,
  isQuestionPartiallyAnswered,
} from '../utils/scoring';
import {
  downloadSessionJson,
  loadExamTheme,
  saveExamTheme,
} from '../utils/storage';
import { FormattedExamText } from './FormattedExamText';
import { QuestionWidget } from './QuestionWidget';
import { ItemReviewScreen } from './ItemReviewScreen';

interface ExamRunnerProps {
  exam: Exam;
  session: ExamSession;
  isBookmarked: (examId: string, qNum: number) => boolean;
  onToggleBookmark: (examId: string, qNum: number) => void;
  onUpdateSession: (session: ExamSession) => void;
  onSubmitSession: (finalSession: ExamSession) => void;
  onSaveAndExit: (session: ExamSession) => void;
  onSyncAiContext?: (ctx: AiQuestionContext | null) => void;
  onOpenAiTutor?: () => void;
}

export const ExamRunner: React.FC<ExamRunnerProps> = ({
  exam,
  session,
  isBookmarked,
  onToggleBookmark,
  onUpdateSession,
  onSubmitSession,
  onSaveAndExit,
  onSyncAiContext,
  onOpenAiTutor,
}) => {
  const [showTimer, setShowTimer] = useState(true);
  const [fontSizeIdx, setFontSizeIdx] = useState<0 | 1 | 2>(1);
  const [showNavigator, setShowNavigator] = useState(false);
  const [navFilter, setNavFilter] = useState<'all' | 'unanswered' | 'flagged'>('all');
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [showReviewScreen, setShowReviewScreen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => loadExamTheme() === 'dark');
  const [checkedQuestions, setCheckedQuestions] = useState<Record<number, boolean>>({});
  const [caseStudyExpanded, setCaseStudyExpanded] = useState(true);

  const activeQuestions = useMemo(() => {
    if (session.questionOrder && session.questionOrder.length > 0) {
      const byNum = new Map(exam.questions.map((q) => [q.number, q]));
      const ordered = session.questionOrder
        .map((n) => byNum.get(n))
        .filter((q): q is ExamQuestion => Boolean(q));
      if (ordered.length > 0) return ordered;
    }
    if (session.questionFilterSubset && session.questionFilterSubset.length > 0) {
      const set = new Set(session.questionFilterSubset);
      return exam.questions.filter((q) => set.has(q.number));
    }
    return exam.questions;
  }, [exam.questions, session.questionOrder, session.questionFilterSubset]);

  const currentIdx = Math.min(
    Math.max(0, session.currentQuestionIndex),
    Math.max(0, activeQuestions.length - 1),
  );
  const currentQuestion = activeQuestions[currentIdx];

  // Timer tick (freezes while paused; counts up in untimed mode, counts down + auto-submits at 0 otherwise)
  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      if (session.untimed) {
        onUpdateSession({
          ...session,
          elapsedSeconds: (session.elapsedSeconds ?? 0) + 1,
        });
      } else {
        onUpdateSession({
          ...session,
          remainingSeconds: Math.max(0, session.remainingSeconds - 1),
          elapsedSeconds: (session.elapsedSeconds ?? 0) + 1,
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPaused, session, onUpdateSession]);

  useEffect(() => {
    if (!session.untimed && session.remainingSeconds <= 0) {
      onSubmitSession(session);
    }
  }, [session, onSubmitSession]);

  // Sync live question context to BYOK AI Tutor Sidebar
  useEffect(() => {
    if (!onSyncAiContext || !currentQuestion) return;
    const isChecked =
      (session.mode === 'practice' || session.mode === 'review') &&
      Boolean(checkedQuestions[currentQuestion.number]);
    onSyncAiContext({
      examCode: exam.code,
      examTitle: exam.title,
      question: currentQuestion,
      userAnswer: session.answers[currentQuestion.number],
      isStrictExam: session.mode === 'exam' || session.mode === 'sprint',
      revealOfficialAnswer: isChecked,
    });
  }, [
    onSyncAiContext,
    exam.code,
    exam.title,
    currentQuestion,
    session.answers,
    session.mode,
    checkedQuestions,
  ]);

  const isFlagged = currentQuestion ? session.flagged.includes(currentQuestion.number) : false;

  const toggleFlag = useCallback(() => {
    if (!currentQuestion) return;
    const exists = session.flagged.includes(currentQuestion.number);
    const nextFlagged = exists
      ? session.flagged.filter((n) => n !== currentQuestion.number)
      : [...session.flagged, currentQuestion.number];
    onUpdateSession({ ...session, flagged: nextFlagged });
  }, [currentQuestion, session, onUpdateSession]);

  const handleChangeAnswer = useCallback(
    (ans: UserAnswer) => {
      if (!currentQuestion) return;
      onUpdateSession({
        ...session,
        answers: {
          ...session.answers,
          [currentQuestion.number]: ans,
        },
      });
    },
    [currentQuestion, session, onUpdateSession],
  );

  const handleClearAnswer = () => {
    if (!currentQuestion) return;
    const nextAnswers = { ...session.answers };
    delete nextAnswers[currentQuestion.number];
    onUpdateSession({ ...session, answers: nextAnswers });
  };

  const handleToggleStrikethrough = (optionId: string) => {
    if (!currentQuestion) return;
    const current = session.strikethroughs[currentQuestion.number] ?? [];
    const next = current.includes(optionId)
      ? current.filter((id) => id !== optionId)
      : [...current, optionId];
    onUpdateSession({
      ...session,
      strikethroughs: {
        ...session.strikethroughs,
        [currentQuestion.number]: next,
      },
    });
  };

  const goToIndex = useCallback(
    (idx: number) => {
      const clamped = Math.min(Math.max(0, idx), activeQuestions.length - 1);
      onUpdateSession({ ...session, currentQuestionIndex: clamped });
      setShowNavigator(false);
      setShowReviewScreen(false);
    },
    [activeQuestions.length, session, onUpdateSession],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (showReviewScreen || showScratchpad) return;

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
        return;
      }

      if (isPaused) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (currentIdx < activeQuestions.length - 1) goToIndex(currentIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentIdx > 0) goToIndex(currentIdx - 1);
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFlag();
      } else if (
        currentQuestion &&
        (currentQuestion.type === 'single' || currentQuestion.type === 'multiple') &&
        ['1', '2', '3', '4', '5'].includes(e.key)
      ) {
        const optIdx = Number(e.key) - 1;
        const opt = currentQuestion.options[optIdx];
        if (!opt) return;
        if (currentQuestion.type === 'single') {
          handleChangeAnswer({ selected: [opt.id] });
        } else {
          const prev = session.answers[currentQuestion.number]?.selected ?? [];
          const req = currentQuestion.selectCount ?? 2;
          if (prev.includes(opt.id)) {
            handleChangeAnswer({ selected: prev.filter((id) => id !== opt.id) });
          } else if (prev.length < req) {
            handleChangeAnswer({ selected: [...prev, opt.id] });
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeQuestions.length,
    currentIdx,
    currentQuestion,
    goToIndex,
    handleChangeAnswer,
    session.answers,
    showReviewScreen,
    showScratchpad,
    isPaused,
    toggleFlag,
  ]);

  const answeredCount = useMemo(
    () =>
      activeQuestions.filter((q) => isQuestionAnswered(q, session.answers[q.number]))
        .length,
    [activeQuestions, session.answers],
  );

  if (!currentQuestion) {
    return null;
  }

  if (showReviewScreen) {
    return (
      <ItemReviewScreen
        exam={exam}
        questions={activeQuestions}
        session={session}
        onJumpToQuestion={goToIndex}
        onBackToExam={() => setShowReviewScreen(false)}
        onSubmitExam={() => onSubmitSession(session)}
      />
    );
  }

  const fontSizeClass = ['text-sm', 'text-[15px]', 'text-base sm:text-lg'][fontSizeIdx];
  const timerWarning = !session.untimed && session.remainingSeconds <= 300;
  const timerCaution = !session.untimed && session.remainingSeconds <= 900 && !timerWarning;
  const bookmarked = isBookmarked(exam.id, currentQuestion.number);
  const canCheckInstant = session.mode === 'practice' || session.mode === 'review';
  const modeLabel =
    session.mode === 'exam'
      ? 'Strict Exam Simulation'
      : session.mode === 'practice'
        ? 'Practice Study Mode'
        : session.mode === 'review'
          ? 'Rapid Review Mode'
          : 'Quick Timed Sprint';

  const handleToggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    saveExamTheme(next ? 'dark' : 'light');
  };

  const formatLabel =
    currentQuestion.type === 'single'
      ? 'Multiple Choice (Select 1)'
      : currentQuestion.type === 'multiple'
        ? `Multiple Response (Choose ${currentQuestion.selectCount ?? 2})`
        : currentQuestion.type === 'ordering'
          ? 'Ordering Sequence'
          : 'Matching Pairs';

  const navQuestions = activeQuestions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => {
      if (navFilter === 'unanswered') return !isQuestionAnswered(q, session.answers[q.number]);
      if (navFilter === 'flagged') return session.flagged.includes(q.number);
      return true;
    });

  const isCheckedInPractice =
    canCheckInstant && Boolean(checkedQuestions[currentQuestion.number]);
  const isPracticeCorrect = isCheckedInPractice
    ? gradeQuestion(currentQuestion, session.answers[currentQuestion.number])
    : false;

  return (
    <div
      className={`h-screen flex flex-col overflow-hidden ${
        darkMode ? 'bg-[#0F172A] text-slate-100' : 'bg-[#F5F6F8]'
      }`}
    >
      {/* Top Pearson VUE Dark Header */}
      <header className="bg-[#232F3E] text-white px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#FF9900] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2 py-0.5 rounded bg-[#FF9900] text-[#16191F] font-mono text-xs font-extrabold shrink-0">
            {exam.code}
          </span>
          <div className="truncate">
            <div className="text-sm font-bold truncate flex items-center gap-2">
              <span>{exam.title}</span>
              {(session.configSummary?.shuffleQuestions ||
                session.configSummary?.shuffleOptions) && (
                <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-700 text-[10px] font-semibold text-amber-300">
                  <Shuffle className="w-3 h-3" />
                  Shuffled
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-300 hidden sm:block">
              Candidate: {session.candidateName} · {modeLabel}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          {/* Timer */}
          <button
            type="button"
            onClick={() => setShowTimer((v) => !v)}
            title="Nhấn để ẩn/hiện đồng hồ"
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded border text-xs sm:text-sm font-mono font-bold transition cursor-pointer ${
              timerWarning
                ? 'bg-rose-950 border-rose-500 text-rose-200 animate-pulse'
                : timerCaution
                  ? 'bg-amber-950 border-amber-500 text-amber-200'
                  : 'bg-[#161E27] border-slate-600 text-white'
            }`}
          >
            <Clock className="w-4 h-4 text-[#FF9900]" />
            <span>
              {!showTimer
                ? 'Timer Hidden'
                : session.untimed
                  ? `Elapsed: ${formatDuration(session.elapsedSeconds ?? 0)}`
                  : `Time Remaining: ${formatDuration(session.remainingSeconds)}`}
            </span>
            {showTimer ? (
              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <Eye className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>

          <div className="text-xs sm:text-sm font-semibold bg-[#161E27] px-3 py-1.5 rounded border border-slate-700">
            Question <span className="text-[#FF9900] font-bold">{currentIdx + 1}</span> of{' '}
            {activeQuestions.length}
          </div>
        </div>
      </header>

      {/* Secondary Pearson VUE Toolbar */}
      <div
        className={`border-b px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0 ${
          darkMode
            ? 'bg-slate-900 border-slate-700 text-slate-200'
            : 'bg-[#EEF1F5] border-slate-300'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleFlag}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-bold transition cursor-pointer ${
              isFlagged
                ? 'bg-[#FFF3CD] border-[#FF9900] text-[#9A3412]'
                : darkMode
                  ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Flag className={`w-3.5 h-3.5 ${isFlagged ? 'fill-[#FF9900] text-[#FF9900]' : ''}`} />
            <span>{isFlagged ? 'Flagged' : 'Flag for Review'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleBookmark(exam.id, currentQuestion.number)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-bold transition cursor-pointer ${
              bookmarked
                ? 'bg-blue-100 border-[#0073BB] text-[#005B96]'
                : darkMode
                  ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${bookmarked ? 'fill-[#0073BB] text-[#0073BB]' : ''}`}
            />
            <span>{bookmarked ? 'Đã lưu' : 'Lưu câu'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowScratchpad(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-semibold cursor-pointer ${
              darkMode
                ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <NotebookPen className="w-3.5 h-3.5 text-[#0073BB]" />
            <span>Scratchpad</span>
          </button>

          <button
            type="button"
            onClick={handleClearAnswer}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-semibold cursor-pointer ${
              darkMode
                ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Eraser className="w-3.5 h-3.5 text-slate-400" />
            <span>Clear</span>
          </button>

          <div
            className={`inline-flex items-center border rounded overflow-hidden ${
              darkMode ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <button
              type="button"
              onClick={() => setFontSizeIdx((i) => (i > 0 ? ((i - 1) as 0 | 1 | 2) : 0))}
              className="px-2 py-1 text-xs font-bold hover:bg-slate-500/20 border-r border-slate-300/50 cursor-pointer"
              title="Thu nhỏ cỡ chữ"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => setFontSizeIdx((i) => (i < 2 ? ((i + 1) as 0 | 1 | 2) : 2))}
              className="px-2 py-1 text-xs font-bold hover:bg-slate-500/20 cursor-pointer"
              title="Phóng to cỡ chữ"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleDarkMode}
            title={darkMode ? 'Chuyển giao diện Sáng' : 'Chuyển giao diện Tối (High Contrast)'}
            className={`p-1.5 rounded border cursor-pointer ${
              darkMode
                ? 'bg-slate-800 border-slate-600 text-amber-300 hover:bg-slate-700'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          {onOpenAiTutor && (
            <button
              type="button"
              onClick={onOpenAiTutor}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#FF9900] bg-[#232F3E] hover:bg-[#161E27] text-white text-xs font-bold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FF9900]" />
              <span>Hỏi AI</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span>
            Đã trả lời:{' '}
            <strong className="text-[#16191F]">
              {answeredCount}/{activeQuestions.length}
            </strong>
          </span>
          <span>
            Flagged: <strong className="text-[#C45500]">{session.flagged.length}</strong>
          </span>
          <button
            type="button"
            onClick={() => setIsPaused(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>Tạm dừng</span>
          </button>
          <button
            type="button"
            onClick={() => onSaveAndExit(session)}
            className="text-[#0073BB] font-semibold hover:underline cursor-pointer"
          >
            Lưu &amp; Tạm thoát
          </button>
        </div>
      </div>

      {/* Main Scrollable Question Pane */}
      <main className="flex-1 overflow-y-auto exam-scroll p-4 sm:p-6 lg:p-8">
        <div className="max-w-4xl mx-auto space-y-5">
          {/* Case Study Panel (if present) */}
          {currentQuestion.caseStudy && (
            <section className="bg-[#EFF6FF] border border-blue-200 rounded-lg overflow-hidden shadow-2xs">
              <button
                type="button"
                onClick={() => setCaseStudyExpanded((v) => !v)}
                className="w-full px-4 py-3 bg-blue-100/70 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#0073BB]" />
                  <span className="text-xs sm:text-sm font-bold text-[#1E3A8A]">
                    {currentQuestion.caseStudy.title} ({currentQuestion.caseStudy.questionRange})
                  </span>
                </div>
                <span className="text-xs font-semibold text-[#0073BB]">
                  {caseStudyExpanded ? 'Thu gọn' : 'Mở rộng'}
                </span>
              </button>
              {caseStudyExpanded && (
                <div className="p-4 text-sm text-slate-800 leading-relaxed">
                  <FormattedExamText text={currentQuestion.caseStudy.content} />
                </div>
              )}
            </section>
          )}

          {/* Question Card */}
          <section
            className={`rounded-lg border shadow-xs overflow-hidden ${
              darkMode
                ? 'bg-slate-900 border-slate-700'
                : 'bg-white border-slate-300'
            }`}
          >
            <div
              className={`border-t-4 border-t-[#FF9900] px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
                darkMode
                  ? 'bg-slate-800/80 border-slate-700'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`font-extrabold text-sm sm:text-base ${
                    darkMode ? 'text-white' : 'text-[#16191F]'
                  }`}
                >
                  Question {currentIdx + 1}
                  {currentQuestion.number !== currentIdx + 1 && (
                    <span className="ml-1.5 text-xs font-normal text-slate-400">
                      (Gốc Q{currentQuestion.number})
                    </span>
                  )}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    darkMode
                      ? 'bg-slate-700 text-slate-200'
                      : 'bg-slate-200/80 text-slate-700'
                  }`}
                >
                  {formatLabel}
                </span>
              </div>
              {canCheckInstant && (
                <span className="text-[11px] font-medium text-slate-400">
                  {currentQuestion.domain}
                </span>
              )}
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              <div
                className={`font-medium leading-relaxed ${fontSizeClass} ${
                  darkMode ? 'text-slate-100' : 'text-[#16191F]'
                }`}
              >
                <FormattedExamText text={currentQuestion.prompt} darkMode={darkMode} />
              </div>

              <QuestionWidget
                question={currentQuestion}
                answer={session.answers[currentQuestion.number]}
                strikethroughs={session.strikethroughs[currentQuestion.number] ?? []}
                fontSizeClass={fontSizeClass}
                displayOptionOrder={session.optionOrderMap?.[currentQuestion.number]}
                darkMode={darkMode}
                onChangeAnswer={handleChangeAnswer}
                onToggleStrikethrough={handleToggleStrikethrough}
              />

              {/* Practice / Review Mode Instant Answer Check */}
              {canCheckInstant && (
                <div className="pt-3 border-t border-slate-200/60 space-y-3">
                  {!isCheckedInPractice ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCheckedQuestions((prev) => ({
                          ...prev,
                          [currentQuestion.number]: true,
                        }))
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0073BB] hover:bg-[#005B96] text-white text-xs font-bold cursor-pointer"
                    >
                      <HelpCircle className="w-4 h-4" />
                      <span>Check Answer &amp; Giải thích</span>
                    </button>
                  ) : (
                    <div
                      className={`rounded-lg border p-4 space-y-2 ${
                        isPracticeCorrect
                          ? 'bg-emerald-50 border-emerald-200 text-slate-900'
                          : 'bg-rose-50 border-rose-200 text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-bold text-sm">
                          {isPracticeCorrect ? (
                            <>
                              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                              <span className="text-emerald-800">Chính xác!</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-5 h-5 text-rose-600" />
                              <span className="text-rose-800">
                                Đáp án đúng: {formatCorrectAnswer(currentQuestion)}
                              </span>
                            </>
                          )}
                        </div>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white/80 text-slate-700 border border-slate-200">
                          {currentQuestion.scored ? 'SCORED' : 'UNSCORED (Experimental)'}
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm text-slate-800 leading-relaxed space-y-1.5">
                        <strong className="block">Giải thích:</strong>
                        <FormattedExamText text={currentQuestion.explanation} />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Bottom Pearson VUE Control Bar */}
      <footer className="bg-[#232F3E] text-white px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 border-t border-slate-700 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNavigator(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-slate-500 bg-[#1B2531] hover:bg-[#2E3C4E] text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Grid className="w-4 h-4 text-[#FF9900]" />
            <span>Navigator</span>
          </button>
          <button
            type="button"
            onClick={() => setShowReviewScreen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-slate-500 bg-[#1B2531] hover:bg-[#2E3C4E] text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <LayoutList className="w-4 h-4 text-slate-300" />
            <span className="hidden sm:inline">Item Review &amp; Submit</span>
            <span className="sm:hidden">Review</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => goToIndex(currentIdx - 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-slate-500 bg-[#1B2531] hover:bg-[#2E3C4E] disabled:opacity-40 text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          {currentIdx < activeQuestions.length - 1 ? (
            <button
              type="button"
              onClick={() => goToIndex(currentIdx + 1)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowReviewScreen(true)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              <span>Review &amp; Submit</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </footer>

      {/* Navigator Slide-Over Drawer */}
      {showNavigator && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
            <div className="bg-[#232F3E] text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base">Question Navigator</h2>
                <p className="text-xs text-slate-300">
                  Chọn số câu để di chuyển nhanh ({answeredCount}/{activeQuestions.length} hoàn
                  thành)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNavigator(false)}
                className="p-1.5 rounded hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-1.5 bg-slate-50">
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'unanswered', label: 'Chưa xong' },
                { id: 'flagged', label: `Flag (${session.flagged.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setNavFilter(tab.id as 'all' | 'unanswered' | 'flagged')}
                  className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                    navFilter === tab.id
                      ? 'bg-[#232F3E] text-white'
                      : 'bg-white border border-slate-300 text-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-5 gap-2 content-start">
              {navQuestions.map(({ q, idx }) => {
                const isCurrent = idx === currentIdx;
                const answered = isQuestionAnswered(q, session.answers[q.number]);
                const partial = isQuestionPartiallyAnswered(q, session.answers[q.number]);
                const flagged = session.flagged.includes(q.number);

                return (
                  <button
                    key={q.number}
                    type="button"
                    onClick={() => goToIndex(idx)}
                    className={`relative h-11 rounded border font-bold text-sm transition cursor-pointer ${
                      isCurrent
                        ? 'bg-[#232F3E] text-white border-[#FF9900] ring-2 ring-[#FF9900]'
                        : answered
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                          : partial
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {idx + 1}
                    {flagged && (
                      <Flag className="w-3 h-3 text-[#FF9900] fill-[#FF9900] absolute top-1 right-1" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-600 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-[#232F3E] inline-block" /> Đang xem
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-400 inline-block" />{' '}
                Đã chọn
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-white border border-slate-300 inline-block" />{' '}
                Chưa làm
              </span>
              <span className="inline-flex items-center gap-1">
                <Flag className="w-3 h-3 text-[#FF9900] fill-[#FF9900]" /> Flagged
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Scratchpad Modal */}
      {showScratchpad && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-[#232F3E] text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <NotebookPen className="w-4 h-4 text-[#FF9900]" />
                <span>Candidate Scratchpad (Nháp điện tử)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowScratchpad(false)}
                className="p-1 rounded hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <textarea
                rows={8}
                value={session.scratchpad}
                onChange={(e) =>
                  onUpdateSession({ ...session, scratchpad: e.target.value })
                }
                placeholder="Ghi chú nhanh từ khóa dịch vụ AWS, loại trừ đáp án hoặc tính toán..."
                className="w-full p-3 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0073BB]"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowScratchpad(false)}
                  className="px-4 py-1.5 rounded bg-[#232F3E] text-white text-xs font-semibold cursor-pointer"
                >
                  Đóng nháp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* In-Exam Pause / Break Modal Overlay */}
      {isPaused && (
        <div className="fixed inset-0 z-50 backdrop-blur-md bg-[#232F3E]/90 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-[#232F3E] text-white px-5 py-4 border-b-2 border-[#FF9900]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF9900]">
                EXAM PAUSED — ĐANG TẠM NGHỈ
              </div>
              <h2 className="text-lg font-bold mt-0.5">
                {exam.code} — {exam.title}
              </h2>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2.5 text-center bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div>
                  <div className="text-[11px] uppercase font-semibold text-slate-500">
                    {session.untimed ? 'Đã làm được' : 'Thời gian còn'}
                  </div>
                  <div className="font-mono font-extrabold text-base text-[#0073BB] mt-0.5">
                    {session.untimed
                      ? formatDuration(session.elapsedSeconds ?? 0)
                      : formatDuration(session.remainingSeconds)}
                  </div>
                </div>
                <div className="border-x border-slate-200">
                  <div className="text-[11px] uppercase font-semibold text-slate-500">
                    Đã làm
                  </div>
                  <div className="font-bold text-base text-[#16191F] mt-0.5">
                    {answeredCount}/{activeQuestions.length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase font-semibold text-slate-500">
                    Gắn cờ Flag
                  </div>
                  <div className="font-bold text-base text-[#C45500] mt-0.5">
                    {session.flagged.length}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Đồng hồ đã tạm đóng băng và nội dung đề thi được che lại. Tiến độ của thí sinh{' '}
                <strong>{session.candidateName}</strong> đã tự động lưu trên trình duyệt này.
              </p>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-sm font-extrabold transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Tiếp tục làm bài</span>
                </button>

                <button
                  type="button"
                  onClick={() => downloadSessionJson(exam, session)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#0073BB]" />
                  <span>Xuất file phiên làm bài (.json) để chuyển máy</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSaveAndExit(session)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  <Save className="w-4 h-4 text-slate-500" />
                  <span>Lưu &amp; Thoát ra Dashboard</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
