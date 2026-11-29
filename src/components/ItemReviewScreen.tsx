import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Flag,
  Send,
} from 'lucide-react';
import { Exam, ExamQuestion, ExamSession } from '../types/exam';
import {
  formatAnswerSummary,
  formatDuration,
  isQuestionAnswered,
  isQuestionPartiallyAnswered,
} from '../utils/scoring';

interface ItemReviewScreenProps {
  exam: Exam;
  questions: ExamQuestion[];
  session: ExamSession;
  onJumpToQuestion: (questionIndex: number) => void;
  onBackToExam: () => void;
  onSubmitExam: () => void;
}

export const ItemReviewScreen: React.FC<ItemReviewScreenProps> = ({
  exam,
  questions,
  session,
  onJumpToQuestion,
  onBackToExam,
  onSubmitExam,
}) => {
  const [filter, setFilter] = useState<'all' | 'incomplete' | 'flagged'>('all');
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const summary = useMemo(() => {
    let complete = 0;
    let incomplete = 0;
    for (const q of questions) {
      if (isQuestionAnswered(q, session.answers[q.number])) complete += 1;
      else incomplete += 1;
    }
    return {
      total: questions.length,
      complete,
      incomplete,
      flagged: session.flagged.length,
    };
  }, [questions, session.answers, session.flagged]);

  const filteredQuestions = useMemo(() => {
    return questions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => {
        const answered = isQuestionAnswered(q, session.answers[q.number]);
        const flagged = session.flagged.includes(q.number);
        if (filter === 'incomplete') return !answered;
        if (filter === 'flagged') return flagged;
        return true;
      });
  }, [questions, session.answers, session.flagged, filter]);

  return (
    <div className="h-screen flex flex-col bg-[#F2F3F3] overflow-hidden">
      {/* Top Pearson VUE Bar */}
      <header className="bg-[#232F3E] text-white px-4 sm:px-6 py-3 flex items-center justify-between border-b-2 border-[#FF9900] shrink-0">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF9900]">
            {exam.code} — ITEM REVIEW SCREEN
          </div>
          <div className="text-sm font-semibold">{exam.title}</div>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="hidden sm:block text-slate-300 text-xs">
            Candidate: <strong className="text-white">{session.candidateName}</strong>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#161E27] border border-slate-600 font-mono text-sm font-bold text-[#FF9900]">
            <Clock className="w-4 h-4" />
            <span>
              {session.untimed
                ? `Elapsed: ${formatDuration(session.elapsedSeconds ?? 0)}`
                : formatDuration(session.remainingSeconds)}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto exam-scroll p-4 sm:p-6">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* Summary Banner */}
          <section className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs">
            <h1 className="text-lg font-bold text-[#16191F]">
              Kiểm Tra Trạng Thái Bài Thi Trước Khi Nộp (Item Review)
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Nhấn vào bất kỳ câu hỏi nào bên dưới để quay lại chỉnh sửa. Câu trả lời bỏ trống hoặc
              chọn thiếu sẽ bị tính là sai (không trừ điểm thêm).
            </p>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded border border-slate-200 bg-slate-50">
                <div className="text-[11px] uppercase font-bold text-slate-500">Tổng số câu</div>
                <div className="text-xl font-bold text-[#16191F]">{summary.total}</div>
              </div>
              <div className="p-3 rounded border border-emerald-200 bg-emerald-50/70">
                <div className="text-[11px] uppercase font-bold text-emerald-700">Đã hoàn thành</div>
                <div className="text-xl font-bold text-emerald-800">{summary.complete}</div>
              </div>
              <div className="p-3 rounded border border-rose-200 bg-rose-50/70">
                <div className="text-[11px] uppercase font-bold text-rose-700">Chưa hoàn thành</div>
                <div className="text-xl font-bold text-rose-800">{summary.incomplete}</div>
              </div>
              <div className="p-3 rounded border border-amber-200 bg-amber-50/70">
                <div className="text-[11px] uppercase font-bold text-amber-800">Đánh dấu xem lại</div>
                <div className="text-xl font-bold text-amber-900">{summary.flagged}</div>
              </div>
            </div>
          </section>

          {/* Filter Pills & Grid */}
          <section className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                    filter === 'all'
                      ? 'bg-[#232F3E] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Tất cả ({summary.total})
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('incomplete')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                    filter === 'incomplete'
                      ? 'bg-rose-700 text-white'
                      : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
                  }`}
                >
                  Chưa hoàn thành ({summary.incomplete})
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('flagged')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                    filter === 'flagged'
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  Đã gắn cờ Flag ({summary.flagged})
                </button>
              </div>
            </div>

            {filteredQuestions.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Không có câu hỏi nào trong mục lọc này.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredQuestions.map(({ q, idx }) => {
                  const ans = session.answers[q.number];
                  const complete = isQuestionAnswered(q, ans);
                  const partial = isQuestionPartiallyAnswered(q, ans);
                  const flagged = session.flagged.includes(q.number);

                  return (
                    <button
                      key={q.number}
                      type="button"
                      onClick={() => onJumpToQuestion(idx)}
                      className={`text-left p-3 rounded-md border transition flex items-center justify-between gap-2 cursor-pointer hover:shadow-xs ${
                        complete
                          ? 'border-slate-200 bg-white hover:border-[#0073BB]'
                          : 'border-rose-300 bg-rose-50/40 hover:border-rose-500'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#16191F]">
                            #{idx + 1}{' '}
                            {q.number !== idx + 1 && (
                              <span className="text-xs font-normal text-slate-500">
                                (Gốc Q{q.number})
                              </span>
                            )}
                          </span>
                          {flagged && (
                            <Flag className="w-3.5 h-3.5 text-[#FF9900] fill-[#FF9900]" />
                          )}
                        </div>
                        <div className="text-xs text-slate-500 truncate mt-0.5">
                          {complete ? (
                            <span className="text-emerald-700 font-medium">
                              Đã chọn: {formatAnswerSummary(q, ans)}
                            </span>
                          ) : partial ? (
                            <span className="text-amber-700 font-medium">
                              Chưa chọn đủ ({formatAnswerSummary(q, ans)})
                            </span>
                          ) : (
                            <span className="text-rose-700 font-medium">Chưa trả lời</span>
                          )}
                        </div>
                      </div>

                      {complete ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Bottom Pearson VUE Nav */}
      <footer className="bg-[#232F3E] text-white px-4 sm:px-6 py-3 flex items-center justify-between border-t border-slate-700 shrink-0">
        <button
          type="button"
          onClick={onBackToExam}
          className="inline-flex items-center gap-2 px-4 py-2 rounded border border-slate-500 hover:bg-slate-700 text-sm font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại làm bài</span>
        </button>

        <button
          type="button"
          onClick={() => setShowConfirmModal(true)}
          className="inline-flex items-center gap-2 px-6 py-2 rounded bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-sm font-extrabold shadow-sm cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>End Exam &amp; Nộp Bài</span>
        </button>
      </footer>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-full bg-amber-100 text-amber-700 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#16191F]">
                  Xác nhận kết thúc và nộp bài thi?
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Sau khi nộp bài, bạn sẽ không thể thay đổi đáp án và hệ thống sẽ chấm điểm chính
                  thức ngay lập tức.
                </p>
              </div>
            </div>

            {summary.incomplete > 0 && (
              <div className="bg-rose-50 border border-rose-200 rounded p-3 text-xs text-rose-800 font-medium">
                Cảnh báo: Bạn vẫn còn <strong>{summary.incomplete}</strong> câu hỏi chưa trả lời
                hoặc chưa hoàn thành!
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 rounded border border-slate-300 hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Tiếp tục kiểm tra
              </button>
              <button
                type="button"
                onClick={onSubmitExam}
                className="px-5 py-2 rounded bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-sm font-extrabold cursor-pointer"
              >
                Xác nhận Nộp Bài
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
