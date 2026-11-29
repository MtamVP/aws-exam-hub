import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckSquare,
  Clock,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Exam, ExamMode } from '../types/exam';

interface ExamLobbyProps {
  exam: Exam;
  defaultCandidateName: string;
  onBack: () => void;
  onStartExam: (candidateName: string, mode: ExamMode) => void;
}

export const ExamLobby: React.FC<ExamLobbyProps> = ({
  exam,
  defaultCandidateName,
  onBack,
  onStartExam,
}) => {
  const [candidateName, setCandidateName] = useState(defaultCandidateName);
  const [mode, setMode] = useState<ExamMode>('exam');
  const [agreed, setAgreed] = useState(true);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) return;
    onStartExam(candidateName.trim() || 'AWS Candidate', mode);
  };

  return (
    <div className="min-h-screen bg-[#F2F3F3] flex flex-col">
      {/* Pearson VUE Header */}
      <header className="bg-[#232F3E] text-white border-b-4 border-[#FF9900]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF9900]">
              AWS TRAINING &amp; CERTIFICATION | SIMULATION
            </div>
            <div className="text-xs sm:text-sm text-slate-300 font-medium">
              PEARSON VUE TESTING INTERFACE — CANDIDATE CHECK-IN
            </div>
          </div>
          <div className="px-3.5 py-1.5 rounded bg-white text-[#232F3E] font-mono font-extrabold text-sm tracking-wide shadow-xs">
            {exam.code}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6">
        <button
          type="button"
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0073BB] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại Dashboard</span>
        </button>

        <form onSubmit={handleStart} className="space-y-5">
          {/* Exam Title & 4 Summary Tiles */}
          <section className="bg-white rounded-lg border border-slate-200 p-6 shadow-xs">
            {exam.subtitle && (
              <div className="text-xs font-bold uppercase tracking-wider text-[#C45500] mb-1">
                {exam.subtitle}
              </div>
            )}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#16191F]">{exam.title}</h1>
            <p className="text-sm text-slate-600 mt-1">
              Full-Length Authentic Practice Examination — Pearson VUE Delivery Simulation
            </p>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="border border-slate-200 border-t-2 border-t-[#FF9900] rounded bg-slate-50/70 p-3">
                <div className="text-[11px] font-bold uppercase text-slate-500">EXAM CODE</div>
                <div className="mt-1 text-base font-bold text-[#16191F]">{exam.code}</div>
              </div>
              <div className="border border-slate-200 border-t-2 border-t-[#FF9900] rounded bg-slate-50/70 p-3">
                <div className="text-[11px] font-bold uppercase text-slate-500">TOTAL QUESTIONS</div>
                <div className="mt-1 text-base font-bold text-[#16191F]">
                  {exam.totalQuestions}{' '}
                  <span className="text-xs font-medium text-slate-600">
                    ({exam.scoredQuestionsCount} Scored + {exam.unscoredQuestionsCount} Unscored)
                  </span>
                </div>
              </div>
              <div className="border border-slate-200 border-t-2 border-t-[#FF9900] rounded bg-slate-50/70 p-3">
                <div className="text-[11px] font-bold uppercase text-slate-500">TIME ALLOWED</div>
                <div className="mt-1 text-base font-bold text-[#16191F]">
                  {exam.timeAllowedMinutes} Minutes
                </div>
              </div>
              <div className="border border-slate-200 border-t-2 border-t-[#FF9900] rounded bg-slate-50/70 p-3">
                <div className="text-[11px] font-bold uppercase text-slate-500">PASSING SCORE</div>
                <div className="mt-1 text-base font-bold text-[#16191F]">
                  {exam.passingScore} / 1000
                </div>
              </div>
            </div>
          </section>

          {/* Candidate Information & Exam Mode */}
          <section className="bg-white rounded-lg border border-slate-200 p-6 shadow-xs space-y-5">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-[#FF9900] pb-2 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#FF9900]" />
                <span>CANDIDATE INFORMATION &amp; EXAM DELIVERY MODE</span>
              </h2>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div>
                  <label
                    htmlFor="candidate-name"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Candidate Name (Tên thí sinh hiển thị trên phiếu điểm)
                  </label>
                  <input
                    id="candidate-name"
                    type="text"
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="VD: Nguyen Van A"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0073BB]"
                  />
                </div>
                <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-md px-3 py-2.5 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    Đồng hồ đếm ngược <strong>{exam.timeAllowedMinutes}:00</strong> sẽ bắt đầu ngay
                    khi bạn nhấn <strong>Start Examination</strong>. Bài làm được tự động lưu liên
                    tục.
                  </span>
                </div>
              </div>
            </div>

            {/* Mode Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <label
                className={`rounded-lg border-2 p-4 cursor-pointer transition flex items-start gap-3 ${
                  mode === 'exam'
                    ? 'border-[#0073BB] bg-blue-50/40'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="exam-mode"
                  checked={mode === 'exam'}
                  onChange={() => setMode('exam')}
                  className="mt-1 accent-[#0073BB]"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#0073BB]" />
                    <span className="font-bold text-sm text-[#16191F]">
                      Strict Exam Mode (Thi Thật — Khuyên dùng)
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Mô phỏng 100% phòng thi Pearson VUE: ẩn đáp án và ẩn trạng thái Scored/Unscored
                    trong lúc làm bài, chỉ chấm điểm sau khi nộp bài.
                  </p>
                </div>
              </label>

              <label
                className={`rounded-lg border-2 p-4 cursor-pointer transition flex items-start gap-3 ${
                  mode === 'practice'
                    ? 'border-[#FF9900] bg-amber-50/40'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="exam-mode"
                  checked={mode === 'practice'}
                  onChange={() => setMode('practice')}
                  className="mt-1 accent-[#FF9900]"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#C45500]" />
                    <span className="font-bold text-sm text-[#16191F]">
                      Practice Study Mode (Vừa thi vừa xem giải thích)
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Vẫn có bấm giờ và đầy đủ chức năng phòng thi, nhưng có thêm nút{' '}
                    <strong>Check Answer</strong> ở mỗi câu để xem ngay đáp án và giải thích Tiếng
                    Việt.
                  </p>
                </div>
              </label>
            </div>
          </section>

          {/* Official Exam Blueprint */}
          {exam.domains.length > 0 && (
            <section className="bg-white rounded-lg border border-slate-200 p-6 shadow-xs">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-[#FF9900] pb-2 mb-4">
                OFFICIAL EXAM BLUEPRINT &amp; SCORED DOMAIN WEIGHTING
              </h2>
              <div className="overflow-x-auto border border-slate-200 rounded-md">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="bg-[#232F3E] text-white text-xs">
                      <th className="py-2.5 px-4 font-semibold">Exam Domain</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Scored Weight</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {exam.domains.map((dom) => (
                      <tr key={dom.id + dom.name} className="bg-white">
                        <td className="py-2.5 px-4 text-[#16191F] font-medium">{dom.name}</td>
                        <td className="py-2.5 px-4 text-right text-slate-700 font-semibold">
                          {dom.weightPercent}% ({dom.scoredCount} Scored)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Official Candidate Instructions */}
          <section className="bg-white rounded-lg border border-slate-200 p-6 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-[#FF9900] pb-2 mb-3">
              OFFICIAL CANDIDATE INSTRUCTIONS &amp; NDA
            </h2>
            <ol className="space-y-2 text-sm text-slate-700 list-decimal pl-5">
              {exam.instructions.map((instr, idx) => (
                <li key={idx} className="leading-relaxed">
                  {instr}
                </li>
              ))}
            </ol>

            <label className="mt-5 pt-4 border-t border-slate-200 flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="w-4 h-4 accent-[#0073BB]"
              />
              <span className="text-sm font-medium text-[#16191F] flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-[#0073BB] hidden" />
                Tôi đã đọc hướng dẫn kỳ thi và sẵn sàng bắt đầu tính giờ.
              </span>
            </label>
          </section>

          {/* Footer Action */}
          <div className="flex items-center justify-between pt-1 pb-8">
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              Hủy / Quay lại
            </button>
            <button
              type="submit"
              disabled={!agreed}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-md bg-[#FF9900] hover:bg-[#EC7211] disabled:opacity-50 text-[#16191F] text-sm font-extrabold shadow-sm transition cursor-pointer"
            >
              <span>Start Examination</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
