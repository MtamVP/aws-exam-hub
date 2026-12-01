import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  GraduationCap,
  List,
  Loader2,
  Play,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { LEARN_TRACKS, loadLearnProgress, saveLearnProgress } from '../data/learn';
import { LearnLessonMeta, LearnProgressMap, LearnTrack } from '../types/learn';
import { GeminiSparkleIcon } from './GeminiSparkleIcon';
import { MarkdownViewer, extractMarkdownHeadings } from './MarkdownViewer';

interface LearnHubProps {
  onGoToCertExams: (certCode: string) => void;
  onAskAiTopic?: (title: string, prompt: string) => void;
}

export const LearnHub: React.FC<LearnHubProps> = ({
  onGoToCertExams,
  onAskAiTopic,
}) => {
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [lessonsByTrack, setLessonsByTrack] = useState<Record<string, LearnLessonMeta[]>>({});
  const [contentCache, setContentCache] = useState<Record<string, string>>({});
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null);
  const [loadingLessonKey, setLoadingLessonKey] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lessonLoadError, setLessonLoadError] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);

  const [progressMap, setProgressMap] = useState<LearnProgressMap>(() => loadLearnProgress());
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [showToc, setShowToc] = useState(false);

  const contentTopRef = useRef<HTMLDivElement | null>(null);

  const selectedTrack: LearnTrack | undefined = useMemo(
    () => LEARN_TRACKS.find((t) => t.id === selectedTrackId),
    [selectedTrackId],
  );

  const lessons = useMemo(
    () => (selectedTrackId ? lessonsByTrack[selectedTrackId] ?? [] : []),
    [lessonsByTrack, selectedTrackId],
  );

  const handleOpenTrack = async (track: LearnTrack) => {
    if (track.comingSoon || (!track.loadLessonIndex && !track.loadLessons)) return;
    setSelectedTrackId(track.id);
    setGroupFilter('ALL');
    setSearchQuery('');
    setLoadError(null);
    setLessonLoadError(null);

    if (lessonsByTrack[track.id]) {
      const existing = lessonsByTrack[track.id];
      if (existing.length > 0 && !existing.some((l) => l.id === activeLessonId)) {
        setActiveLessonId(existing[0].id);
      }
      return;
    }

    setLoadingTrackId(track.id);
    try {
      let loadedMetas: LearnLessonMeta[] = [];
      if (track.loadLessonIndex) {
        loadedMetas = await track.loadLessonIndex();
      } else if (track.loadLessons) {
        const full = await track.loadLessons();
        const cacheEntries: Record<string, string> = {};
        loadedMetas = full.map((l) => {
          cacheEntries[`${track.id}::${l.id}`] = l.content;
          const { content: _omitted, ...meta } = l;
          return { ...meta, contentUrl: '' };
        });
        setContentCache((prev) => ({ ...prev, ...cacheEntries }));
      }
      setLessonsByTrack((prev) => ({ ...prev, [track.id]: loadedMetas }));
      if (loadedMetas.length > 0) {
        const firstUnread = loadedMetas.find((l) => !progressMap[`${track.id}::${l.id}`]);
        setActiveLessonId((firstUnread ?? loadedMetas[0]).id);
      }
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Không thể tải danh sách lý thuyết.',
      );
    } finally {
      setLoadingTrackId(null);
    }
  };

  const toggleLessonDone = (trackId: string, lessonId: string) => {
    const key = `${trackId}::${lessonId}`;
    setProgressMap((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!next[key]) delete next[key];
      saveLearnProgress(next);
      return next;
    });
  };

  const getTrackCompletedCount = (trackId: string) =>
    Object.keys(progressMap).filter((k) => k.startsWith(`${trackId}::`) && progressMap[k]).length;

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lessons.filter((lesson) => {
      if (groupFilter === 'UNREAD' && progressMap[`${lesson.trackId}::${lesson.id}`]) {
        return false;
      }
      if (groupFilter !== 'ALL' && groupFilter !== 'UNREAD' && lesson.group !== groupFilter) {
        return false;
      }
      if (q) {
        const cachedContent = contentCache[`${lesson.trackId}::${lesson.id}`];
        return (
          lesson.title.toLowerCase().includes(q) ||
          (lesson.sectionNumber ?? '').toLowerCase().includes(q) ||
          lesson.summary.toLowerCase().includes(q) ||
          lesson.group.toLowerCase().includes(q) ||
          (lesson.domainTag ?? '').toLowerCase().includes(q) ||
          (cachedContent ? cachedContent.toLowerCase().includes(q) : false)
        );
      }
      return true;
    });
  }, [lessons, groupFilter, searchQuery, progressMap, contentCache]);

  const groupedFiltered = useMemo(() => {
    const groups = new Map<string, LearnLessonMeta[]>();
    for (const l of filteredLessons) {
      const arr = groups.get(l.group) ?? [];
      arr.push(l);
      groups.set(l.group, arr);
    }
    return Array.from(groups.entries());
  }, [filteredLessons]);

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === activeLessonId) ?? lessons[0],
    [lessons, activeLessonId],
  );

  const activeLessonIndex = useMemo(
    () => (activeLesson ? lessons.findIndex((l) => l.id === activeLesson.id) : -1),
    [lessons, activeLesson],
  );

  const activeCacheKey =
    selectedTrack && activeLesson ? `${selectedTrack.id}::${activeLesson.id}` : null;
  const activeContent =
    activeCacheKey !== null
      ? contentCache[activeCacheKey] ?? activeLesson?.content ?? ''
      : '';

  // Load active lesson JSON on demand, then silently prefetch the next lesson
  useEffect(() => {
    if (!selectedTrack || !activeLesson) return;
    const key = `${selectedTrack.id}::${activeLesson.id}`;
    const nextLesson =
      activeLessonIndex >= 0 && activeLessonIndex + 1 < lessons.length
        ? lessons[activeLessonIndex + 1]
        : null;
    const nextKey = nextLesson ? `${selectedTrack.id}::${nextLesson.id}` : null;

    const prefetchNext = () => {
      if (
        !nextLesson ||
        !nextKey ||
        contentCache[nextKey] ||
        !selectedTrack.loadLessonContent
      ) {
        return;
      }
      selectedTrack
        .loadLessonContent(nextLesson)
        .then((text) => {
          setContentCache((prev) => (prev[nextKey] ? prev : { ...prev, [nextKey]: text }));
        })
        .catch(() => {
          // ignore background prefetch failures
        });
    };

    if (contentCache[key] || activeLesson.content) {
      prefetchNext();
      return;
    }

    if (!selectedTrack.loadLessonContent) return;

    let cancelled = false;
    setLoadingLessonKey(key);
    setLessonLoadError(null);

    selectedTrack
      .loadLessonContent(activeLesson)
      .then((text) => {
        if (cancelled) return;
        setContentCache((prev) => ({ ...prev, [key]: text }));
        setLoadingLessonKey((cur) => (cur === key ? null : cur));
        prefetchNext();
      })
      .catch((err) => {
        if (cancelled) return;
        setLessonLoadError(
          err instanceof Error ? err.message : 'Không thể tải nội dung bài học.',
        );
        setLoadingLessonKey((cur) => (cur === key ? null : cur));
      });

    return () => {
      cancelled = true;
    };
  }, [selectedTrack, activeLesson, activeLessonIndex, lessons, contentCache]);

  const headings = useMemo(
    () => (activeContent ? extractMarkdownHeadings(activeContent) : []),
    [activeContent],
  );

  useEffect(() => {
    setShowToc(false);
    contentTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [activeLessonId]);

  // --------------------------------------------------------------------------
  // VIEW 1: CERTIFICATION TRACK CARDS
  // --------------------------------------------------------------------------
  if (!selectedTrack) {
    return (
      <div className="space-y-6">
        <section className="bg-gradient-to-r from-[#232F3E] to-[#1A2533] text-white rounded-xl border border-slate-700 p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FF9900]/20 text-[#FF9900] text-[11px] font-bold uppercase tracking-wider">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>AWS Architecture Knowledge Hub</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold">
                Ôn Tập Lý Thuyết Theo Chứng Chỉ &amp; Section
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
                Chọn thẻ chứng chỉ bên dưới để học hệ thống từng Section, xem sơ đồ kiến trúc,
                cây quyết định chọn dịch vụ và chuyển thẳng sang làm các bộ đề 65 câu tương ứng.
              </p>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {LEARN_TRACKS.map((track) => {
            const doneCount = getTrackCompletedCount(track.id);
            const pct =
              track.lessonCount > 0
                ? Math.min(100, Math.round((doneCount / track.lessonCount) * 100))
                : 0;
            const isAvailable = !track.comingSoon && track.lessonCount > 0;

            return (
              <article
                key={track.id}
                className={`bg-white rounded-xl border shadow-xs flex flex-col overflow-hidden transition ${
                  isAvailable
                    ? 'border-slate-200 hover:shadow-md hover:border-[#0073BB]/50'
                    : 'border-slate-200/80 opacity-80'
                }`}
              >
                <div
                  className={`h-1.5 w-full ${
                    isAvailable
                      ? 'bg-gradient-to-r from-[#FF9900] via-[#F59E0B] to-[#0073BB]'
                      : 'bg-slate-200'
                  }`}
                />
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded bg-[#232F3E] text-white font-mono text-xs font-bold">
                        {track.code}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold">
                        {track.level}
                      </span>
                      {isAvailable ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                          Sẵn sàng ({track.lessonCount} bài/section)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[11px] font-semibold">
                          Sắp ra mắt
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-3 text-lg font-extrabold text-[#16191F]">{track.title}</h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {track.subtitle}
                  </p>

                  {/* Domain weight chips */}
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {track.examDomains.map((dom) => (
                      <span
                        key={dom.name}
                        className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200/80"
                      >
                        {dom.name} ({dom.weightPercent}%)
                      </span>
                    ))}
                  </div>

                  {/* Progress */}
                  {isAvailable && (
                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-slate-600">Tiến độ đã đọc</span>
                        <span className="font-bold text-[#0073BB]">
                          {doneCount} / {track.lessonCount} bài ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-4 pt-2 flex flex-wrap items-center gap-2">
                    {isAvailable ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleOpenTrack(track)}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#232F3E] hover:bg-[#1B2531] text-white text-xs sm:text-sm font-bold cursor-pointer transition"
                        >
                          <BookOpen className="w-4 h-4 text-[#FF9900]" />
                          <span>Học Lý Thuyết {track.shortName}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        {track.linkedExamCode && (
                          <button
                            type="button"
                            onClick={() => onGoToCertExams(track.linkedExamCode!)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-xs font-extrabold cursor-pointer transition"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>Làm đề {track.shortName}</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="w-full flex items-center justify-between text-xs text-slate-500 pt-1">
                        <span>Sẽ bổ sung thẻ lý thuyết trong đợt tới</span>
                        {track.linkedExamCode && (
                          <button
                            type="button"
                            onClick={() => onGoToCertExams(track.linkedExamCode!)}
                            className="font-bold text-[#0073BB] hover:underline cursor-pointer"
                          >
                            Xem đề {track.code} →
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // VIEW 2: SECTION-BY-SECTION READER VIEW
  // --------------------------------------------------------------------------
  const completedCount = getTrackCompletedCount(selectedTrack.id);
  const progressPct =
    lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;
  const isLessonDone = activeLesson
    ? Boolean(progressMap[`${selectedTrack.id}::${activeLesson.id}`])
    : false;

  return (
    <div ref={contentTopRef} className="space-y-4">
      {/* Top Track Navigation Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedTrackId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Các thẻ chứng chỉ</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#232F3E] text-white font-mono text-[11px] font-bold">
                  {selectedTrack.code}
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-[#16191F]">
                  {selectedTrack.title}
                </h2>
              </div>
              <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                <span>
                  Tiến độ: <strong className="text-emerald-700">{completedCount}</strong> /{' '}
                  {lessons.length || selectedTrack.lessonCount} bài đã học ({progressPct}%)
                </span>
                <span className="hidden sm:inline-block w-28 h-1.5 bg-slate-200 rounded-full overflow-hidden align-middle">
                  <span
                    className="block h-full bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMobileNav((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 cursor-pointer"
            >
              <List className="w-3.5 h-3.5" />
              <span>Danh sách bài ({filteredLessons.length})</span>
            </button>
            {selectedTrack.linkedExamCode && (
              <button
                type="button"
                onClick={() => onGoToCertExams(selectedTrack.linkedExamCode!)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-xs font-extrabold cursor-pointer transition"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Làm đề thi thử {selectedTrack.code} (65 câu)</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Horizontal Group Jump Bar */}
        {selectedTrack.groups.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pt-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setGroupFilter('ALL')}
              className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition ${
                groupFilter === 'ALL'
                  ? 'bg-[#232F3E] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Tất cả ({lessons.length})
            </button>
            {selectedTrack.groups.map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => {
                  setGroupFilter(grp);
                  const firstInGroup = lessons.find((l) => l.group === grp);
                  if (firstInGroup) setActiveLessonId(firstInGroup.id);
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition ${
                  groupFilter === grp
                    ? 'bg-[#0073BB] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {grp}
              </button>
            ))}
          </div>
        )}
      </div>

      {loadingTrackId === selectedTrack.id ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center space-y-2">
          <Loader2 className="w-7 h-7 animate-spin text-[#0073BB] mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            Đang tải toàn bộ Section lý thuyết {selectedTrack.code}...
          </p>
        </div>
      ) : loadError ? (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-sm text-rose-800">
          {loadError}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Section Navigator Sidebar */}
          <aside
            className={`lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden ${
              showMobileNav ? 'block' : 'hidden lg:block'
            } lg:sticky lg:top-4`}
          >
            <div className="p-3.5 border-b border-slate-200 space-y-2.5 bg-slate-50">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm Section, IAM, S3, VPC, Aurora..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0073BB]"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setGroupFilter('ALL')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                    groupFilter === 'ALL'
                      ? 'bg-[#232F3E] text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Tất cả ({lessons.length})
                </button>
                <button
                  type="button"
                  onClick={() => setGroupFilter('UNREAD')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                    groupFilter === 'UNREAD'
                      ? 'bg-[#232F3E] text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Chưa học ({lessons.length - completedCount})
                </button>
              </div>

              <select
                value={groupFilter === 'UNREAD' ? 'ALL' : groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-medium text-slate-700"
              >
                <option value="ALL">Tất cả nhóm kiến thức</option>
                {selectedTrack.groups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="max-h-[70vh] overflow-y-auto exam-scroll divide-y divide-slate-100">
              {groupedFiltered.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Không tìm thấy bài học phù hợp.
                </div>
              ) : (
                groupedFiltered.map(([grpName, grpLessons]) => (
                  <div key={grpName} className="py-2">
                    <div className="px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 bg-slate-50/70">
                      {grpName} ({grpLessons.length})
                    </div>
                    <div className="divide-y divide-slate-100">
                      {grpLessons.map((lesson) => {
                        const isActive = activeLesson?.id === lesson.id;
                        const done = Boolean(
                          progressMap[`${selectedTrack.id}::${lesson.id}`],
                        );
                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() => {
                              setActiveLessonId(lesson.id);
                              setShowMobileNav(false);
                            }}
                            className={`w-full px-3.5 py-2.5 text-left flex items-start gap-2.5 transition cursor-pointer ${
                              isActive
                                ? 'bg-[#E8F0FE] border-l-4 border-[#0B57D0]'
                                : 'hover:bg-slate-50'
                            }`}
                          >
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                done ? 'text-emerald-600' : 'text-slate-300'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {lesson.sectionNumber && (
                                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                    {lesson.sectionNumber}
                                  </span>
                                )}
                                {lesson.importance === 'exam-must' && (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                                    <Star className="w-2.5 h-2.5 fill-amber-600 text-amber-600" />
                                    Trọng tâm thi
                                  </span>
                                )}
                                <span className="text-[10px] text-slate-400 inline-flex items-center gap-0.5 ml-auto">
                                  <Clock className="w-2.5 h-2.5" />
                                  {lesson.estimatedMinutes}p
                                </span>
                              </div>
                              <div
                                className={`mt-1 text-xs leading-snug ${
                                  isActive
                                    ? 'font-bold text-[#0B57D0]'
                                    : 'font-semibold text-[#16191F]'
                                }`}
                              >
                                {lesson.title}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>

          {/* Right Main Reader Area */}
          <article className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            {activeLesson ? (
              <>
                <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#232F3E] text-white text-[11px] font-bold">
                        {activeLesson.sectionNumber || activeLesson.group}
                      </span>
                      {activeLesson.domainTag && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[#0073BB] text-[11px] font-semibold">
                          {activeLesson.domainTag}
                        </span>
                      )}
                      <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        ~{activeLesson.estimatedMinutes} phút đọc
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {onAskAiTopic && (
                        <button
                          type="button"
                          onClick={() =>
                            onAskAiTopic(
                              activeLesson.title,
                              `Tôi đang ôn lý thuyết ${selectedTrack.code} bài "${activeLesson.title}". Hãy tóm tắt 5 điểm dễ ra bẫy trong đề thi AWS SAA-C03 liên quan tới chủ đề này và cho 1 ví dụ tình huống lựa chọn dịch vụ.`,
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-[#F0F4F9] border border-slate-300 text-xs font-bold text-[#1F1F1F] cursor-pointer transition"
                        >
                          <GeminiSparkleIcon className="w-3.5 h-3.5" />
                          <span>Hỏi Gemini về bài này</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleLessonDone(selectedTrack.id, activeLesson.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                          isLessonDone
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-white border border-slate-300 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isLessonDone ? 'Đã học xong' : 'Đánh dấu đã học'}</span>
                      </button>
                    </div>
                  </div>

                  {headings.length > 2 && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowToc((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0073BB] hover:underline cursor-pointer"
                      >
                        {showToc ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                        <Sparkles className="w-3 h-3 text-[#FF9900]" />
                        <span>Mục lục nhanh trong bài ({headings.length} mục)</span>
                      </button>
                      {showToc && (
                        <div className="mt-2 p-3 rounded-lg bg-white border border-slate-200 max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                          {headings.map((h) => (
                            <a
                              key={h.id}
                              href={`#${h.id}`}
                              className={`truncate hover:text-[#0073BB] ${
                                h.level === 1
                                  ? 'font-bold text-slate-900'
                                  : h.level === 2
                                    ? 'font-semibold text-slate-700 pl-2'
                                    : 'text-slate-600 pl-4'
                              }`}
                            >
                              {h.text}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="p-5 sm:p-7">
                  {activeCacheKey && loadingLessonKey === activeCacheKey && !activeContent ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-slate-600">
                      <Loader2 className="w-6 h-6 animate-spin text-[#0073BB]" />
                      <span className="text-xs font-semibold">
                        Đang tải bài {activeLesson.sectionNumber || activeLesson.title}...
                      </span>
                    </div>
                  ) : lessonLoadError && !activeContent ? (
                    <div className="rounded-lg bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800">
                      {lessonLoadError}
                    </div>
                  ) : activeContent ? (
                    <MarkdownViewer content={activeContent} />
                  ) : null}
                </div>

                {/* Previous / Next Section Footer */}
                <div className="px-5 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={activeLessonIndex <= 0}
                    onClick={() => {
                      if (activeLessonIndex > 0) {
                        setActiveLessonId(lessons[activeLessonIndex - 1].id);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>
                      {activeLessonIndex > 0
                        ? `Bài trước: ${lessons[activeLessonIndex - 1].sectionNumber || ''}`
                        : 'Đầu giáo trình'}
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    {!isLessonDone && (
                      <button
                        type="button"
                        onClick={() => {
                          toggleLessonDone(selectedTrack.id, activeLesson.id);
                          if (activeLessonIndex >= 0 && activeLessonIndex + 1 < lessons.length) {
                            setActiveLessonId(lessons[activeLessonIndex + 1].id);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Hoàn thành &amp; Sang bài tiếp</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={activeLessonIndex < 0 || activeLessonIndex + 1 >= lessons.length}
                      onClick={() => {
                        if (activeLessonIndex + 1 < lessons.length) {
                          setActiveLessonId(lessons[activeLessonIndex + 1].id);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#232F3E] hover:bg-[#1B2531] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      <span>
                        {activeLessonIndex + 1 < lessons.length
                          ? `Bài tiếp: ${lessons[activeLessonIndex + 1].sectionNumber || ''}`
                          : 'Hết giáo trình'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </article>
        </div>
      )}
    </div>
  );
};
