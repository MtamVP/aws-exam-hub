import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  History,
  Layers,
  Loader2,
  Package,
  Play,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  BookmarkEntry,
  CertificationLevel,
  Exam,
  ExamAttempt,
  ExamLaunchConfig,
  ExamSession,
} from '../types/exam';
import { normalizeDomainKey } from '../utils/examBuilder';
import {
  formatCorrectAnswer,
  formatDuration,
  isQuestionAnswered,
} from '../utils/scoring';
import {
  downloadCommunityBundle,
  downloadSessionJson,
  exportAttemptsToCsv,
} from '../utils/storage';

const LearnHub = lazy(() =>
  import('./LearnHub').then((m) => ({ default: m.LearnHub })),
);

interface DashboardProps {
  exams: Exam[];
  loadingExamId?: string | null;
  attempts: ExamAttempt[];
  activeSessions: Record<string, ExamSession>;
  bookmarks: BookmarkEntry[];
  statusBanner?: { type: 'success' | 'error'; text: string } | null;
  onDismissBanner?: () => void;
  onImportSessionFile: (file: File) => void;
  onEnsureExamLoaded?: (examId: string) => Promise<Exam | null>;
  onEnsureExamsLoaded?: (examIds: string[]) => Promise<Record<string, Exam>>;
  onSelectExam: (exam: Exam, preset?: Partial<ExamLaunchConfig>) => void;
  onResumeSession: (exam: Exam, session: ExamSession) => void;
  onDiscardSession: (examId: string) => void;
  onOpenImportModal: (initialTab?: 'pdf' | 'json' | 'prompt') => void;
  onDeleteCustomExam: (examId: string) => void;
  onViewAttemptReport: (attempt: ExamAttempt) => void;
  onDeleteAttempt: (attemptId: string) => void;
  onToggleBookmark: (examId: string, questionNumber: number) => void;
  onAskAiTopic?: (title: string, prompt: string) => void;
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
  loadingExamId,
  attempts,
  activeSessions,
  bookmarks,
  statusBanner,
  onDismissBanner,
  onImportSessionFile,
  onEnsureExamLoaded,
  onEnsureExamsLoaded,
  onSelectExam,
  onResumeSession,
  onDiscardSession,
  onOpenImportModal,
  onDeleteCustomExam,
  onViewAttemptReport,
  onDeleteAttempt,
  onToggleBookmark,
  onAskAiTopic,
}) => {
  const [activeTab, setActiveTab] = useState<
    'library' | 'learn' | 'notebook' | 'analytics' | 'history'
  >('library');
  const [notebookSubTab, setNotebookSubTab] = useState<'mistakes' | 'bookmarks'>('mistakes');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLevel, setFilterLevel] = useState<string>('ALL');
  const [filterCert, setFilterCert] = useState<string>('ALL');
  const [expandedNotebookKey, setExpandedNotebookKey] = useState<string | null>(null);
  const sessionFileInputRef = useRef<HTMLInputElement | null>(null);

  const examMap = useMemo(() => new Map(exams.map((e) => [e.id, e])), [exams]);

  const certFilterOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of exams) {
      counts.set(e.code, (counts.get(e.code) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [exams]);

  const stats = useMemo(() => {
    const totalAttempts = attempts.length;
    const passedCount = attempts.filter((a) => a.passed).length;
    const bestScore = attempts.reduce((max, a) => Math.max(max, a.scaledScore), 0);
    const passRate = totalAttempts > 0 ? Math.round((passedCount / totalAttempts) * 100) : 0;
    return { totalAttempts, passedCount, bestScore, passRate };
  }, [attempts]);

  const filteredExams = useMemo(() => {
    return exams.filter((exam) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        exam.code.toLowerCase().includes(q) ||
        exam.title.toLowerCase().includes(q) ||
        (exam.subtitle ?? '').toLowerCase().includes(q) ||
        (exam.author ?? '').toLowerCase().includes(q) ||
        (exam.tags ?? []).some((t) => t.toLowerCase().includes(q));
      const matchesFilter =
        filterLevel === 'ALL' ||
        (filterLevel === 'IMPORTED' ? exam.source !== 'builtin' : exam.level === filterLevel);
      const matchesCert = filterCert === 'ALL' || exam.code === filterCert;
      return matchesQuery && matchesFilter && matchesCert;
    });
  }, [exams, searchQuery, filterLevel, filterCert]);

  // Aggregate Mistake Bank grouped by Exam
  const mistakeGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        exam: Exam;
        items: Array<{ questionNumber: number; missCount: number }>;
      }
    >();

    for (const att of attempts) {
      const exam = examMap.get(att.examId);
      if (!exam) continue;
      let group = map.get(exam.id);
      if (!group) {
        group = { exam, items: [] };
        map.set(exam.id, group);
      }
      for (const [qNumStr, isCorrect] of Object.entries(att.questionResults)) {
        if (isCorrect === false) {
          const qNum = Number(qNumStr);
          const existing = group.items.find((it) => it.questionNumber === qNum);
          if (existing) existing.missCount += 1;
          else group.items.push({ questionNumber: qNum, missCount: 1 });
        }
      }
    }

    return Array.from(map.values())
      .filter((g) => g.items.length > 0)
      .map((g) => ({
        ...g,
        items: g.items.sort((a, b) => b.missCount - a.missCount || a.questionNumber - b.questionNumber),
      }));
  }, [attempts, examMap]);

  const totalUniqueMistakes = useMemo(
    () => mistakeGroups.reduce((sum, g) => sum + g.items.length, 0),
    [mistakeGroups],
  );

  // Aggregate Bookmarks grouped by Exam
  const bookmarkGroups = useMemo(() => {
    const map = new Map<string, { exam: Exam; entries: BookmarkEntry[] }>();
    for (const bm of bookmarks) {
      const exam = examMap.get(bm.examId);
      if (!exam) continue;
      let group = map.get(exam.id);
      if (!group) {
        group = { exam, entries: [] };
        map.set(exam.id, group);
      }
      group.entries.push(bm);
    }
    return Array.from(map.values());
  }, [bookmarks, examMap]);

  // Readiness & Domain Weak-Spot Analytics
  const domainAnalytics = useMemo(() => {
    const map = new Map<
      string,
      {
        exam: Exam;
        domainKey: string;
        domainLabel: string;
        correct: number;
        total: number;
      }
    >();

    for (const att of attempts) {
      const exam = examMap.get(att.examId);
      if (!exam) continue;
      for (const dr of att.domainResults) {
        const dKey = normalizeDomainKey(dr.domain);
        const compositeKey = `${exam.id}::${dKey}`;
        const existing = map.get(compositeKey) ?? {
          exam,
          domainKey: dKey,
          domainLabel: dr.domain,
          correct: 0,
          total: 0,
        };
        const denom = dr.scoredTotal > 0 ? dr.scoredTotal : dr.allTotal;
        const numer = dr.scoredTotal > 0 ? dr.scoredCorrect : dr.allCorrect;
        existing.correct += numer;
        existing.total += denom;
        map.set(compositeKey, existing);
      }
    }

    return Array.from(map.values())
      .filter((d) => d.total > 0)
      .map((d) => ({
        ...d,
        accuracy: Math.round((d.correct / d.total) * 100),
      }))
      .sort((a, b) => a.accuracy - b.accuracy);
  }, [attempts, examMap]);

  const [exportingBundle, setExportingBundle] = useState(false);

  // Lazy-load question bodies for exams referenced in Mistake Bank or Bookmarks
  useEffect(() => {
    if (activeTab !== 'notebook' || !onEnsureExamsLoaded) return;
    const neededIds = Array.from(
      new Set([
        ...mistakeGroups.map((g) => g.exam.id),
        ...bookmarkGroups.map((g) => g.exam.id),
      ]),
    ).filter((id) => {
      const ex = examMap.get(id);
      return ex && ex.questions.length === 0;
    });
    if (neededIds.length > 0) {
      void onEnsureExamsLoaded(neededIds);
    }
  }, [activeTab, mistakeGroups, bookmarkGroups, examMap, onEnsureExamsLoaded]);

  const handleExportExamJson = async (exam: Exam) => {
    const fullExam =
      exam.questions.length > 0 || !onEnsureExamLoaded
        ? exam
        : (await onEnsureExamLoaded(exam.id)) ?? exam;
    const blob = new Blob([JSON.stringify(fullExam, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fullExam.code.toLowerCase()}-exam.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCommunityBundle = async () => {
    if (exportingBundle) return;
    setExportingBundle(true);
    try {
      const missingIds = exams.filter((e) => e.questions.length === 0).map((e) => e.id);
      const loadedMap =
        missingIds.length > 0 && onEnsureExamsLoaded
          ? await onEnsureExamsLoaded(missingIds)
          : {};
      const fullExams = exams.map((e) => loadedMap[e.id] ?? e);
      downloadCommunityBundle(fullExams);
    } finally {
      setExportingBundle(false);
    }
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
                <span className="text-slate-300">Community Exam &amp; Study Hub</span>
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

        {/* Sub-Nav Tabs (4 Hub Tabs) */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-5 sm:gap-7 border-t border-slate-700/70 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`py-3 text-sm font-semibold border-b-2 transition inline-flex items-center gap-2 shrink-0 cursor-pointer ${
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
            onClick={() => setActiveTab('learn')}
            className={`py-3 text-sm font-semibold border-b-2 transition inline-flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'learn'
                ? 'border-[#FF9900] text-[#FF9900]'
                : 'border-transparent text-slate-300 hover:text-white'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Ôn Lý Thuyết</span>
            <span className="px-1.5 py-0.5 rounded bg-[#FF9900]/20 text-[#FF9900] text-[10px] font-bold">
              SAA
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notebook')}
            className={`py-3 text-sm font-semibold border-b-2 transition inline-flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'notebook'
                ? 'border-[#FF9900] text-[#FF9900]'
                : 'border-transparent text-slate-300 hover:text-white'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>Sổ Tay &amp; Câu Sai ({totalUniqueMistakes + bookmarks.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`py-3 text-sm font-semibold border-b-2 transition inline-flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'analytics'
                ? 'border-[#FF9900] text-[#FF9900]'
                : 'border-transparent text-slate-300 hover:text-white'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Thống Kê &amp; Năng Lực</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-3 text-sm font-semibold border-b-2 transition inline-flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'history'
                ? 'border-[#FF9900] text-[#FF9900]'
                : 'border-transparent text-slate-300 hover:text-white'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Lịch Sử ({attempts.length})</span>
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

        {/* KPI Row (hidden inside LearnHub to maximize study workspace) */}
        {activeTab !== 'learn' && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span>Đề Thi Hiện Có</span>
              <FileText className="w-4 h-4 text-[#0073BB]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#16191F]">{exams.length}</div>
            <p className="text-xs text-slate-500 mt-0.5">
              {exams.filter((e) => e.source === 'builtin').length} đề chuẩn +{' '}
              {exams.filter((e) => e.source !== 'builtin').length} đề cộng đồng
            </p>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span>Lượt Thi Đã Nộp</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#16191F]">{stats.totalAttempts}</div>
            <p className="text-xs text-slate-500 mt-0.5">{stats.passedCount} lần đạt chuẩn PASS</p>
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
            <p className="text-xs text-slate-500 mt-0.5">
              {totalUniqueMistakes} câu sai · {bookmarks.length} câu đã lưu
            </p>
          </div>
          </section>
        )}

        {/* TAB 0: LEARN HUB (THEORY BY CERTIFICATION & SECTION) */}
        {activeTab === 'learn' && (
          <Suspense
            fallback={
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center space-y-2">
                <Loader2 className="w-7 h-7 animate-spin text-[#0073BB] mx-auto" />
                <p className="text-sm font-semibold text-slate-700">
                  Đang mở không gian Ôn Lý Thuyết...
                </p>
              </div>
            }
          >
            <LearnHub
              onGoToCertExams={(certCode) => {
                setFilterCert(certCode);
                setFilterLevel('ALL');
                setSearchQuery('');
                setActiveTab('library');
              }}
              onAskAiTopic={onAskAiTopic}
            />
          </Suspense>
        )}

        {/* TAB 1: EXAM LIBRARY */}
        {activeTab === 'library' && (
          <>
            {/* Search & Filter Toolbar */}
            <section className="bg-white rounded-lg border border-slate-200 p-4 space-y-3 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm mã đề, tên kỳ thi, tác giả hoặc tag..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0073BB] focus:border-[#0073BB]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'ALL', label: 'Tất cả cấp' },
                      { id: 'Foundational', label: 'Foundational' },
                      { id: 'Associate', label: 'Associate' },
                      { id: 'Professional', label: 'Professional' },
                      { id: 'IMPORTED', label: 'Đề cộng đồng' },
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

                  <button
                    type="button"
                    disabled={exportingBundle}
                    onClick={() => void handleExportCommunityBundle()}
                    title="Xuất toàn bộ bộ đề thành 1 file JSON để chia sẻ cho cộng đồng"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-60"
                  >
                    {exportingBundle ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0073BB]" />
                    ) : (
                      <Package className="w-3.5 h-3.5 text-[#0073BB]" />
                    )}
                    <span>{exportingBundle ? 'Đang gom dữ liệu...' : 'Xuất Gói Đề (.json)'}</span>
                  </button>
                </div>
              </div>

              {/* Certification Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold uppercase text-slate-400 mr-1">
                    Chứng chỉ:
                  </span>
                  <button
                    type="button"
                    onClick={() => setFilterCert('ALL')}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition ${
                      filterCert === 'ALL'
                        ? 'bg-[#0073BB] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    Tất cả ({exams.length})
                  </button>
                  {certFilterOptions.map(([code, count]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setFilterCert(code)}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition ${
                        filterCert === code
                          ? 'bg-[#0073BB] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {code} ({count})
                    </button>
                  ))}
                </div>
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
                    setFilterCert('ALL');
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
                  const isThisExamLoading = loadingExamId === exam.id;
                  const sessionAnsweredCount = session
                    ? exam.questions.length > 0
                      ? exam.questions.filter((q) =>
                          isQuestionAnswered(q, session.answers[q.number]),
                        ).length
                      : Object.values(session.answers).filter(
                          (ans) =>
                            (ans?.selected?.length ?? 0) > 0 ||
                            (ans?.order?.length ?? 0) > 0 ||
                            (ans?.mapping ? Object.keys(ans.mapping).length > 0 : false),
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
                            {exam.author && (
                              <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-medium">
                                by {exam.author}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleExportExamJson(exam)}
                              title="Xuất đề thi ra file JSON để chia sẻ"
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

                        {exam.tags && exam.tags.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {exam.tags.map((tag) => (
                              <span
                                key={tag}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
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
                                {session.currentQuestionIndex + 1}/
                                {session.questionOrder?.length ?? exam.totalQuestions} · Đã chọn{' '}
                                {sessionAnsweredCount} ·{' '}
                                <span className="font-mono font-semibold">
                                  {session.untimed
                                    ? `Đã làm ${formatDuration(session.elapsedSeconds ?? 0)}`
                                    : `Còn ${formatDuration(session.remainingSeconds)}`}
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
                          <div className="flex flex-wrap items-center gap-2">
                            {session ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isThisExamLoading}
                                  onClick={() => onResumeSession(exam, session)}
                                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-sm font-bold transition cursor-pointer disabled:opacity-60"
                                >
                                  {isThisExamLoading ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Play className="w-4 h-4 fill-current" />
                                  )}
                                  <span>{isThisExamLoading ? 'Đang tải đề...' : 'Tiếp tục bài thi'}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isThisExamLoading}
                                  onClick={() => onSelectExam(exam)}
                                  className="px-3.5 py-2.5 rounded-md border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition cursor-pointer disabled:opacity-60"
                                >
                                  Thi mới
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled={isThisExamLoading}
                                  onClick={() => onSelectExam(exam)}
                                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#232F3E] hover:bg-[#161E27] text-white text-sm font-semibold transition cursor-pointer disabled:opacity-60"
                                >
                                  {isThisExamLoading ? (
                                    <Loader2 className="w-4 h-4 animate-spin text-[#FF9900]" />
                                  ) : (
                                    <Play className="w-4 h-4 text-[#FF9900] fill-[#FF9900]" />
                                  )}
                                  <span>{isThisExamLoading ? 'Đang tải đề...' : 'Vào Phòng Thi'}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isThisExamLoading}
                                  onClick={() =>
                                    onSelectExam(exam, {
                                      mode: 'sprint',
                                      shuffleQuestions: true,
                                      shuffleOptions: true,
                                      questionLimit: Math.min(20, exam.totalQuestions),
                                    })
                                  }
                                  title="Bốc ngẫu nhiên 20 câu & xáo trộn đáp án A/B/C/D"
                                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#16191F] transition cursor-pointer disabled:opacity-60"
                                >
                                  <Shuffle className="w-3.5 h-3.5 text-[#0073BB]" />
                                  <span>Ngẫu nhiên 20 câu</span>
                                </button>
                              </>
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
                  <span>Đóng góp &amp; chia sẻ đề AWS mới cho cộng đồng (PDF / JSON / Link URL)</span>
                </h3>
                <p className="text-xs text-slate-600 max-w-3xl">
                  Tải trực tiếp file PDF đề thi, dán JSON / link GitHub Raw từ bạn bè, hoặc dùng{' '}
                  <strong>AI Prompt Studio</strong> sinh bộ đề mới rồi xuất gói <code>.json</code>{' '}
                  chia sẻ cho cả nhóm cùng ôn luyện.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenImportModal('json')}
                  className="px-3.5 py-2 rounded-md border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-[#16191F] cursor-pointer"
                >
                  Nhập JSON / Link URL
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
        )}

        {/* TAB 2: MISTAKE BANK & BOOKMARKS */}
        {activeTab === 'notebook' && (
          <section className="space-y-4">
            <div className="bg-white rounded-lg border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNotebookSubTab('mistakes')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                    notebookSubTab === 'mistakes'
                      ? 'bg-rose-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Ngân Hàng Câu Hay Sai ({totalUniqueMistakes})
                </button>
                <button
                  type="button"
                  onClick={() => setNotebookSubTab('bookmarks')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                    notebookSubTab === 'bookmarks'
                      ? 'bg-[#0073BB] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Câu Hỏi Đã Lưu ({bookmarks.length})
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Tổng hợp tự động từ lịch sử làm bài và các câu bạn đánh dấu Bookmark.
              </p>
            </div>

            {notebookSubTab === 'mistakes' ? (
              mistakeGroups.length === 0 ? (
                <div className="bg-white rounded-lg border border-slate-200 p-10 text-center text-sm text-slate-500">
                  Chưa có câu sai nào được ghi nhận. Hãy hoàn thành ít nhất 1 lượt thi thử!
                </div>
              ) : (
                <div className="space-y-4">
                  {mistakeGroups.map(({ exam, items }) => (
                    <div
                      key={exam.id}
                      className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs"
                    >
                      <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="px-2 py-0.5 rounded bg-[#232F3E] text-white font-mono text-xs font-bold mr-2">
                            {exam.code}
                          </span>
                          <span className="font-bold text-sm text-[#16191F]">{exam.title}</span>
                          <span className="ml-2 text-xs text-rose-700 font-semibold">
                            ({items.length} câu từng làm sai)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onSelectExam(exam, {
                              mode: 'practice',
                              shuffleQuestions: true,
                              shuffleOptions: true,
                              timePreset: 'untimed',
                              customQuestionSubset: items.map((i) => i.questionNumber),
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-xs font-extrabold cursor-pointer"
                        >
                          <Target className="w-3.5 h-3.5" />
                          <span>Luyện Tập {items.length} Câu Sai</span>
                        </button>
                      </div>

                      <div className="divide-y divide-slate-100">
                        {exam.questions.length === 0 ? (
                          <div className="p-5 flex items-center gap-2 text-xs text-slate-500">
                            <Loader2 className="w-4 h-4 animate-spin text-[#0073BB]" />
                            <span>Đang tải chi tiết {items.length} câu sai...</span>
                          </div>
                        ) : (
                          items.map(({ questionNumber, missCount }) => {
                            const q = exam.questions.find((qq) => qq.number === questionNumber);
                            if (!q) return null;
                          const rowKey = `m-${exam.id}-${q.number}`;
                          const isOpen = expandedNotebookKey === rowKey;
                          return (
                            <div key={rowKey} className="p-4 hover:bg-slate-50/70">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="space-y-1 flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="font-bold text-[#16191F]">
                                      Question {q.number}
                                    </span>
                                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                                      Sai {missCount} lần
                                    </span>
                                    <span className="text-slate-500">{q.domain}</span>
                                  </div>
                                  <p className="text-sm text-slate-800">{q.prompt}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedNotebookKey(isOpen ? null : rowKey)
                                  }
                                  className="text-xs font-semibold text-[#0073BB] hover:underline shrink-0 cursor-pointer"
                                >
                                  {isOpen ? 'Ẩn đáp án' : 'Xem đáp án'}
                                </button>
                              </div>
                            {isOpen && (
                              <div className="mt-3 bg-amber-50 border-l-4 border-[#FF9900] p-3 text-xs text-slate-800 space-y-1">
                                <div>
                                  <strong>Đáp án đúng:</strong> {formatCorrectAnswer(q)}
                                </div>
                                <div>
                                  <strong>Giải thích:</strong> {q.explanation}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      }))}
                    </div>
                    </div>
                  ))}
                </div>
              )
            ) : bookmarkGroups.length === 0 ? (
              <div className="bg-white rounded-lg border border-slate-200 p-10 text-center text-sm text-slate-500">
                Bạn chưa lưu câu hỏi nào. Khi làm bài hoặc xem Score Report, hãy bấm nút{' '}
                <strong>Lưu câu</strong> để thêm vào Sổ tay!
              </div>
            ) : (
              <div className="space-y-4">
                {bookmarkGroups.map(({ exam, entries }) => (
                  <div
                    key={exam.id}
                    className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs"
                  >
                    <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="px-2 py-0.5 rounded bg-[#232F3E] text-white font-mono text-xs font-bold mr-2">
                          {exam.code}
                        </span>
                        <span className="font-bold text-sm text-[#16191F]">{exam.title}</span>
                        <span className="ml-2 text-xs text-[#0073BB] font-semibold">
                          ({entries.length} câu đã lưu)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onSelectExam(exam, {
                            mode: 'review',
                            shuffleQuestions: false,
                            timePreset: 'untimed',
                            customQuestionSubset: entries.map((e) => e.questionNumber),
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#0073BB] hover:bg-[#005B96] text-white text-xs font-bold cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Ôn Tập {entries.length} Câu Đã Lưu</span>
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {exam.questions.length === 0 ? (
                        <div className="p-5 flex items-center gap-2 text-xs text-slate-500">
                          <Loader2 className="w-4 h-4 animate-spin text-[#0073BB]" />
                          <span>Đang tải chi tiết {entries.length} câu đã lưu...</span>
                        </div>
                      ) : (
                        entries.map((bm) => {
                          const q = exam.questions.find((qq) => qq.number === bm.questionNumber);
                          if (!q) return null;
                        const rowKey = `b-${exam.id}-${q.number}`;
                        const isOpen = expandedNotebookKey === rowKey;
                        return (
                          <div key={rowKey} className="p-4 hover:bg-slate-50/70">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="space-y-1 flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="font-bold text-[#16191F]">
                                    Question {q.number}
                                  </span>
                                  <span className="text-slate-500">{q.domain}</span>
                                </div>
                                <p className="text-sm text-slate-800">{q.prompt}</p>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedNotebookKey(isOpen ? null : rowKey)
                                  }
                                  className="text-xs font-semibold text-[#0073BB] hover:underline cursor-pointer"
                                >
                                  {isOpen ? 'Ẩn đáp án' : 'Xem đáp án'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleBookmark(exam.id, q.number)}
                                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                                >
                                  Bỏ lưu
                                </button>
                              </div>
                            </div>
                            {isOpen && (
                              <div className="mt-3 bg-blue-50 border-l-4 border-[#0073BB] p-3 text-xs text-slate-800 space-y-1">
                                <div>
                                  <strong>Đáp án đúng:</strong> {formatCorrectAnswer(q)}
                                </div>
                                <div>
                                  <strong>Giải thích:</strong> {q.explanation}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      }))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: READINESS ANALYTICS */}
        {activeTab === 'analytics' && (
          <section className="space-y-5">
            {attempts.length === 0 ? (
              <div className="bg-white rounded-lg border border-slate-200 p-12 text-center">
                <BarChart3 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-600">
                  Cần ít nhất 1 lượt hoàn thành bài thi để phân tích điểm yếu theo Domain và độ sẵn
                  sàng thi thật.
                </p>
              </div>
            ) : (
              <>
                {/* Score Progression */}
                <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-[#16191F]">
                      Tiến Trình Điểm Số Gần Đây (Thang 100–1000)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Mốc chuẩn AWS thường từ 700–750 điểm quy đổi.
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    {attempts.slice(0, 10).map((att) => {
                      const pct = Math.min(100, Math.max(4, ((att.scaledScore - 100) / 900) * 100));
                      return (
                        <div key={att.id} className="flex items-center gap-3 text-xs">
                          <div className="w-20 font-mono font-bold text-[#232F3E] shrink-0">
                            {att.examCode}
                          </div>
                          <div className="flex-1 bg-slate-100 h-5 rounded-full overflow-hidden relative">
                            <div
                              className={`h-full rounded-full ${
                                att.passed ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="w-24 text-right font-bold text-[#16191F] shrink-0">
                            {att.scaledScore}/1000
                          </div>
                          <div className="w-14 text-right shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                att.passed
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {att.passed ? 'PASS' : 'FAIL'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Weakest Domains First */}
                <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-[#16191F] flex items-center gap-2">
                      <Layers className="w-4 h-4 text-[#0073BB]" />
                      <span>Phân Tích Điểm Yếu Theo Từng Domain (Yếu Nhất Lên Trước)</span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      Bấm <strong>Luyện Domain Này</strong> để hệ thống tự lọc riêng các câu thuộc
                      Domain đó cho bạn ôn tập trung.
                    </p>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {domainAnalytics.map((item) => (
                      <div
                        key={`${item.exam.id}-${item.domainKey}`}
                        className="py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-[#232F3E] text-white font-mono text-[11px] font-bold">
                              {item.exam.code}
                            </span>
                            <span className="text-sm font-semibold text-[#16191F] truncate">
                              {item.domainLabel}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center gap-3">
                            <div className="w-44 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${
                                  item.accuracy >= 70 ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                                style={{ width: `${item.accuracy}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-slate-700">
                              {item.accuracy}% ({item.correct}/{item.total} câu đúng)
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onSelectExam(item.exam, {
                              mode: 'practice',
                              shuffleQuestions: true,
                              shuffleOptions: true,
                              selectedDomains: [item.domainKey],
                              timePreset: 'untimed',
                            })
                          }
                          className="px-3.5 py-1.5 rounded-md border border-[#0073BB] text-[#0073BB] hover:bg-blue-50 text-xs font-bold cursor-pointer shrink-0"
                        >
                          Luyện Domain Này →
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* TAB 4: EXAM HISTORY */}
        {activeTab === 'history' && (
          <section className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#16191F]">Lịch Sử Các Lần Thi Thử</h2>
                <p className="text-xs text-slate-500">
                  Nhấn vào từng lần thi để xem lại Official Score Report và giải thích chi tiết từng
                  câu.
                </p>
              </div>
              {attempts.length > 0 && (
                <button
                  type="button"
                  onClick={() => exportAttemptsToCsv(attempts)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Xuất Lịch Sử (.csv)</span>
                </button>
              )}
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
                          <div className="capitalize">
                            {att.mode} mode
                            {att.configSummary?.shuffleQuestions ? ' · Shuffled' : ''}
                          </div>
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
