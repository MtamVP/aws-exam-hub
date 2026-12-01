import React, { useMemo, useState } from 'react';
import { Check, Copy, Info, Lightbulb, AlertTriangle, CheckCircle2 } from 'lucide-react';

export interface MarkdownHeadingItem {
  level: number;
  text: string;
  id: string;
}

function slugifyHeading(raw: string, index: number): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return `${clean || 'sec'}-${index}`;
}

export function extractMarkdownHeadings(content: string): MarkdownHeadingItem[] {
  const lines = content.split(/\r?\n/);
  const items: MarkdownHeadingItem[] = [];
  let inCode = false;
  let count = 0;

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const m = /^(#{1,3})\s+(.+)$/.exec(line.trim());
    if (m) {
      const level = m[1].length;
      const text = m[2].replace(/[*_`]/g, '').trim();
      items.push({ level, text, id: slugifyHeading(text, count++) });
    }
  }
  return items;
}

function renderInlineCodeAware(text: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const codeRegex = /(`[^`]+`)/g;
  let lastIdx = 0;
  let m: RegExpExecArray | null;
  let k = 0;

  while ((m = codeRegex.exec(text)) !== null) {
    if (m.index > lastIdx) {
      parts.push(text.slice(lastIdx, m.index));
    }
    parts.push(
      <code
        key={`${keyPrefix}-c-${k++}`}
        className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[#0B57D0] font-mono text-[0.87em]"
      >
        {m[0].slice(1, -1)}
      </code>,
    );
    lastIdx = codeRegex.lastIndex;
  }
  if (lastIdx < text.length) parts.push(text.slice(lastIdx));
  return parts;
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex =
    /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*\s][^*]*\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(text.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      const k = `b-${keyIdx++}`;
      parts.push(
        <strong key={k} className="font-bold text-[#16191F]">
          {renderInlineCodeAware(token.slice(2, -2), k)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={keyIdx++}
          className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[#0B57D0] font-mono text-[0.87em]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('[')) {
      const lm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (lm) {
        const isAnchor = lm[2].startsWith('#');
        parts.push(
          <a
            key={keyIdx++}
            href={lm[2]}
            target={isAnchor ? undefined : '_blank'}
            rel={isAnchor ? undefined : 'noreferrer'}
            className="text-[#0073BB] hover:underline font-medium"
          >
            {lm[1]}
          </a>,
        );
      } else {
        parts.push(token);
      }
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={keyIdx++} className="italic text-slate-700">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIdx = tokenRegex.lastIndex;
  }

  if (lastIdx < text.length) {
    parts.push(text.slice(lastIdx));
  }
  return parts;
}

function isTableDivider(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?[\s:-]+\|[\s|:-]*$/.test(trimmed) && trimmed.includes('-');
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replace(/\\\|/g, '|').trim());
}

const CodeBlockCard: React.FC<{ code: string; lang: string }> = ({ code, lang }) => {
  const [copied, setCopied] = useState(false);
  const isDiagram = /[┌┐└┘│─▼▲◄►╔╗╚╝║═]/.test(code);
  const badgeLabel = isDiagram ? 'Sơ đồ Kiến trúc' : lang || 'Code';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="my-4 rounded-xl border border-slate-700 bg-[#0F172A] text-slate-100 overflow-hidden shadow-xs">
      <div className="px-3.5 py-1.5 bg-slate-800/95 border-b border-slate-700 flex items-center justify-between">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#FF9900]">
          {badgeLabel}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-700/70 hover:bg-slate-600 text-[10px] font-semibold text-slate-200 cursor-pointer transition"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-300">Đã copy</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre
        className={`p-4 font-mono overflow-x-auto whitespace-pre ${
          isDiagram ? 'text-[11px] sm:text-xs leading-[1.35]' : 'text-xs sm:text-[13px] leading-relaxed'
        }`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
};

function getCalloutVariant(quoteLines: string[]): 'warning' | 'tip' | 'success' | 'info' {
  const joined = quoteLines.join(' ').toLowerCase();
  if (/lưu ý|cảnh báo|chú ý|tránh|⚠️|❌/.test(joined)) return 'warning';
  if (/nguyên tắc|mẹo|trọng tâm|quy tắc|💡|🎯|exam/.test(joined)) return 'tip';
  if (/✅|best practice|khuyến nghị/.test(joined)) return 'success';
  return 'info';
}

interface MarkdownViewerProps {
  content: string;
}

export const MarkdownViewer: React.FC<MarkdownViewerProps> = ({ content }) => {
  const blocks = useMemo(() => {
    const lines = content.split(/\r?\n/);
    const elements: React.ReactNode[] = [];
    let i = 0;
    let headingIdx = 0;
    let blockKey = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Fenced Code Block / Architecture ASCII Diagram
      if (trimmed.startsWith('```')) {
        const lang = trimmed.slice(3).trim();
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        i++; // skip closing fence
        elements.push(
          <CodeBlockCard key={`code-${blockKey++}`} code={codeLines.join('\n')} lang={lang} />,
        );
        continue;
      }

      // Horizontal Rule
      if (/^(?:---+|\*\*\*+)$/.test(trimmed)) {
        elements.push(<hr key={`hr-${blockKey++}`} className="my-6 border-slate-200" />);
        i++;
        continue;
      }

      // Headings (# .. ####)
      const hMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
      if (hMatch) {
        const level = hMatch[1].length;
        const text = hMatch[2].trim();
        const anchorId =
          level <= 3 ? slugifyHeading(text.replace(/[*_`]/g, ''), headingIdx++) : undefined;

        if (level === 1) {
          elements.push(
            <h1
              key={`h-${blockKey++}`}
              id={anchorId}
              className="text-xl sm:text-2xl font-extrabold text-[#16191F] pb-3 border-b-2 border-[#FF9900]/40 mt-1 mb-5"
            >
              {renderInline(text)}
            </h1>,
          );
        } else if (level === 2) {
          elements.push(
            <h2
              key={`h-${blockKey++}`}
              id={anchorId}
              className="text-base sm:text-lg font-extrabold text-[#232F3E] mt-7 mb-3 pl-3 border-l-4 border-[#FF9900] py-0.5 bg-slate-50/70 rounded-r"
            >
              {renderInline(text)}
            </h2>,
          );
        } else if (level === 3) {
          elements.push(
            <h3
              key={`h-${blockKey++}`}
              id={anchorId}
              className="text-sm sm:text-base font-bold text-[#0073BB] mt-5 mb-2"
            >
              {renderInline(text)}
            </h3>,
          );
        } else {
          elements.push(
            <h4
              key={`h-${blockKey++}`}
              className="text-sm font-bold text-slate-800 mt-4 mb-1.5"
            >
              {renderInline(text)}
            </h4>,
          );
        }
        i++;
        continue;
      }

      // GFM Table
      if (
        trimmed.includes('|') &&
        i + 1 < lines.length &&
        isTableDivider(lines[i + 1])
      ) {
        const headers = splitTableRow(lines[i]);
        i += 2;
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().includes('|')) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        elements.push(
          <div
            key={`tbl-${blockKey++}`}
            className="my-5 overflow-x-auto rounded-xl border border-slate-200 shadow-xs"
          >
            <table className="w-full text-xs sm:text-[13px] text-left border-collapse">
              <thead>
                <tr className="bg-[#232F3E] text-white">
                  {headers.map((h, hIdx) => (
                    <th
                      key={hIdx}
                      className="px-4 py-3 font-bold min-w-[115px] whitespace-normal align-bottom"
                    >
                      {renderInline(h.replace(/\*\*/g, ''))}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={
                      rIdx % 2 === 0 ? 'bg-white hover:bg-blue-50/30' : 'bg-slate-50/80 hover:bg-blue-50/30'
                    }
                  >
                    {headers.map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-4 py-3 text-slate-700 align-top leading-relaxed min-w-[115px]"
                      >
                        {renderInline(row[cIdx] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }

      // Blockquote (> ...)
      if (trimmed.startsWith('>')) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        const variant = getCalloutVariant(quoteLines);
        const variantStyles = {
          warning: {
            box: 'bg-amber-50/90 border-l-4 border-[#FF9900] text-amber-950',
            icon: <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />,
          },
          tip: {
            box: 'bg-[#EFF6FF] border-l-4 border-[#0B57D0] text-slate-800',
            icon: <Lightbulb className="w-4 h-4 text-[#0B57D0] shrink-0 mt-0.5" />,
          },
          success: {
            box: 'bg-emerald-50/90 border-l-4 border-emerald-600 text-emerald-950',
            icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />,
          },
          info: {
            box: 'bg-slate-50 border-l-4 border-slate-400 text-slate-800',
            icon: <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />,
          },
        }[variant];

        elements.push(
          <blockquote
            key={`bq-${blockKey++}`}
            className={`my-4 rounded-r-lg px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5 ${variantStyles.box}`}
          >
            {variantStyles.icon}
            <div className="space-y-1.5 min-w-0 flex-1">
              {quoteLines.map((ql, qIdx) => (
                <p key={qIdx} className="leading-relaxed">
                  {renderInline(ql)}
                </p>
              ))}
            </div>
          </blockquote>,
        );
        continue;
      }

      // Unordered List (- / * / ✅) with nested bullet & nested ordered sub-item support
      if (/^(?:[-*+]\s+|✅\s+)/.test(trimmed)) {
        const listItems: Array<{ level: number; text: string; orderedNum?: string }> = [];
        while (
          i < lines.length &&
          (/^\s*(?:[-*+]\s+|✅\s+)/.test(lines[i]) || /^\s{2,}\d+\.\s+/.test(lines[i]))
        ) {
          const rawLine = lines[i];
          const ordSub = /^\s{2,}(\d+)\.\s+([\s\S]+)$/.exec(rawLine);
          if (ordSub) {
            listItems.push({ level: 1, text: ordSub[2], orderedNum: ordSub[1] });
            i++;
            continue;
          }
          const indentSpaces = (/^(\s*)/.exec(rawLine)?.[1].length) ?? 0;
          const level = Math.min(2, Math.floor(indentSpaces / 2));
          const cleanItem = rawLine.trim().replace(/^(?:[-*+]\s+)/, '');
          listItems.push({ level, text: cleanItem });
          i++;
        }
        elements.push(
          <ul
            key={`ul-${blockKey++}`}
            className="my-3.5 space-y-2 pl-5 list-disc marker:text-[#FF9900] text-sm sm:text-[15px] text-slate-700"
          >
            {listItems.map((item, idx) => {
              if (item.orderedNum) {
                return (
                  <li
                    key={idx}
                    className="list-none ml-4 flex items-start gap-2.5 leading-7"
                  >
                    <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded bg-[#232F3E]/10 text-[#232F3E] text-xs font-extrabold mt-1 shrink-0">
                      {item.orderedNum}.
                    </span>
                    <span className="min-w-0 flex-1">{renderInline(item.text)}</span>
                  </li>
                );
              }
              const indentClass =
                item.level === 1
                  ? 'ml-5 list-[circle] marker:text-slate-400'
                  : item.level >= 2
                    ? 'ml-9 list-[square] marker:text-slate-400'
                    : '';
              const taskMatch = /^\[( |x|X)\]\s+(.*)$/.exec(item.text);
              if (taskMatch) {
                const checked = taskMatch[1].toLowerCase() === 'x';
                return (
                  <li key={idx} className={`list-none -ml-5 flex items-start gap-2 leading-7 ${indentClass}`}>
                    <span
                      className={`mt-1.5 inline-flex items-center justify-center w-4 h-4 rounded border text-[10px] font-bold shrink-0 ${
                        checked
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-slate-300 text-transparent'
                      }`}
                    >
                      ✓
                    </span>
                    <span>{renderInline(taskMatch[2])}</span>
                  </li>
                );
              }
              return (
                <li key={idx} className={`leading-7 ${indentClass}`}>
                  {renderInline(item.text)}
                </li>
              );
            })}
          </ul>,
        );
        continue;
      }

      // Ordered List (1. ...)
      if (/^\d+\.\s+/.test(trimmed)) {
        const listItems: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          listItems.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        elements.push(
          <ol
            key={`ol-${blockKey++}`}
            className="my-3.5 space-y-2.5 pl-6 list-decimal marker:font-bold marker:text-[#232F3E] text-sm sm:text-[15px] text-slate-700"
          >
            {listItems.map((item, idx) => (
              <li key={idx} className="leading-7 pl-1">
                {renderInline(item)}
              </li>
            ))}
          </ol>,
        );
        continue;
      }

      // Standard Paragraph
      const paraLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith('#') &&
        !lines[i].trim().startsWith('```') &&
        !lines[i].trim().startsWith('>') &&
        !/^(?:---+|\*\*\*+|[-*+]\s+|\d+\.\s+)/.test(lines[i].trim()) &&
        !(
          lines[i].trim().includes('|') &&
          i + 1 < lines.length &&
          isTableDivider(lines[i + 1])
        )
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }

      if (paraLines.length > 0) {
        elements.push(
          <p key={`p-${blockKey++}`} className="my-3 text-sm sm:text-[15px] text-slate-700 leading-7">
            {renderInline(paraLines.join(' '))}
          </p>,
        );
      } else {
        i++;
      }
    }

    return elements;
  }, [content]);

  return <div className="max-w-none">{blocks}</div>;
};
