import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Flag,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import { Exam, ExamAttempt, ExamQuestion, UserAnswer } from '../types/exam';
import {
  formatAnswerSummary,
  formatCorrectAnswer,
  formatDuration,
} from '../utils/scoring';

interface ScoreReportProps {
  exam: Exam;
  attempt: ExamAttempt;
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

  const gaugePercent = Math.min(100, Math.max(0, ((attempt.scaledScore - 100) / 900) * 100));
  const passLinePercent = ((attempt.passingScore - 100) / 900) * 100;

  return (
    <div className="min-h-screen bg-[#F2F3F3] flex flex-col">
      {/* Top Bar */}
      <header className="bg-[#232F3E] text-white border-b-4 border-[#FF9900] no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Official Score Card */}
        <section className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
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
                    Chế độ: <strong>{attempt.mode === 'exam' ? 'Strict Exam' : 'Practice'}</strong>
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
        <section className="bg-white rounded-lg border border-slate-200 p-6 shadow-xs">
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

        {/* Detailed Question-by-Question Review */}
        <section className="space-y-4">
          <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-xs space-y-3 no-print">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#16191F]">
                Đáp Án &amp; Giải Thích Chi Tiết ({reviewedQuestions.length} câu)
              </h2>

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
          </div>

          {reviewedQuestions.map((q) => {
            const isCorrect = Boolean(attempt.questionResults[q.number]);
            const userAns = attempt.answers[q.number];
            const isFlagged = attempt.flagged.includes(q.number);

            return (
              <article
                key={q.number}
                className={`bg-white rounded-lg border shadow-xs overflow-hidden ${
                  isCorrect ? 'border-slate-200' : 'border-rose-300'
                }`}
              >
                <div
                  className={`px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
                    isCorrect ? 'bg-emerald-50/60 border-emerald-100' : 'bg-rose-50/70 border-rose-200'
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
                      onClick={() => onToggleBookmark(exam.id, q.number)}
                      title={
                        isBookmarked(exam.id, q.number)
                          ? 'Bỏ lưu khỏi Sổ tay'
                          : 'Lưu câu hỏi vào Sổ tay'
                      }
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
                      title="Copy câu hỏi & giải thích dạng Markdown để chia sẻ"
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
                        title="Hỏi Trợ lý AI phân tích chi tiết câu này"
                        className="no-print inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#232F3E] hover:bg-[#161E27] text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-[#FF9900]" />
                        <span>Hỏi AI</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  {q.caseStudy && (
                    <div className="text-xs bg-blue-50 border border-blue-200 rounded p-2.5 text-slate-700">
                      <strong>{q.caseStudy.title}:</strong> {q.caseStudy.content}
                    </div>
                  )}

                  <p className="text-sm font-medium text-[#16191F] leading-relaxed">{q.prompt}</p>

                  {/* Show Options / Mapping summary */}
                  {q.type === 'matching' && q.matchingPrompts ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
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
                              Bạn chọn: <strong>{chosen || '—'}</strong> · Đúng:{' '}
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
                            className={`px-3 py-2 rounded border flex items-center justify-between gap-2 ${
                              isRightOpt
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-medium'
                                : isUserOpt
                                  ? 'bg-rose-50 border-rose-300 text-rose-950'
                                  : 'bg-slate-50/50 border-slate-200 text-slate-700'
                            }`}
                          >
                            <span>
                              <strong className="mr-1.5">{opt.id}.</strong>
                              {opt.text}
                            </span>
                            {isRightOpt && (
                              <span className="text-[11px] font-bold text-emerald-700 shrink-0">
                                Đáp án đúng
                              </span>
                            )}
                            {!isRightOpt && isUserOpt && (
                              <span className="text-[11px] font-bold text-rose-700 shrink-0">
                                Bạn đã chọn
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Explanation */}
                  <div className="bg-amber-50/70 border-l-4 border-[#FF9900] rounded-r p-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed">
                    <strong className="text-[#9A3412]">Giải thích (Tiếng Việt): </strong>
                    {q.explanation}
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
