import React from 'react';

interface RichTextProps {
  text: string;
}

function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`${keyPrefix}-i-${idx}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <span
          key={`${keyPrefix}-c-${idx}`}
          className="font-mono-num text-[0.9em] text-[#073F2C] dark:text-[#F6DC84]"
        >
          {token.slice(1, -1)}
        </span>
      );
    }
    lastIndex = match.index + token.length;
    idx += 1;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

function isMostlyArabic(str: string): boolean {
  const arabicMatches = str.match(/[\u0600-\u06FF]/g);
  if (!arabicMatches) return false;
  return arabicMatches.length > str.replace(/\s+/g, '').length * 0.45;
}

export const RichText: React.FC<RichTextProps> = ({ text }) => {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listOrdered = false;

  const flushList = (key: string) => {
    if (listItems.length === 0) return;
    if (listOrdered) {
      elements.push(
        <ol key={key} className="my-2.5 space-y-1.5 pl-5 list-decimal text-[15px] leading-relaxed">
          {listItems.map((item, i) => (
            <li key={i} className="pl-1">
              {renderInline(item, `${key}-${i}`)}
            </li>
          ))}
        </ol>
      );
    } else {
      elements.push(
        <ul key={key} className="my-2.5 space-y-1.5 pl-5 list-disc text-[15px] leading-relaxed">
          {listItems.map((item, i) => (
            <li key={i} className="pl-1">
              {renderInline(item, `${key}-${i}`)}
            </li>
          ))}
        </ul>
      );
    }
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(`list-${index}`);
      return;
    }

    if (trimmed.startsWith('### ')) {
      flushList(`list-${index}`);
      elements.push(
        <h4
          key={`h4-${index}`}
          className="mt-4 mb-1.5 text-[15px] font-semibold text-[#0F2B21] dark:text-[#F7F1E2]"
        >
          {renderInline(trimmed.slice(4), `h4-${index}`)}
        </h4>
      );
      return;
    }

    if (trimmed.startsWith('## ')) {
      flushList(`list-${index}`);
      elements.push(
        <h3
          key={`h3-${index}`}
          className="mt-5 mb-2 font-display text-xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]"
        >
          {renderInline(trimmed.slice(3), `h3-${index}`)}
        </h3>
      );
      return;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (listOrdered) flushList(`list-${index}`);
      listOrdered = false;
      listItems.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (!listOrdered) flushList(`list-${index}`);
      listOrdered = true;
      listItems.push(orderedMatch[1]);
      return;
    }

    flushList(`list-${index}`);

    if (isMostlyArabic(trimmed)) {
      elements.push(
        <p
          key={`ar-${index}`}
          dir="rtl"
          className="font-arabic my-3 text-right text-2xl sm:text-[26px] text-[#073F2C] dark:text-[#86C6B9] leading-loose"
        >
          {trimmed}
        </p>
      );
      return;
    }

    elements.push(
      <p key={`p-${index}`} className="my-2 text-[15px] leading-[1.7] text-[#1D392E] dark:text-[#EFE8D5]">
        {renderInline(trimmed, `p-${index}`)}
      </p>
    );
  });

  flushList('list-end');

  return <div className="space-y-0.5">{elements}</div>;
};
