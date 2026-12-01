import React, { useMemo } from 'react';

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
      parts.push(
        <strong key={keyIdx++} className="font-bold text-[#16191F]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={keyIdx++}
          className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[#0B57D0] font-mono text-[0.88em]"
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
    .split('|')
    .map((cell) => cell.trim());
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
          <div
            key={`code-${blockKey++}`}
            className="my-4 rounded-lg border border-slate-700 bg-[#0F172A] text-slate-100 overflow-hidden shadow-xs"
          >
            {lang && (
              <div className="px-3.5 py-1.5 bg-slate-800/90 border-b border-slate-700 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                {lang}
              </div>
            )}
            <pre className="p-4 text-xs sm:text-[13px] leading-relaxed font-mono overflow-x-auto whitespace-pre">
              <code>{codeLines.join('\n')}</code>
            </pre>
          </div>,
        );
        continue;
      }

      // Horizontal Rule
      if (/^(?:---+|\*\*\*+)$/.test(trimmed)) {
        elements.push(<hr key={`hr-${blockKey++}`} className="my-5 border-slate-200" />);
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
              className="text-xl sm:text-2xl font-extrabold text-[#16191F] pb-2.5 border-b border-slate-200 mt-2 mb-4"
            >
              {renderInline(text)}
            </h1>,
          );
        } else if (level === 2) {
          elements.push(
            <h2
              key={`h-${blockKey++}`}
              id={anchorId}
              className="text-lg sm:text-xl font-bold text-[#232F3E] mt-6 mb-3 pt-2 border-t border-slate-100"
            >
              {renderInline(text)}
            </h2>,
          );
        } else if (level === 3) {
          elements.push(
            <h3
              key={`h-${blockKey++}`}
              id={anchorId}
              className="text-base font-bold text-[#0073BB] mt-5 mb-2"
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
            className="my-4 overflow-x-auto rounded-lg border border-slate-200 shadow-2xs"
          >
            <table className="w-full text-xs sm:text-sm text-left border-collapse">
              <thead>
                <tr className="bg-[#232F3E] text-white">
                  {headers.map((h, hIdx) => (
                    <th key={hIdx} className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                      {renderInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}
                  >
                    {headers.map((_, cIdx) => (
                      <td key={cIdx} className="px-3.5 py-2.5 text-slate-700 align-top">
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
        elements.push(
          <blockquote
            key={`bq-${blockKey++}`}
            className="my-3.5 bg-amber-50/80 border-l-4 border-[#FF9900] rounded-r-md px-4 py-3 text-xs sm:text-sm text-slate-800 space-y-1.5"
          >
            {quoteLines.map((ql, qIdx) => (
              <p key={qIdx} className="leading-relaxed">
                {renderInline(ql)}
              </p>
            ))}
          </blockquote>,
        );
        continue;
      }

      // Unordered List (- / * / ✅) or Task List
      if (/^(?:[-*+]\s+|✅\s+)/.test(trimmed)) {
        const listItems: string[] = [];
        while (
          i < lines.length &&
          /^(?:[-*+]\s+|✅\s+)/.test(lines[i].trim())
        ) {
          listItems.push(lines[i].trim().replace(/^(?:[-*+]\s+)/, ''));
          i++;
        }
        elements.push(
          <ul
            key={`ul-${blockKey++}`}
            className="my-2.5 space-y-1.5 pl-5 list-disc text-sm text-slate-700"
          >
            {listItems.map((item, idx) => {
              const taskMatch = /^\[( |x|X)\]\s+(.*)$/.exec(item);
              if (taskMatch) {
                const checked = taskMatch[1].toLowerCase() === 'x';
                return (
                  <li key={idx} className="list-none -ml-5 flex items-start gap-2 leading-relaxed">
                    <span
                      className={`mt-1 inline-flex items-center justify-center w-4 h-4 rounded border text-[10px] font-bold shrink-0 ${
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
                <li key={idx} className="leading-relaxed">
                  {renderInline(item)}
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
            className="my-2.5 space-y-1.5 pl-5 list-decimal text-sm text-slate-700"
          >
            {listItems.map((item, idx) => (
              <li key={idx} className="leading-relaxed">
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
          <p key={`p-${blockKey++}`} className="my-2.5 text-sm text-slate-700 leading-relaxed">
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
