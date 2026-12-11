/* @info - Reads a text/event-stream response as { event, data } items. Events
   are separated by a blank line; "data:" lines are joined. Data is JSON in
   every Novex event. Kept apart from React so it can be tested alone. */
export interface SseEvent {
  event: string;
  data: unknown;
}

export function parseSseBlock(block: string): SseEvent | null {
  let event = "message";
  const data: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:"))
      data.push(line.slice(5).replace(/^ /, ""));
  }
  if (data.length === 0) return null;
  try {
    return { event, data: JSON.parse(data.join("\n")) };
  } catch {
    return null;
  }
}

export async function* readSse(response: Response): AsyncGenerator<SseEvent> {
  if (!response.body) return;
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let gap = buffer.match(/\r?\n\r?\n/);
    while (gap?.index !== undefined) {
      const parsed = parseSseBlock(buffer.slice(0, gap.index));
      buffer = buffer.slice(gap.index + gap[0].length);
      if (parsed) yield parsed;
      gap = buffer.match(/\r?\n\r?\n/);
    }
  }
  const last = parseSseBlock(buffer);
  if (last) yield last;
}
