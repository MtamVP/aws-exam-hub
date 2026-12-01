import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  EyeOff,
  GripVertical,
  RotateCcw,
  X,
} from 'lucide-react';
import { ExamQuestion, UserAnswer } from '../types/exam';
import { FormattedExamText } from './FormattedExamText';

interface QuestionWidgetProps {
  question: ExamQuestion;
  answer: UserAnswer | undefined;
  strikethroughs: string[];
  fontSizeClass: string;
  displayOptionOrder?: string[];
  darkMode?: boolean;
  onChangeAnswer: (ans: UserAnswer) => void;
  onToggleStrikethrough: (optionId: string) => void;
}

export const QuestionWidget: React.FC<QuestionWidgetProps> = ({
  question,
  answer,
  strikethroughs,
  fontSizeClass,
  displayOptionOrder,
  darkMode = false,
  onChangeAnswer,
  onToggleStrikethrough,
}) => {
  const [limitWarning, setLimitWarning] = useState(false);
  const [draggedOrderIdx, setDraggedOrderIdx] = useState<number | null>(null);
  const [draggedMatchLetter, setDraggedMatchLetter] = useState<string | null>(null);

  const orderedOptions = React.useMemo(() => {
    if (!displayOptionOrder || displayOptionOrder.length !== question.options.length) {
      return question.options;
    }
    const map = new Map(question.options.map((o) => [o.id, o]));
    const resolved = displayOptionOrder
      .map((id) => map.get(id))
      .filter((o): o is ExamQuestion['options'][number] => Boolean(o));
    return resolved.length === question.options.length ? resolved : question.options;
  }, [displayOptionOrder, question.options]);

  // SINGLE CHOICE
  if (question.type === 'single') {
    const selectedId = answer?.selected?.[0];
    return (
      <div className="space-y-2.5">
        {orderedOptions.map((opt, displayIdx) => {
          const isSelected = selectedId === opt.id;
          const isStruck = strikethroughs.includes(opt.id);
          const visualLetter = String.fromCharCode(65 + displayIdx);

          return (
            <div
              key={opt.id}
              onClick={() => onChangeAnswer({ selected: [opt.id] })}
              onContextMenu={(e) => {
                e.preventDefault();
                onToggleStrikethrough(opt.id);
              }}
              role="radio"
              aria-checked={isSelected}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onChangeAnswer({ selected: [opt.id] });
                }
              }}
              className={`group flex items-start gap-3.5 p-3.5 rounded-md border transition cursor-pointer select-none ${
                isSelected
                  ? darkMode
                    ? 'border-[#38BDF8] bg-[#0F2942] ring-1 ring-[#38BDF8]'
                    : 'border-[#0073BB] bg-[#EBF5FF] ring-1 ring-[#0073BB]'
                  : darkMode
                    ? 'border-slate-700 bg-slate-800/80 hover:border-slate-500 hover:bg-slate-800'
                    : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50/80'
              }`}
            >
              {/* Circular Radio */}
              <div
                className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                  isSelected
                    ? 'border-[#0073BB] bg-white'
                    : 'border-slate-400 group-hover:border-slate-500'
                }`}
              >
                {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-[#0073BB]" />}
              </div>

              <div className={`flex-1 leading-relaxed ${fontSizeClass}`}>
                <span
                  className={`font-bold mr-2 ${darkMode ? 'text-[#FF9900]' : 'text-[#232F3E]'}`}
                >
                  {visualLetter}.
                </span>
                <span
                  className={`flex-1 min-w-0 ${
                    isStruck
                      ? 'line-through text-slate-400'
                      : darkMode
                        ? 'text-slate-100'
                        : 'text-[#16191F]'
                  }`}
                >
                  <FormattedExamText text={opt.text} darkMode={darkMode} compact />
                </span>
              </div>

              <button
                type="button"
                title={isStruck ? 'Bỏ gạch bỏ đáp án' : 'Gạch bỏ đáp án nhiễu (hoặc chuột phải)'}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleStrikethrough(opt.id);
                }}
                className={`p-1 rounded transition shrink-0 cursor-pointer ${
                  isStruck
                    ? 'text-amber-700 bg-amber-100'
                    : 'text-slate-300 opacity-0 group-hover:opacity-100 hover:text-slate-600 hover:bg-slate-100'
                }`}
              >
                <EyeOff className="w-4 h-4" />
              </button>
            </div>
          );
        })}
        <p className="text-[11px] text-slate-400 pt-1">
          Mẹo Pearson VUE: Nhấn chuột phải hoặc biểu tượng mắt gạch chéo để gạch bỏ đáp án loại trừ.
        </p>
      </div>
    );
  }

  // MULTIPLE RESPONSE
  if (question.type === 'multiple') {
    const requiredCount = question.selectCount ?? 2;
    const selected = answer?.selected ?? [];

    const handleToggle = (optId: string) => {
      if (selected.includes(optId)) {
        setLimitWarning(false);
        onChangeAnswer({ selected: selected.filter((id) => id !== optId) });
      } else if (selected.length < requiredCount) {
        setLimitWarning(false);
        onChangeAnswer({ selected: [...selected, optId] });
      } else {
        setLimitWarning(true);
      }
    };

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span
            className={`px-2.5 py-1 rounded font-semibold ${
              selected.length === requiredCount
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-blue-50 text-[#0073BB] border border-blue-200'
            }`}
          >
            Đã chọn {selected.length} / {requiredCount} đáp án
          </span>
          {limitWarning && (
            <span className="inline-flex items-center gap-1.5 text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded font-medium">
              <AlertTriangle className="w-3.5 h-3.5" />
              Câu này chỉ cho phép chọn tối đa {requiredCount} đáp án. Hãy bỏ chọn 1 đáp án trước.
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {orderedOptions.map((opt, displayIdx) => {
            const isSelected = selected.includes(opt.id);
            const isStruck = strikethroughs.includes(opt.id);
            const visualLetter = String.fromCharCode(65 + displayIdx);

            return (
              <div
                key={opt.id}
                onClick={() => handleToggle(opt.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  onToggleStrikethrough(opt.id);
                }}
                role="checkbox"
                aria-checked={isSelected}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleToggle(opt.id);
                  }
                }}
                className={`group flex items-start gap-3.5 p-3.5 rounded-md border transition cursor-pointer select-none ${
                  isSelected
                    ? darkMode
                      ? 'border-[#38BDF8] bg-[#0F2942] ring-1 ring-[#38BDF8]'
                      : 'border-[#0073BB] bg-[#EBF5FF] ring-1 ring-[#0073BB]'
                    : darkMode
                      ? 'border-slate-700 bg-slate-800/80 hover:border-slate-500 hover:bg-slate-800'
                      : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50/80'
                }`}
              >
                {/* Square Checkbox */}
                <div
                  className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition ${
                    isSelected
                      ? 'border-[#0073BB] bg-[#0073BB] text-white'
                      : 'border-slate-400 bg-white group-hover:border-slate-500'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>

                <div className={`flex-1 leading-relaxed ${fontSizeClass}`}>
                  <span
                    className={`font-bold mr-2 ${darkMode ? 'text-[#FF9900]' : 'text-[#232F3E]'}`}
                  >
                    {visualLetter}.
                  </span>
                  <span
                    className={`flex-1 min-w-0 ${
                      isStruck
                        ? 'line-through text-slate-400'
                        : darkMode
                          ? 'text-slate-100'
                          : 'text-[#16191F]'
                    }`}
                  >
                    <FormattedExamText text={opt.text} darkMode={darkMode} compact />
                  </span>
                </div>

                <button
                  type="button"
                  title={isStruck ? 'Bỏ gạch bỏ đáp án' : 'Gạch bỏ đáp án nhiễu'}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleStrikethrough(opt.id);
                  }}
                  className={`p-1 rounded transition shrink-0 cursor-pointer ${
                    isStruck
                      ? 'text-amber-700 bg-amber-100'
                      : 'text-slate-300 opacity-0 group-hover:opacity-100 hover:text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <EyeOff className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ORDERING
  if (question.type === 'ordering') {
    const defaultOrder = question.options.map((o) => o.id);
    const currentOrder =
      answer?.order && answer.order.length === question.options.length
        ? answer.order
        : defaultOrder;

    const optionById = new Map(question.options.map((o) => [o.id, o]));

    const moveItem = (fromIdx: number, toIdx: number) => {
      if (toIdx < 0 || toIdx >= currentOrder.length || fromIdx === toIdx) return;
      const next = [...currentOrder];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      onChangeAnswer({ order: next });
    };

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-100 border border-slate-200 rounded-md px-3.5 py-2 text-xs">
          <span className="text-slate-700 font-medium">
            Kéo thả hoặc nhấn nút mũi tên ↑ ↓ để sắp xếp thứ tự thực thi từ bước 1 đến bước{' '}
            {currentOrder.length}:
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-[#0073BB]">
              Thứ tự hiện tại: {currentOrder.join(' → ')}
            </span>
            {answer?.order && (
              <button
                type="button"
                onClick={() => onChangeAnswer({ order: defaultOrder })}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                title="Đặt lại thứ tự mặc định"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          {currentOrder.map((optId, idx) => {
            const opt = optionById.get(optId);
            if (!opt) return null;
            return (
              <div
                key={opt.id}
                draggable
                onDragStart={() => setDraggedOrderIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedOrderIdx !== null) {
                    moveItem(draggedOrderIdx, idx);
                    setDraggedOrderIdx(null);
                  }
                }}
                onDragEnd={() => setDraggedOrderIdx(null)}
                className={`flex items-center gap-3 p-3.5 rounded-md border bg-white transition ${
                  draggedOrderIdx === idx
                    ? 'border-[#FF9900] bg-amber-50/50 shadow-sm'
                    : 'border-slate-300 hover:border-[#0073BB]'
                }`}
              >
                <div className="text-slate-400 cursor-grab active:cursor-grabbing shrink-0">
                  <GripVertical className="w-4 h-4" />
                </div>

                <div className="w-7 h-7 rounded bg-[#232F3E] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {idx + 1}
                </div>

                <div className={`flex-1 leading-relaxed ${fontSizeClass}`}>
                  <span className="font-bold text-[#0073BB] mr-2">{opt.id}.</span>
                  <span className="text-[#16191F]">{opt.text}</span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, idx - 1)}
                    className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    title="Di chuyển lên"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === currentOrder.length - 1}
                    onClick={() => moveItem(idx, idx + 1)}
                    className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    title="Di chuyển xuống"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {!answer?.order && (
          <button
            type="button"
            onClick={() => onChangeAnswer({ order: currentOrder })}
            className="text-xs font-semibold text-[#0073BB] hover:underline cursor-pointer"
          >
            Xác nhận giữ nguyên thứ tự hiện tại ({currentOrder.join(' → ')})
          </button>
        )}
      </div>
    );
  }

  // MATCHING
  if (question.type === 'matching') {
    const prompts = question.matchingPrompts ?? [];
    const currentMapping = answer?.mapping ?? {};
    const usedLetters = new Set(Object.values(currentMapping).filter(Boolean));
    const optionById = new Map(question.options.map((o) => [o.id, o]));

    const assignMatch = (promptId: string, letter: string) => {
      const next: Record<string, string> = { ...currentMapping };
      // Ensure each service letter is used at most once
      if (letter) {
        for (const k of Object.keys(next)) {
          if (next[k] === letter) {
            delete next[k];
          }
        }
        next[promptId] = letter;
      } else {
        delete next[promptId];
      }
      onChangeAnswer({ mapping: next });
    };

    return (
      <div className="space-y-3">
        <div className="bg-slate-100 border border-slate-200 rounded-md px-3.5 py-2 text-xs text-slate-700">
          Kéo thả thẻ dịch vụ bên trái vào ô tình huống bên phải, hoặc chọn trực tiếp từ danh sách
          dropdown (mỗi dịch vụ dùng 1 lần).
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Column: Draggable Services A-D */}
          <div className="lg:col-span-5 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              AWS Services / Techniques
            </div>
            {question.options.map((opt) => {
              const isUsed = usedLetters.has(opt.id);
              return (
                <div
                  key={opt.id}
                  draggable
                  onDragStart={() => setDraggedMatchLetter(opt.id)}
                  onDragEnd={() => setDraggedMatchLetter(null)}
                  className={`flex items-center gap-2.5 p-3 rounded-md border transition cursor-grab active:cursor-grabbing ${
                    isUsed
                      ? 'border-slate-200 bg-slate-100 text-slate-500'
                      : 'border-slate-300 bg-white hover:border-[#0073BB] shadow-2xs'
                  }`}
                >
                  <GripVertical className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="px-2 py-0.5 rounded bg-[#232F3E] text-white font-mono text-xs font-bold shrink-0">
                    {opt.id}
                  </span>
                  <span className={`font-medium ${fontSizeClass}`}>{opt.text}</span>
                  {isUsed && (
                    <span className="ml-auto text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                      Đã ghép
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Column: Numbered Use Cases 1-4 */}
          <div className="lg:col-span-7 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Business Use Cases
            </div>
            {prompts.map((item) => {
              const assignedLetter = currentMapping[item.id] ?? '';
              const assignedOpt = assignedLetter ? optionById.get(assignedLetter) : undefined;

              return (
                <div
                  key={item.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedMatchLetter) {
                      assignMatch(item.id, draggedMatchLetter);
                      setDraggedMatchLetter(null);
                    }
                  }}
                  className={`p-3 rounded-md border transition space-y-2 ${
                    assignedLetter
                      ? 'border-[#0073BB] bg-[#EBF5FF]/60'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  <div className={`leading-snug ${fontSizeClass}`}>
                    <span className="font-bold text-[#232F3E] mr-2">{item.id}.</span>
                    <span className="text-[#16191F]">{item.text}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={assignedLetter}
                      onChange={(e) => assignMatch(item.id, e.target.value)}
                      className="flex-1 text-xs sm:text-sm px-2.5 py-1.5 rounded border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0073BB]"
                    >
                      <option value="">-- Chọn đáp án (A–{question.options[question.options.length - 1]?.id}) --</option>
                      {question.options.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.id}. {opt.text}
                        </option>
                      ))}
                    </select>

                    {assignedOpt && (
                      <button
                        type="button"
                        onClick={() => assignMatch(item.id, '')}
                        title="Xóa lựa chọn"
                        className="p-1.5 rounded text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
