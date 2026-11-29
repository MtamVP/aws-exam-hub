import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Layers,
  ShieldCheck,
  Shuffle,
  Sliders,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { Exam, ExamLaunchConfig, ExamMode, TimePreset } from '../types/exam';
import {
  computeTimeAllowedSeconds,
  filterQuestionsByConfig,
  normalizeDomainKey,
} from '../utils/examBuilder';

interface ExamLobbyProps {
  exam: Exam;
  defaultCandidateName: string;
  initialPreset?: Partial<ExamLaunchConfig>;
  onBack: () => void;
  onStartExam: (config: ExamLaunchConfig) => void;
}

export const ExamLobby: React.FC<ExamLobbyProps> = ({
  exam,
  defaultCandidateName,
  initialPreset,
  onBack,
  onStartExam,
}) => {
  const [candidateName, setCandidateName] = useState(
    initialPreset?.candidateName ?? defaultCandidateName,
  );
  const [mode, setMode] = useState<ExamMode>(initialPreset?.mode ?? 'exam');
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(
    initialPreset?.shuffleQuestions ?? false,
  );
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(
    initialPreset?.shuffleOptions ?? false,
  );
  const [selectedDomains, setSelectedDomains] = useState<string[]>(
    initialPreset?.selectedDomains ?? [],
  );
  const [questionLimit, setQuestionLimit] = useState<number | 'all'>(
    initialPreset?.questionLimit ?? (initialPreset?.mode === 'sprint' ? 20 : 'all'),
  );
  const [timePreset, setTimePreset] = useState<TimePreset>(
    initialPreset?.timePreset ?? (initialPreset?.mode === 'review' ? 'untimed' : 'standard'),
  );
  const [agreed, setAgreed] = useState(true);

  const uniqueDomains = useMemo(() => {
    if (exam.domains.length > 0) {
      return exam.domains.map((d) => ({
        key: normalizeDomainKey(d.name || d.id),
        label: d.name,
        weightPercent: d.weightPercent,
        scoredCount: d.scoredCount,
      }));
    }
    const seen = new Map<string, string>();
    for (const q of exam.questions) {
      const k = normalizeDomainKey(q.domain);
      if (!seen.has(k)) seen.set(k, q.domain);
    }
    return Array.from(seen.entries()).map(([key, label]) => ({
      key,
      label,
      weightPercent: 0,
      scoredCount: 0,
    }));
  }, [exam]);

  const matchingQuestions = useMemo(
    () =>
      filterQuestionsByConfig(exam, {
        selectedDomains,
        customQuestionSubset: initialPreset?.customQuestionSubset,
      }),
    [exam, selectedDomains, initialPreset?.customQuestionSubset],
  );

  const effectiveQuestionCount = useMemo(() => {
    if (questionLimit === 'all') return matchingQuestions.length;
    return Math.min(questionLimit, matchingQuestions.length);
  }, [questionLimit, matchingQuestions.length]);

  const timeSummary = useMemo(
    () => computeTimeAllowedSeconds(exam, effectiveQuestionCount, timePreset),
    [exam, effectiveQuestionCount, timePreset],
  );

  const handleSelectMode = (nextMode: ExamMode) => {
    setMode(nextMode);
    if (nextMode === 'review') {
      setTimePreset('untimed');
    } else if (nextMode === 'sprint') {
      setShuffleQuestions(true);
      setShuffleOptions(true);
      if (matchingQuestions.length > 20) setQuestionLimit(20);
      if (timePreset === 'untimed') setTimePreset('standard');
    } else if (nextMode === 'exam' && timePreset === 'untimed') {
      setTimePreset('standard');
    }
  };

  const toggleDomain = (domainKey: string) => {
    setSelectedDomains((prev) =>
      prev.includes(domainKey) ? prev.filter((k) => k !== domainKey) : [...prev, domainKey],
    );
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed || effectiveQuestionCount === 0) return;
    onStartExam({
      candidateName: candidateName.trim() || 'AWS Candidate',
      mode,
      shuffleQuestions,
      shuffleOptions,
      selectedDomains,
      questionLimit,
      timePreset,
      customQuestionSubset: initialPreset?.customQuestionSubset,
    });
  };

  const timeDisplay = timeSummary.untimed
    ? 'Untimed (Không giới hạn)'
    : `${Math.round(timeSummary.timeAllowedSeconds / 60)} Minutes`;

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
                <div className="text-[11px] font-bold uppercase text-slate-500">
                  QUESTIONS SELECTED
                </div>
                <div className="mt-1 text-base font-bold text-[#16191F]">
                  {effectiveQuestionCount}{' '}
                  <span className="text-xs font-medium text-slate-600">
                    / {exam.totalQuestions}
                  </span>
                </div>
              </div>
              <div className="border border-slate-200 border-t-2 border-t-[#FF9900] rounded bg-slate-50/70 p-3">
                <div className="text-[11px] font-bold uppercase text-slate-500">TIME ALLOWED</div>
                <div className="mt-1 text-base font-bold text-[#16191F]">{timeDisplay}</div>
              </div>
              <div className="border border-slate-200 border-t-2 border-t-[#FF9900] rounded bg-slate-50/70 p-3">
                <div className="text-[11px] font-bold uppercase text-slate-500">PASSING SCORE</div>
                <div className="mt-1 text-base font-bold text-[#16191F]">
                  {exam.passingScore} / 1000
                </div>
              </div>
            </div>
          </section>

          {/* Candidate Information & 4 Exam Delivery Modes */}
          <section className="bg-white rounded-lg border border-slate-200 p-6 shadow-xs space-y-5">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-[#FF9900] pb-2 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#FF9900]" />
                <span>CANDIDATE INFORMATION &amp; STUDY MODE (4 CHẾ ĐỘ)</span>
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
                    {timeSummary.untimed
                      ? 'Chế độ Untimed: Đồng hồ đếm xuôi không giới hạn thời gian.'
                      : `Đồng hồ đếm ngược ${Math.round(timeSummary.timeAllowedSeconds / 60)}:00 sẽ bắt đầu khi nhấn Start Examination.`}
                  </span>
                </div>
              </div>
            </div>

            {/* 4 Mode Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label
                className={`rounded-lg border-2 p-3.5 cursor-pointer transition flex items-start gap-3 ${
                  mode === 'exam'
                    ? 'border-[#0073BB] bg-blue-50/40'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="exam-mode"
                  checked={mode === 'exam'}
                  onChange={() => handleSelectMode('exam')}
                  className="mt-1 accent-[#0073BB]"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#0073BB]" />
                    <span className="font-bold text-sm text-[#16191F]">
                      1. Strict Exam Mode (Thi Thật)
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Chuẩn phòng thi Pearson VUE: ẩn đáp án và ẩn Scored/Unscored suốt quá trình làm
                    bài, chỉ chấm điểm khi nộp.
                  </p>
                </div>
              </label>

              <label
                className={`rounded-lg border-2 p-3.5 cursor-pointer transition flex items-start gap-3 ${
                  mode === 'practice'
                    ? 'border-[#FF9900] bg-amber-50/40'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="exam-mode"
                  checked={mode === 'practice'}
                  onChange={() => handleSelectMode('practice')}
                  className="mt-1 accent-[#FF9900]"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#C45500]" />
                    <span className="font-bold text-sm text-[#16191F]">
                      2. Practice Study Mode (Vừa Thi Vừa Học)
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Có thêm nút <strong>Check Answer</strong> ở từng câu để xem ngay đáp án đúng và
                    giải thích Tiếng Việt.
                  </p>
                </div>
              </label>

              <label
                className={`rounded-lg border-2 p-3.5 cursor-pointer transition flex items-start gap-3 ${
                  mode === 'review'
                    ? 'border-emerald-600 bg-emerald-50/40'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="exam-mode"
                  checked={mode === 'review'}
                  onChange={() => handleSelectMode('review')}
                  className="mt-1 accent-emerald-600"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-emerald-700" />
                    <span className="font-bold text-sm text-[#16191F]">
                      3. Rapid Review / Flashcard (Ôn Nhanh)
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Tự động bật chế độ không giới hạn giờ (Untimed) và cho phép mở đáp án + giải thích
                    ngay lập tức để cày kiến thức.
                  </p>
                </div>
              </label>

              <label
                className={`rounded-lg border-2 p-3.5 cursor-pointer transition flex items-start gap-3 ${
                  mode === 'sprint'
                    ? 'border-purple-600 bg-purple-50/40'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="exam-mode"
                  checked={mode === 'sprint'}
                  onChange={() => handleSelectMode('sprint')}
                  className="mt-1 accent-purple-600"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-purple-700" />
                    <span className="font-bold text-sm text-[#16191F]">
                      4. Quick Timed Sprint (Đề Ngẫu Nhiên 20 Câu)
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Bốc ngẫu nhiên 20 câu + xáo trộn cả thứ tự đáp án A/B/C/D để luyện phản xạ nhanh
                    trong ~25 phút.
                  </p>
                </div>
              </label>
            </div>
          </section>

          {/* Smart Shuffle, Domain Filter & ESL Timer Options */}
          <section className="bg-white rounded-lg border border-slate-200 p-6 shadow-xs space-y-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-[#FF9900] pb-2 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#FF9900]" />
              <span>TÙY CHỈNH ĐỀ THI THÔNG MINH (SHUFFLE · DOMAIN · ESL TIMER)</span>
            </h2>

            {/* Shuffle Toggles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <label className="flex items-start justify-between gap-3 p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 cursor-pointer hover:border-[#0073BB]">
                <div>
                  <div className="text-sm font-bold text-[#16191F] flex items-center gap-1.5">
                    <Shuffle className="w-4 h-4 text-[#0073BB]" />
                    <span>Xáo trộn thứ tự câu hỏi (Shuffle Questions)</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Trộn ngẫu nhiên câu hỏi mỗi lần thi. Các cụm câu <em>Case Study</em> vẫn tự
                    động đi liền nhau.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#0073BB]"
                />
              </label>

              <label className="flex items-start justify-between gap-3 p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 cursor-pointer hover:border-[#0073BB]">
                <div>
                  <div className="text-sm font-bold text-[#16191F] flex items-center gap-1.5">
                    <Shuffle className="w-4 h-4 text-[#C45500]" />
                    <span>Xáo trộn đáp án A/B/C/D (Shuffle Options)</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Đảo vị trí đáp án cho câu Single/Multiple để tránh học vẹt chữ cái đáp án.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#0073BB]"
                />
              </label>
            </div>

            {/* Question Count & Timer Presets */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-bold text-slate-700 mb-2">Số lượng câu muốn làm</div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { val: 10 as const, label: '10 câu' },
                    { val: 20 as const, label: '20 câu' },
                    { val: 30 as const, label: '30 câu' },
                    {
                      val: 'all' as const,
                      label: `Toàn bộ (${matchingQuestions.length} câu)`,
                    },
                  ].map((opt) => (
                    <button
                      key={String(opt.val)}
                      type="button"
                      onClick={() => setQuestionLimit(opt.val)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition cursor-pointer ${
                        questionLimit === opt.val
                          ? 'bg-[#232F3E] text-white border-[#232F3E]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-700 mb-2">
                  Chế độ thời gian (Timer Preset)
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'standard' as const, label: 'Chuẩn (1x)' },
                    { id: 'esl30' as const, label: 'ESL +30 phút' },
                    { id: 'fast' as const, label: 'Tốc độ (0.75x)' },
                    { id: 'untimed' as const, label: 'Không giới hạn' },
                  ].map((tp) => (
                    <button
                      key={tp.id}
                      type="button"
                      onClick={() => setTimePreset(tp.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition cursor-pointer ${
                        timePreset === tp.id
                          ? 'bg-[#0073BB] text-white border-[#0073BB]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {tp.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Domain Filter Pills */}
            {uniqueDomains.length > 0 && !initialPreset?.customQuestionSubset && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#0073BB]" />
                    <span>Lọc theo Domain kiến thức (bỏ trống = thi tất cả Domain)</span>
                  </span>
                  {selectedDomains.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedDomains([])}
                      className="text-xs font-semibold text-[#0073BB] hover:underline cursor-pointer"
                    >
                      Chọn tất cả
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {uniqueDomains.map((dom) => {
                    const active = selectedDomains.includes(dom.key);
                    return (
                      <button
                        key={dom.key}
                        type="button"
                        onClick={() => toggleDomain(dom.key)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-[#FF9900] text-[#16191F] border-[#EC7211]'
                            : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {dom.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {initialPreset?.customQuestionSubset && (
              <div className="bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5 text-xs text-amber-900 font-medium">
                Đang ở chế độ luyện tập tập trung cho <strong>{effectiveQuestionCount}</strong> câu
                hỏi được chọn từ Ngân hàng câu sai / Đã lưu.
              </div>
            )}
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
              <span className="text-sm font-medium text-[#16191F]">
                Tôi đã đọc hướng dẫn kỳ thi và sẵn sàng bắt đầu.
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
              disabled={!agreed || effectiveQuestionCount === 0}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-md bg-[#FF9900] hover:bg-[#EC7211] disabled:opacity-50 text-[#16191F] text-sm font-extrabold shadow-sm transition cursor-pointer"
            >
              <span>Start Examination ({effectiveQuestionCount} câu)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
