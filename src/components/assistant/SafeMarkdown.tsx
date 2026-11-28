import type { ReactNode } from "react";

interface SafeMarkdownProps {
  content: string;
}

function normalizeEscapedMarkdown(text: string): string {
  return text
    .replace(/\\([*_`#\-+[\]()])/g, "$1")
    .replace(/\r\n/g, "\n");
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenPattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIndex = 0;

  while ((match = tokenPattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${tokenIndex++}`;

    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      nodes.push(
        <strong key={key} className="font-semibold text-slate-50">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      nodes.push(
        <em key={key} className="italic text-slate-100">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-teal-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = tokenPattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function SafeMarkdown({ content }: SafeMarkdownProps) {
  const normalized = normalizeEscapedMarkdown(content);
  const lines = normalized.split("\n");
  const blocks: ReactNode[] = [];

  let i = 0;
  let blockIndex = 0;

  while (i < lines.length) {
    const line = lines[i]?.trimEnd() ?? "";
    const trimmed = line.trim();

    if (trimmed === "") {
      i++;
      continue;
    }

    // Headings (#, ##, ###)
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1]?.length ?? 2;
      const headingText = headingMatch[2] ?? "";
      const key = `block-${blockIndex++}`;
      const className =
        level === 1
          ? "text-base font-semibold text-slate-50"
          : "text-sm font-semibold text-teal-300";

      blocks.push(
        <h3 key={key} className={className}>
          {renderInline(headingText, key)}
        </h3>
      );
      i++;
      continue;
    }

    // Unordered list (- or *)
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const current = (lines[i] ?? "").trim();
        const itemMatch = /^[-*]\s+(.+)$/.exec(current);
        if (!itemMatch) {
          break;
        }
        items.push(itemMatch[1] ?? "");
        i++;
      }

      const listKey = `block-${blockIndex++}`;
      blocks.push(
        <ul key={listKey} className="list-disc space-y-1.5 pl-5 text-slate-200">
          {items.map((item, idx) => (
            <li key={`${listKey}-li-${idx}`}>
              {renderInline(item, `${listKey}-li-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const current = (lines[i] ?? "").trim();
        const itemMatch = /^\d+\.\s+(.+)$/.exec(current);
        if (!itemMatch) {
          break;
        }
        items.push(itemMatch[1] ?? "");
        i++;
      }

      const listKey = `block-${blockIndex++}`;
      blocks.push(
        <ol
          key={listKey}
          className="list-decimal space-y-1.5 pl-5 text-slate-200"
        >
          {items.map((item, idx) => (
            <li key={`${listKey}-li-${idx}`}>
              {renderInline(item, `${listKey}-li-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive non-empty, non-list, non-heading lines)
    const paragraphLines: string[] = [];
    while (i < lines.length) {
      const current = (lines[i] ?? "").trim();
      if (
        current === "" ||
        /^(#{1,3})\s+/.test(current) ||
        /^[-*]\s+/.test(current) ||
        /^\d+\.\s+/.test(current)
      ) {
        break;
      }
      paragraphLines.push(current);
      i++;
    }

    const paraKey = `block-${blockIndex++}`;
    blocks.push(
      <p key={paraKey} className="leading-relaxed text-slate-200">
        {renderInline(paragraphLines.join(" "), paraKey)}
      </p>
    );
  }

  return <div className="space-y-2.5 text-sm">{blocks}</div>;
}
