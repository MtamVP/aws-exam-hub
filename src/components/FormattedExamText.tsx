import React, { useMemo } from 'react';

interface FormattedExamTextProps {
  text: string;
  darkMode?: boolean;
  compact?: boolean;
  className?: string;
}

type ExamBlock =
  | { kind: 'code'; code: string; lang: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'para'; text: string };

function parseExamTextBlocks(text: string): ExamBlock[] {
  const lines = text.split(/\r?\n/);
  const blocks: ExamBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push({ kind: 'code', code: codeLines.join('\n'), lang });
      continue;
    }

    if (/^(?:[-*•]\s+|✅\s+|❌\s+)/.test(trimmed)) {
      const items: string[] = [];
      while (
        i < lines.length &&
        /^(?:[-*•]\s+|✅\s+|❌\s+)/.test(lines[i].trim())
      ) {
        const lineTrim = lines[i].trim();
        items.push(lineTrim.replace(/^[-*•]\s+/, ''));
        i++;
      }
      blocks.push({ kind: 'list', items });
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !/^(?:[-*•]\s+|✅\s+|❌\s+)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ kind: 'para', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

/**
 * Cleanly formats exam questions, options (including JSON IAM policies),
 * and structured explanations without injecting mid-sentence spans so Chrome
 * Google Translate keeps full natural sentence context.
 */
export const FormattedExamText: React.FC<FormattedExamTextProps> = React.memo(
  ({ text, darkMode = false, compact = false, className = '' }) => {
    const hasFormatting = useMemo(
      () => text.includes('\n') || text.includes('```'),
      [text],
    );

    const blocks = useMemo(
      () => (hasFormatting ? parseExamTextBlocks(text) : []),
      [text, hasFormatting],
    );

    if (!hasFormatting) {
      return <span className={className}>{text}</span>;
    }

    return (
      <div className={`${compact ? 'space-y-1.5' : 'space-y-2.5'} ${className}`}>
        {blocks.map((blk, idx) => {
          if (blk.kind === 'code') {
            return (
              <pre
                key={idx}
                translate="no"
                className={`notranslate rounded-lg border font-mono text-xs leading-relaxed overflow-x-auto whitespace-pre p-3 ${
                  darkMode
                    ? 'bg-slate-950 border-slate-700 text-emerald-300'
                    : 'bg-[#0F172A] border-slate-700 text-slate-100'
                }`}
              >
                <code>{blk.code}</code>
              </pre>
            );
          }

          if (blk.kind === 'list') {
            return (
              <ul
                key={idx}
                className={`space-y-1 pl-4 ${compact ? 'text-xs' : 'text-xs sm:text-sm'} list-disc`}
              >
                {blk.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            );
          }

          return (
            <p key={idx} className="leading-relaxed">
              {blk.text}
            </p>
          );
        })}
      </div>
    );
  },
);
