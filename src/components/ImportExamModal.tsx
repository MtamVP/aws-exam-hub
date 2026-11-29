import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  FileUp,
  Globe,
  Loader2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { Exam } from '../types/exam';
import { ParseResult, parseExamPdf, parseExamsFromJson } from '../utils/pdfExamParser';
import {
  EXAM_PRESETS,
  PromptConfig,
  SAMPLE_EXAM_JSON,
  generateExamPrompt,
} from '../utils/promptTemplates';

interface ImportExamModalProps {
  initialTab?: 'pdf' | 'json' | 'prompt';
  onClose: () => void;
  onImportExams: (exams: Exam[]) => void;
}

export const ImportExamModal: React.FC<ImportExamModalProps> = ({
  initialTab = 'pdf',
  onClose,
  onImportExams,
}) => {
  const [tab, setTab] = useState<'pdf' | 'json' | 'prompt'>(initialTab);

  // PDF Tab state
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<{ cur: number; total: number } | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfResult, setPdfResult] = useState<ParseResult | null>(null);
  const [editableExams, setEditableExams] = useState<Exam[]>([]);

  // JSON Tab state
  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [jsonResult, setJsonResult] = useState<ParseResult | null>(null);
  const [remoteUrl, setRemoteUrl] = useState('');
  const [urlLoading, setUrlLoading] = useState(false);
  const [communityAuthor, setCommunityAuthor] = useState('');
  const [communityTags, setCommunityTags] = useState('');

  // Prompt Tab state
  const [promptConfig, setPromptConfig] = useState<PromptConfig>({
    examCode: 'SAA-C03',
    examTitle: 'AWS Certified Solutions Architect – Associate',
    level: 'Associate',
    questionCount: 65,
    timeAllowedMinutes: 130,
    passingScore: 720,
    includeAdvancedTypes: true,
    explanationLang: 'Vietnamese',
    outputFormat: 'json',
  });
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const generatedPrompt = generateExamPrompt(promptConfig);

  const handlePdfFile = async (file: File) => {
    setPdfLoading(true);
    setPdfError(null);
    setPdfResult(null);
    setEditableExams([]);
    try {
      const result = await parseExamPdf(file, (cur, total) => setPdfProgress({ cur, total }));
      setPdfResult(result);
      setEditableExams(result.exams);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Không thể đọc file PDF này.');
    } finally {
      setPdfLoading(false);
      setPdfProgress(null);
    }
  };

  const handleValidateJson = (raw: string) => {
    setJsonText(raw);
    setJsonError(null);
    setJsonResult(null);
    if (!raw.trim()) return;
    try {
      const cleanRaw = raw
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '');
      const res = parseExamsFromJson(cleanRaw);
      setJsonResult(res);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : 'JSON không hợp lệ.');
    }
  };

  const handleJsonFileUpload = async (file: File) => {
    const text = await file.text();
    handleValidateJson(text);
  };

  const handleFetchFromUrl = async () => {
    const trimmed = remoteUrl.trim();
    if (!trimmed) return;
    setUrlLoading(true);
    setJsonError(null);
    setJsonResult(null);
    try {
      const resp = await fetch(trimmed);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} khi tải từ URL.`);
      }
      const text = await resp.text();
      handleValidateJson(text);
    } catch (err) {
      setJsonError(
        err instanceof Error
          ? `Không thể tải đề từ URL: ${err.message} (Lưu ý: URL cần hỗ trợ CORS như GitHub Raw / Gist Raw).`
          : 'Không thể tải đề từ URL.',
      );
    } finally {
      setUrlLoading(false);
    }
  };

  const applyCommunityMeta = (list: Exam[]): Exam[] => {
    const authorTrim = communityAuthor.trim();
    const parsedTags = communityTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    return list.map((ex) => ({
      ...ex,
      author: authorTrim || ex.author,
      tags: parsedTags.length > 0 ? parsedTags : ex.tags,
    }));
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadSampleJson = () => {
    const blob = new Blob([SAMPLE_EXAM_JSON], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aws-exam-sample-template.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateEditableExam = (idx: number, patch: Partial<Exam>) => {
    setEditableExams((prev) => prev.map((ex, i) => (i === idx ? { ...ex, ...patch } : ex)));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-[#232F3E] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#FF9900] shrink-0">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF9900]">
              EXAM IMPORTER &amp; AI PROMPT STUDIO
            </div>
            <h2 className="text-base sm:text-lg font-bold">
              Thêm Đề Thi Mới Vào Dashboard
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="bg-slate-50 border-b border-slate-200 px-5 flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('pdf')}
            className={`py-3 px-3 text-xs sm:text-sm font-bold border-b-2 inline-flex items-center gap-2 transition cursor-pointer ${
              tab === 'pdf'
                ? 'border-[#FF9900] text-[#16191F]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileUp className="w-4 h-4 text-[#0073BB]" />
            <span>1. Tải File PDF Đề Thi</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('json')}
            className={`py-3 px-3 text-xs sm:text-sm font-bold border-b-2 inline-flex items-center gap-2 transition cursor-pointer ${
              tab === 'json'
                ? 'border-[#FF9900] text-[#16191F]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileJson className="w-4 h-4 text-emerald-600" />
            <span>2. Dán / Tải JSON Đề Thi</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('prompt')}
            className={`py-3 px-3 text-xs sm:text-sm font-bold border-b-2 inline-flex items-center gap-2 transition cursor-pointer ${
              tab === 'prompt'
                ? 'border-[#FF9900] text-[#16191F]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4 text-[#FF9900]" />
            <span>3. Tạo Prompt Chuẩn Cho AI</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto exam-scroll p-5 space-y-5">
          {tab === 'pdf' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3.5 text-xs text-slate-700 leading-relaxed">
                <strong>Hỗ trợ tự động nhận diện format đề mẫu AWS:</strong> Hệ thống dùng{' '}
                <code>pdf.js</code> đọc trực tiếp trên trình duyệt của bạn (không gửi file đi đâu),
                tự tách được cả PDF chứa nhiều đề gộp chung, câu hỏi <em>Single / Choose TWO /
                Ordering / Matching / Case Study</em> và tự ghép bảng{' '}
                <strong>COMPLETE ANSWER KEY &amp; SCORING GUIDE</strong> ở cuối file.
              </div>

              <label className="block border-2 border-dashed border-slate-300 hover:border-[#0073BB] rounded-xl p-8 text-center bg-slate-50/70 hover:bg-blue-50/30 transition cursor-pointer">
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handlePdfFile(file);
                  }}
                />
                {pdfLoading ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="w-8 h-8 text-[#0073BB] animate-spin" />
                    <div className="text-sm font-bold text-[#16191F]">
                      Đang phân tích cấu trúc PDF...
                    </div>
                    {pdfProgress && (
                      <div className="text-xs text-slate-600">
                        Đang đọc trang {pdfProgress.cur} / {pdfProgress.total}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Upload className="w-9 h-9 text-[#0073BB]" />
                    <div className="text-sm font-bold text-[#16191F]">
                      Nhấn để chọn file PDF đề thi AWS (.pdf)
                    </div>
                    <div className="text-xs text-slate-500">
                      Sau khi parse xong, bạn có thể kiểm tra lại thông tin trước khi lưu vào
                      Dashboard.
                    </div>
                  </div>
                )}
              </label>

              {pdfError && (
                <div className="bg-rose-50 border border-rose-200 rounded-lg p-3.5 text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{pdfError}</span>
                </div>
              )}

              {pdfResult && (
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 text-xs text-emerald-900 space-y-1">
                    <div className="font-bold text-sm flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        Đã đọc {pdfResult.stats.pageCount} trang — Tìm thấy{' '}
                        {pdfResult.stats.examsFound} đề thi ({pdfResult.stats.totalQuestionsParsed}{' '}
                        câu hỏi, khớp {pdfResult.stats.matchedAnswersCount} đáp án)
                      </span>
                    </div>
                    <div className="text-slate-700">
                      Phân loại câu hỏi: Single ({pdfResult.stats.typeCounts.single}) · Multiple (
                      {pdfResult.stats.typeCounts.multiple}) · Ordering (
                      {pdfResult.stats.typeCounts.ordering}) · Matching (
                      {pdfResult.stats.typeCounts.matching})
                    </div>
                  </div>

                  {pdfResult.warnings.length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 space-y-1">
                      <div className="font-bold">Lưu ý khi parse:</div>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {pdfResult.warnings.slice(0, 6).map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {editableExams.map((ex, idx) => (
                    <div
                      key={ex.id}
                      className="border border-slate-200 rounded-lg p-4 bg-white space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase text-[#0073BB]">
                          Đề #{idx + 1} phát hiện được ({ex.questions.length} câu hỏi)
                        </span>
                        <span className="text-xs text-slate-500">
                          {ex.scoredQuestionsCount} Scored / {ex.unscoredQuestionsCount} Unscored
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Mã kỳ thi
                          </label>
                          <input
                            type="text"
                            value={ex.code}
                            onChange={(e) => updateEditableExam(idx, { code: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Tên đề thi
                          </label>
                          <input
                            type="text"
                            value={ex.title}
                            onChange={(e) => updateEditableExam(idx, { title: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Thời gian (phút)
                          </label>
                          <input
                            type="number"
                            min={5}
                            max={300}
                            value={ex.timeAllowedMinutes}
                            onChange={(e) =>
                              updateEditableExam(idx, {
                                timeAllowedMinutes: Number(e.target.value) || 90,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Tác giả / Người chia sẻ (tùy chọn)
                          </label>
                          <input
                            type="text"
                            value={ex.author ?? ''}
                            onChange={(e) =>
                              updateEditableExam(idx, { author: e.target.value || undefined })
                            }
                            placeholder="VD: Minh Tam / AWS VN Community"
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Tags (phân cách bằng dấu phẩy)
                          </label>
                          <input
                            type="text"
                            value={(ex.tags ?? []).join(', ')}
                            onChange={(e) =>
                              updateEditableExam(idx, {
                                tags: e.target.value
                                  .split(',')
                                  .map((t) => t.trim())
                                  .filter(Boolean),
                              })
                            }
                            placeholder="VD: 2026, Community, Tiếng Việt"
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                          />
                        </div>
                      </div>

                      {ex.questions[0] && (
                        <div className="text-xs bg-slate-50 border border-slate-200 rounded p-2.5 text-slate-700">
                          <strong>Xem thử câu 1:</strong> {ex.questions[0].prompt.slice(0, 180)}
                          {ex.questions[0].prompt.length > 180 ? '...' : ''}
                        </div>
                      )}
                    </div>
                  ))}

                  {editableExams.length > 0 && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          onImportExams(editableExams);
                          onClose();
                        }}
                        className="px-6 py-2.5 rounded-md bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-sm font-extrabold cursor-pointer"
                      >
                        Lưu {editableExams.length} Đề Thi Vào Dashboard
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'json' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-600">
                  Dán đoạn JSON do AI sinh ra (từ tab <strong>Tạo Prompt Chuẩn</strong>) hoặc tải
                  lên file <code>.json</code> để thêm vào Dashboard ngay lập tức.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadSampleJson}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải JSON mẫu</span>
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#0073BB] text-[#0073BB] hover:bg-blue-50 text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Chọn file .json</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleJsonFileUpload(f);
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Remote Community URL Loader */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
                <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#0073BB]" />
                  <span>Tải nhanh từ Link URL Cộng Đồng (GitHub Raw / Gist .json)</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={remoteUrl}
                    onChange={(e) => setRemoteUrl(e.target.value)}
                    placeholder="https://raw.githubusercontent.com/.../exam-pack.json"
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0073BB]"
                  />
                  <button
                    type="button"
                    disabled={urlLoading || !remoteUrl.trim()}
                    onClick={handleFetchFromUrl}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-md bg-[#232F3E] hover:bg-[#161E27] disabled:opacity-50 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    {urlLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Globe className="w-3.5 h-3.5 text-[#FF9900]" />
                    )}
                    <span>Tải từ Link</span>
                  </button>
                </div>
              </div>

              <textarea
                rows={9}
                value={jsonText}
                onChange={(e) => handleValidateJson(e.target.value)}
                placeholder='{ "code": "SAA-C03", "title": "AWS Certified Solutions Architect – Associate", "questions": [ ... ] }'
                className="w-full p-3 font-mono text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0073BB]"
              />

              {jsonError && (
                <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{jsonError}</span>
                </div>
              )}

              {jsonResult && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Người đóng góp / Nguồn (tùy chọn)
                      </label>
                      <input
                        type="text"
                        value={communityAuthor}
                        onChange={(e) => setCommunityAuthor(e.target.value)}
                        placeholder="VD: AWS Community Builder"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Tags cộng đồng (tùy chọn)
                      </label>
                      <input
                        type="text"
                        value={communityTags}
                        onChange={(e) => setCommunityTags(e.target.value)}
                        placeholder="VD: SAA-C03, 2026, Full-Length"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      />
                    </div>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 text-xs text-emerald-900 flex items-center justify-between gap-2">
                    <div>
                      <strong>JSON hợp lệ!</strong> Phát hiện {jsonResult.exams.length} đề thi (
                      {jsonResult.stats.totalQuestionsParsed} câu hỏi,{' '}
                      {jsonResult.stats.matchedAnswersCount} đáp án).
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onImportExams(applyCommunityMeta(jsonResult.exams));
                        onClose();
                      }}
                      className="px-4 py-2 rounded bg-[#FF9900] hover:bg-[#EC7211] text-[#16191F] text-xs font-extrabold cursor-pointer shrink-0"
                    >
                      Lưu Vào Dashboard
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'prompt' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 text-xs text-amber-950 leading-relaxed">
                <strong>Quy trình 3 bước mở rộng đề thi vô hạn:</strong> (1) Chọn chứng chỉ AWS &amp;
                cấu hình bên dưới → (2) Copy Prompt gửi cho ChatGPT / Gemini / Claude → (3) Dán kết
                quả JSON vào Tab 2 (hoặc xuất ra PDF theo format chuẩn rồi upload vào Tab 1).
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Chọn nhanh chứng chỉ AWS
                  </label>
                  <select
                    value={promptConfig.examCode}
                    onChange={(e) => {
                      const preset = EXAM_PRESETS.find((p) => p.code === e.target.value);
                      if (preset) {
                        setPromptConfig((prev) => ({
                          ...prev,
                          examCode: preset.code,
                          examTitle: preset.title,
                          level: preset.level,
                          questionCount: preset.questionCount,
                          timeAllowedMinutes: preset.timeAllowedMinutes,
                          passingScore: preset.passingScore,
                        }));
                      }
                    }}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    {EXAM_PRESETS.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.code} — {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Số câu hỏi
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={promptConfig.questionCount}
                    onChange={(e) =>
                      setPromptConfig((p) => ({
                        ...p,
                        questionCount: Number(e.target.value) || 65,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Định dạng đầu ra
                  </label>
                  <select
                    value={promptConfig.outputFormat}
                    onChange={(e) =>
                      setPromptConfig((p) => ({
                        ...p,
                        outputFormat: e.target.value as 'json' | 'pdf_text',
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="json">JSON trực tiếp cho Web App (Khuyên dùng)</option>
                    <option value="pdf_text">Format PDF Mẫu Pearson VUE</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Ngôn ngữ giải thích
                  </label>
                  <select
                    value={promptConfig.explanationLang}
                    onChange={(e) =>
                      setPromptConfig((p) => ({
                        ...p,
                        explanationLang: e.target.value as 'Vietnamese' | 'English',
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="Vietnamese">Tiếng Việt</option>
                    <option value="English">English</option>
                  </select>
                </div>

                <div className="sm:col-span-2 flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={promptConfig.includeAdvancedTypes}
                      onChange={(e) =>
                        setPromptConfig((p) => ({
                          ...p,
                          includeAdvancedTypes: e.target.checked,
                        }))
                      }
                      className="accent-[#0073BB]"
                    />
                    <span>
                      Bao gồm câu hỏi Ordering, Matching &amp; Case Study (như đề AIF-C01)
                    </span>
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Prompt đã tạo sẵn:
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadSampleJson}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tải JSON mẫu</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyPrompt}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#232F3E] hover:bg-[#161E27] text-white text-xs font-bold cursor-pointer"
                    >
                      {copiedPrompt ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Đã copy Prompt!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#FF9900]" />
                          <span>Copy Prompt</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <textarea
                  readOnly
                  rows={12}
                  value={generatedPrompt}
                  className="w-full p-3 font-mono text-xs bg-slate-900 text-slate-100 rounded-lg border border-slate-700 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
