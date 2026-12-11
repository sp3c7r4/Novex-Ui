import { Fragment, memo, type ReactNode } from "react";

/* @info - Tiny markdown renderer that builds React elements, never HTML strings, so
   model output cannot inject markup. It covers what answers use: headings, lists,
   bold, inline code, fenced code, tables, and [[n]] citation markers.
   shortcut: no nested lists, links or images, swap for react-markdown if answers need them. */

type Cite = (n: number) => ReactNode;

function inline(text: string, cite: Cite): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|`[^`]+`|\[\[\d+\]\])/g)
    .filter(Boolean)
    .map((part, index) => {
      const key = `${index}-${part.slice(0, 8)}`;
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return <strong key={key}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return (
          <code
            key={key}
            className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      const marker = /^\[\[(\d+)\]\]$/.exec(part);
      if (marker)
        return <Fragment key={key}>{cite(Number(marker[1]))}</Fragment>;
      return <Fragment key={key}>{part}</Fragment>;
    });
}

const splitRow = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());

function blocks(content: string, cite: Cite): ReactNode[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const out: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const key = `b${i}`;

    if (!line.trim()) {
      i++;
      continue;
    }

    if (line.startsWith("```")) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```"))
        code.push(lines[i++]);
      i++;
      out.push(
        <pre
          key={key}
          className="overflow-x-auto rounded-xl border border-border/60 bg-card px-4 py-3 font-mono text-[13px] leading-6"
        >
          <code>{code.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      out.push(
        <h3
          key={key}
          className={
            heading[1].length === 1
              ? "pt-2 text-lg font-semibold tracking-tight"
              : "pt-2 text-[15px] font-semibold tracking-tight"
          }
        >
          {inline(heading[2], cite)}
        </h3>,
      );
      i++;
      continue;
    }

    if (
      line.trim().startsWith("|") &&
      /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1] ?? "")
    ) {
      const head = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitRow(lines[i++]));
      }
      out.push(
        <div
          key={key}
          className="overflow-x-auto rounded-xl border border-border/60"
        >
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                {head.map((cell, c) => (
                  <th key={`${c}-${cell}`} className="px-3 py-2 font-medium">
                    {inline(cell, cite)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr
                  key={`${r}-${row.join("|")}`}
                  className="border-t border-border/60"
                >
                  {row.map((cell, c) => (
                    <td key={`${c}-${cell}`} className="px-3 py-2">
                      {inline(cell, cite)}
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

    const bullet = /^\s*[-*]\s+/;
    const numbered = /^\s*\d+\.\s+/;
    if (bullet.test(line) || numbered.test(line)) {
      const ordered = numbered.test(line);
      const re = ordered ? numbered : bullet;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i])) {
        items.push(lines[i++].replace(re, ""));
      }
      const List = ordered ? "ol" : "ul";
      out.push(
        <List
          key={key}
          className={
            ordered
              ? "list-decimal space-y-1.5 pl-6 marker:text-muted-foreground"
              : "list-disc space-y-1.5 pl-6 marker:text-muted-foreground"
          }
        >
          {items.map((item, n) => (
            <li key={`${n}-${item}`} className="pl-1">
              {inline(item, cite)}
            </li>
          ))}
        </List>,
      );
      continue;
    }

    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].startsWith("```") &&
      !/^#{1,3}\s/.test(lines[i]) &&
      !bullet.test(lines[i]) &&
      !numbered.test(lines[i])
    ) {
      para.push(lines[i++]);
    }
    out.push(<p key={key}>{inline(para.join(" "), cite)}</p>);
  }
  return out;
}

export const Markdown = memo(function Markdown({
  content,
  renderCitation,
}: {
  content: string;
  renderCitation: Cite;
}) {
  return <div className="space-y-4">{blocks(content, renderCitation)}</div>;
});
