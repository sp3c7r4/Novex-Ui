/* @info - @mentions in comment text. The text keeps a readable "@Grace Hopper";
   the comment also carries the tagged user ids, so a highlight only ever
   appears for someone really tagged, never for any "@word" a person types. */

export interface MentionQuery {
  /** index of the "@" */
  start: number;
  /** what was typed after it, up to the caret */
  query: string;
}

/* The "@..." being typed at the caret, if any. The "@" must start the text or
   follow whitespace, and the query may hold spaces (full names) but not a
   line break, and is capped so a stray "@" does not keep the list open. */
export function mentionQueryAt(
  text: string,
  caret: number,
): MentionQuery | null {
  const before = text.slice(0, caret);
  const at = before.lastIndexOf("@");
  if (at === -1) return null;
  if (at > 0 && !/\s/.test(before[at - 1])) return null;
  const query = before.slice(at + 1);
  if (query.length > 30 || /[\n@]/.test(query)) return null;
  return { start: at, query };
}

export type MentionPart =
  | { kind: "text"; text: string }
  | { kind: "mention"; text: string; userId: string };

/* Splits a body into plain text and "@Name" parts for the people tagged.
   Longer names win, so "@Ada Lovelace" is not read as "@Ada". */
export function splitMentions(
  body: string,
  people: { userId: string; name: string }[],
): MentionPart[] {
  const sorted = [...people].sort((a, b) => b.name.length - a.name.length);
  const parts: MentionPart[] = [];
  let plain = "";
  let i = 0;
  while (i < body.length) {
    const hit =
      body[i] === "@" && sorted.find((p) => body.startsWith(`@${p.name}`, i));
    if (hit) {
      if (plain) parts.push({ kind: "text", text: plain });
      plain = "";
      parts.push({
        kind: "mention",
        text: `@${hit.name}`,
        userId: hit.userId,
      });
      i += hit.name.length + 1;
    } else {
      plain += body[i];
      i += 1;
    }
  }
  if (plain) parts.push({ kind: "text", text: plain });
  return parts;
}
