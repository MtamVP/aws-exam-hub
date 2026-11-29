import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  History,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { CertificationLevel, Exam, ExamAttempt, ExamSession } from '../types/exam';
import { formatDuration, isQuestionAnswered } from '../utils/scoring';
import { downloadSessionJson } from '../utils/storage';

interface DashboardProps {
  exams: Exam[];
  attempts: ExamAttempt[];
  activeSessions: Record<string, ExamSession>;
  statusBanner?: { type: 'success' | 'error'; text: string } | null;
  onDismissBanner?: () => void;
  onImportSessionFile: (file: File) => void;
  onSelectExam: (exam: Exam) => void;
  onResumeSession: (exam: Exam, session: ExamSession) => void;
  onDiscardSession: (examId: string) => void;
  onOpenImportModal: (initialTab?: 'pdf' | 'json' | 'prompt') => void;
  onDeleteCustomExam: (examId: string) => void;
  onViewAttemptReport: (attempt: ExamAttempt) => void;
  onDeleteAttempt: (attemptId: string) => void;
}

const LEVEL_STYLES: Record<CertificationLevel, { bar: string; badge: string }> = {
  Foundational: {
    bar: 'bg-[#232F3E]',
    badge: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  Associate: {
    bar: 'bg-[#1D4ED8]',
    badge: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  Professional: {
    bar: 'bg-[#0F766E]',
    badge: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  Specialty: {
    bar: 'bg-[#6D28D9]',
    badge: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  Custom: {
    bar: 'bg-[#D97706]',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

export const Dashboard: React.FC<DashboardProps> = ({
  exams,
  attempts,
  activeSessions,
  statusBanner,
  onDismissBanner,
  onImportSessionFile,
  onSelectExam,
  onResumeSession,
  onDiscardSession,
  onOpenImportModal,
  onDeleteCustomExam,
  onViewAttemptReport,
  onDeleteAttempt,
}) => {
  const [activeTab, setActiveTab] = useState<'library' | 'history'>('library');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLevel, setFilterLevel] = useState<string>('ALL');
  const sessionFileInputRef = useRef<HTMLInputElement | null>(null);

  const stats = useMemo(() => {
    const totalAttempts = attempts.length;
    const passedCount = attempts.filter((a) => a.passed).length;
    const bestScore = attempts.reduce((max, a) => Math.max(max, a.scaledScore), 0);
    const passRate = totalAttempts > 0 ? Math.round((passedCount / totalAttempts) * 100) : 0;
    return { totalAttempts, passedCount, bestScore, passRate };
  }, [attempts]);

  const filteredExams = useMemo(() => {
    return exams.filter((exam) => {
      const matchesQuery =
        !searchQuery.trim() ||
        exam.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exam.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (exam.subtitle ?? '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesFilter =
        filterLevel === 'ALL' ||
        (filterLevel === 'IMPORTED' ? exam.source !== 'builtin' : exam.level === filterLevel);
      return matchesQuery && matchesFilter;
    });
  }, [exams, searchQuery, filterLevel]);

  const handleExportExamJson = (exam: Exam) => {
    const blob = new Blob([JSON.stringify(exam, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exam.code.toLowerCase()}-exam.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F3F3]">
      {/* Authentic AWS / Pearson VUE Top Header */}
      <header className="bg-[#232F3E] text-white border-b-4 border-[#FF9900] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-[#161E27] border border-slate-700 flex items-center justify-center shrink-0">
              <span className="font-bold text-sm tracking-tight text-white">
                AWS<span className="text-[#FF9900]">.</span>
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#FF9900]">
                <span>AWS Training &amp; Certification</span>
                <span className="text-slate-500">|</span>
                <span className="text-slate-300">Pearson VUE Testing Simulator</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                AWS Certification Practice Exam Hub
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={sessionFileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportSessionFile(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => sessionFileInputRef.current?.click()}
              title="Nhập file phiên làm bài (.json) để làm tiếp từ máy khác"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-slate-500 bg-[#1B2531] hover:bg-[#2E3C4E] text-sm font-medium text-slate-100 transition cursor-pointer"
            >
              <Upload className="w-4 h-4 text-emerald-400" />
              <span>Nhập phiên (.json)</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenImportModal('prompt')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-slate-500 bg-[#1B2531] hover:bg-[#2E3C4E] text-sm font-medium text-slate-100 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#FF9900]" />
              <span>AI Prompt Studio</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenImportModal('pdf')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-sm font-bold shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tải Đề PDF / Nhập JSON</span>
            </button>
          </div>
        </div>

        {/* Sub-Nav Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 border-t border-slate-700/70">
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`py-3 text-sm font-semibold border-b-2 transition inline-flex items-center gap-2 cursor-pointer ${
              activeTab === 'library'
                ? 'border-[#FF9900] text-[#FF9900]'
                : 'border-transparent text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Kho Đề Thi ({exams.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-3 text-sm font-semibold border-b-2 transition inline-flex items-center gap-2 cursor-pointer ${
              activeTab === 'history'
                ? 'border-[#FF9900] text-[#FF9900]'
                : 'border-transparent text-slate-300 hover:text-white'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Lịch Sử Làm Bài ({attempts.length})</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {statusBanner && (
          <div
            className={`rounded-lg border px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3 ${
              statusBanner.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {statusBanner.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <span>{statusBanner.text}</span>
            </div>
            {onDismissBanner && (
              <button
                type="button"
                onClick={onDismissBanner}
                className="p-1 rounded hover:bg-black/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
        {/* KPI Row */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span>Đề Thi Hiện Có</span>
              <FileText className="w-4 h-4 text-[#0073BB]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#16191F]">{exams.length}</div>
            <p className="text-xs text-slate-500 mt-0.5">
              {exams.filter((e) => e.source === 'builtin').length} đề chuẩn +{' '}
              {exams.filter((e) => e.source !== 'builtin').length} đề tự tải lên
            </p>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span>Lượt Thi Đã Nộp</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#16191F]">{stats.totalAttempts}</div>
            <p className="text-xs text-slate-500 mt-0.5">
              {stats.passedCount} lần đạt chuẩn PASS
            </p>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span>Điểm Cao Nhất</span>
              <Trophy className="w-4 h-4 text-[#FF9900]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#16191F]">
              {stats.bestScore > 0 ? `${stats.bestScore} / 1000` : '—'}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Thang điểm quy đổi 100–1000</p>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span>Tỷ Lệ Đạt (Pass Rate)</span>
              <Award className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#16191F]">
              {stats.totalAttempts > 0 ? `${stats.passRate}%` : '—'}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Tính trên 50 câu SCORED</p>
          </div>
        </section>

        {activeTab === 'library' ? (
          <>
            {/* Search & Filter Toolbar */}
            <section className="bg-white rounded-lg border border-slate-200 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shadow-xs">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo mã đề (CLF-C02, AIF-C01, SAA-C03) hoặc tên kỳ thi..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0073BB] focus:border-[#0073BB]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'ALL', label: 'Tất cả' },
                  { id: 'Foundational', label: 'Foundational' },
                  { id: 'Associate', label: 'Associate' },
                  { id: 'Professional', label: 'Professional' },
                  { id: 'IMPORTED', label: 'Đề đã tải lên' },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setFilterLevel(pill.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      filterLevel === pill.id
                        ? 'bg-[#232F3E] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Exam Cards Grid */}
            {filteredExams.length === 0 ? (
              <div className="bg-white rounded-lg border border-dashed border-slate-300 p-10 text-center">
                <p className="text-slate-600 font-medium">
                  Không tìm thấy đề thi phù hợp với bộ lọc hiện tại.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setFilterLevel('ALL');
                  }}
                  className="mt-3 text-sm font-semibold text-[#0073BB] hover:underline cursor-pointer"
                >
                  Đặt lại bộ lọc
                </button>
              </div>
            ) : (
              <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredExams.map((exam) => {
                  const style = LEVEL_STYLES[exam.level] ?? LEVEL_STYLES.Custom;
                  const session = activeSessions[exam.id];
                  const examAttempts = attempts.filter((a) => a.examId === exam.id);
                  const latestAttempt = examAttempts[0];
                  const sessionAnsweredCount = session
                    ? exam.questions.filter((q) =>
                        isQuestionAnswered(q, session.answers[q.number]),
                      ).length
                    : 0;

                  return (
                    <article
                      key={exam.id}
                      className="bg-white rounded-lg border border-slate-200 shadow-xs hover:shadow-md transition flex flex-col overflow-hidden"
                    >
                      <div className={`h-1.5 w-full ${style.bar}`} />

                      <div className="p-5 flex-1 flex flex-col">
                        {/* Top Badges */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded bg-[#232F3E] text-white font-mono text-xs font-bold tracking-wide">
                              {exam.code}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded border text-xs font-medium ${style.badge}`}
                            >
                              {exam.level}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-medium">
                              {exam.source === 'builtin'
                                ? 'Đề gốc chuẩn'
                                : exam.source === 'pdf'
                                  ? 'PDF Parsed'
                                  : 'JSON Imported'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleExportExamJson(exam)}
                              title="Xuất đề thi ra file JSON"
                              className="p-1.5 rounded text-slate-400 hover:text-[#0073BB] hover:bg-slate-100 transition cursor-pointer"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            {exam.source !== 'builtin' && (
                              <button
                                type="button"
                                onClick={() => onDeleteCustomExam(exam.id)}
                                title="Xóa đề thi tự nhập"
                                className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Title */}
                        <h2 className="mt-3 text-lg font-bold text-[#16191F] leading-snug">
                          {exam.title}
                        </h2>
                        {exam.subtitle && (
                          <p className="mt-1 text-xs text-slate-500 line-clamp-2">{exam.subtitle}</p>
                        )}

                        {/* Key Metrics */}
                        <div className="mt-4 grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200/80 rounded-md p-2.5 text-center">
                          <div>
                            <div className="text-[11px] uppercase font-semibold text-slate-500">
                              Số câu
                            </div>
                            <div className="text-sm font-bold text-[#16191F]">
                              {exam.totalQuestions}{' '}
                              <span className="text-xs font-normal text-slate-500">
                                ({exam.scoredQuestionsCount} scored)
                              </span>
                            </div>
                          </div>
                          <div className="border-x border-slate-200">
                            <div className="text-[11px] uppercase font-semibold text-slate-500">
                              Thời gian
                            </div>
                            <div className="text-sm font-bold text-[#16191F]">
                              {exam.timeAllowedMinutes} phút
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] uppercase font-semibold text-slate-500">
                              Điểm đạt
                            </div>
                            <div className="text-sm font-bold text-[#16191F]">
                              {exam.passingScore}/1000
                            </div>
                          </div>
                        </div>

                        {/* Domain Pills */}
                        {exam.domains.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {exam.domains.slice(0, 4).map((d) => (
                              <span
                                key={d.id + d.name}
                                className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700"
                              >
                                {d.name.replace(/^Domain\s*\d+\s*:\s*/i, `${d.id}: `)} (
                                {d.weightPercent}%)
                              </span>
                            ))}
                            {exam.domains.length > 4 && (
                              <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-500">
                                +{exam.domains.length - 4} domain
                              </span>
                            )}
                          </div>
                        )}

                        {/* Active Session or Last Attempt Banner */}
                        <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5 mt-auto">
                          {session && (
                            <div className="bg-amber-50 border border-amber-200 rounded-md p-2.5 flex flex-wrap items-center justify-between gap-2">
                              <div className="text-xs text-amber-900">
                                <span className="font-bold">Đang làm dở:</span> Câu{' '}
                                {session.currentQuestionIndex + 1}/{exam.totalQuestions} · Đã chọn{' '}
                                {sessionAnsweredCount} · Còn{' '}
                                <span className="font-mono font-semibold">
                                  {formatDuration(session.remainingSeconds)}
                                </span>
                              </div>
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => downloadSessionJson(exam, session)}
                                  title="Xuất file phiên làm bài (.json) để làm tiếp trên máy khác"
                                  className="text-xs text-[#0073BB] hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Xuất phiên</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDiscardSession(exam.id)}
                                  title="Hủy phiên làm dở"
                                  className="text-xs text-amber-800 hover:text-red-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Làm lại</span>
                                </button>
                              </div>
                            </div>
                          )}

                          {!session && latestAttempt && (
                            <div className="flex items-center justify-between text-xs bg-slate-50 rounded-md px-3 py-2 border border-slate-200/70">
                              <span className="text-slate-600">
                                Lần gần nhất:{' '}
                                <strong className="text-[#16191F]">
                                  {latestAttempt.scaledScore}/1000
                                </strong>{' '}
                                ({latestAttempt.scoredCorrect}/{latestAttempt.scoredTotal} scored)
                              </span>
                              <button
                                type="button"
                                onClick={() => onViewAttemptReport(latestAttempt)}
                                className={`font-bold inline-flex items-center gap-1 hover:underline cursor-pointer ${
                                  latestAttempt.passed ? 'text-emerald-700' : 'text-rose-700'
                                }`}
                              >
                                {latestAttempt.passed ? 'PASS' : 'FAIL'} — Xem báo cáo
                              </button>
                            </div>
                          )}

                          {/* Primary Action Buttons */}
                          <div className="flex items-center gap-2.5">
                            {session ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onResumeSession(exam, session)}
                                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-sm font-bold transition cursor-pointer"
                                >
                                  <Play className="w-4 h-4 fill-current" />
                                  <span>Tiếp tục bài thi</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onSelectExam(exam)}
                                  className="px-3.5 py-2.5 rounded-md border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition cursor-pointer"
                                >
                                  Thi mới
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onSelectExam(exam)}
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#232F3E] hover:bg-[#161E27] text-white text-sm font-semibold transition cursor-pointer"
                              >
                                <Play className="w-4 h-4 text-[#FF9900] fill-[#FF9900]" />
                                <span>Vào Phòng Thi (Pearson VUE)</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}

            {/* Quick Upload / AI Workflow Callout */}
            <section className="bg-white rounded-lg border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-[#16191F] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FF9900]" />
                  <span>Muốn thêm nhiều đề thi AWS mới (SAA-C03, DVA-C02, SOA-C02, PDF từ máy)?</span>
                </h3>
                <p className="text-xs text-slate-600 max-w-3xl">
                  Bạn có thể tải trực tiếp file PDF có format tương tự đề mẫu lên để hệ thống tự
                  động tách câu hỏi &amp; bảng đáp án, hoặc dùng <strong>AI Prompt Studio</strong>{' '}
                  tạo prompt chuẩn để nhờ AI sinh đề JSON rồi dán vào đây thi ngay với đồng hồ bấm
                  giờ y như thật.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenImportModal('pdf')}
                  className="px-3.5 py-2 rounded-md border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-[#16191F] cursor-pointer"
                >
                  Upload PDF đề thi
                </button>
                <button
                  type="button"
                  onClick={() => onOpenImportModal('prompt')}
                  className="px-3.5 py-2 rounded-md bg-[#FF9900] hover:bg-[#EC7211] text-xs font-bold text-[#16191F] cursor-pointer"
                >
                  Mở AI Prompt Studio
                </button>
              </div>
            </section>
          </>
        ) : (
          /* Exam History Table */
          <section className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#16191F]">Lịch Sử Các Lần Thi Thử</h2>
                <p className="text-xs text-slate-500">
                  Nhấn vào từng lần thi để xem lại Official Score Report và giải thích chi tiết từng
                  câu.
                </p>
              </div>
            </div>

            {attempts.length === 0 ? (
              <div className="p-12 text-center">
                <Clock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-600">
                  Bạn chưa hoàn thành bài thi nào. Hãy chọn một đề thi ở tab Kho Đề Thi để bắt đầu!
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold">
                      <th className="py-3 px-4">Kỳ thi</th>
                      <th className="py-3 px-4">Thí sinh &amp; Chế độ</th>
                      <th className="py-3 px-4">Ngày nộp bài</th>
                      <th className="py-3 px-4">Thời gian làm</th>
                      <th className="py-3 px-4">Điểm quy đổi</th>
                      <th className="py-3 px-4">Kết quả</th>
                      <th className="py-3 px-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attempts.map((att) => (
                      <tr key={att.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4">
                          <span className="inline-block px-2 py-0.5 rounded bg-[#232F3E] text-white font-mono text-xs font-bold mr-2">
                            {att.examCode}
                          </span>
                          <span className="font-semibold text-[#16191F]">{att.examTitle}</span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          <div className="font-medium text-slate-800">{att.candidateName}</div>
                          <div>{att.mode === 'exam' ? 'Strict Exam' : 'Practice Mode'}</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {new Date(att.completedAt).toLocaleString('vi-VN')}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700">
                          {formatDuration(att.timeUsedSeconds)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#16191F]">{att.scaledScore} / 1000</div>
                          <div className="text-[11px] text-slate-500">
                            {att.scoredCorrect}/{att.scoredTotal} scored · {att.totalCorrect}/
                            {att.totalQuestions} tổng
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {att.passed ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              PASS
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                              <XCircle className="w-3.5 h-3.5" />
                              FAIL
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => onViewAttemptReport(att)}
                            className="px-3 py-1.5 rounded bg-[#0073BB] hover:bg-[#005B96] text-white text-xs font-semibold cursor-pointer"
                          >
                            Score Report
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAttempt(att.id)}
                            title="Xóa lịch sử này"
                            className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 align-middle cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
