import { describe, expect, it } from "vitest";
import { parseSseBlock, readSse } from "./sse";

/* A response whose body arrives in the given pieces. */
const streamed = (...pieces: string[]) =>
  new Response(
    new ReadableStream({
      start(controller) {
        for (const p of pieces) controller.enqueue(new TextEncoder().encode(p));
        controller.close();
      },
    }),
  );

const collect = async (res: Response) => {
  const out = [];
  for await (const e of readSse(res)) out.push(e);
  return out;
};

describe("sse", () => {
  it("parses one block", () => {
    expect(parseSseBlock('event: token\ndata: {"text":"hi"}')).toEqual({
      event: "token",
      data: { text: "hi" },
    });
    expect(parseSseBlock("event: ping")).toBeNull();
  });

  it("reads events split across network chunks, in order", async () => {
    const events = await collect(
      streamed(
        'event: step\ndata: {"text":"Sear',
        'ching"}\n\nevent: token\ndata: {"text":"A"}\n\nevent: tok',
        'en\ndata: {"text":"B"}\n\nevent: done\ndata: {"ok":true}\n\n',
      ),
    );
    expect(events.map((e) => e.event)).toEqual([
      "step",
      "token",
      "token",
      "done",
    ]);
    expect(events[0]?.data).toEqual({ text: "Searching" });
  });

  it("handles CRLF line endings and a last event without a trailing blank line", async () => {
    const events = await collect(
      streamed(
        'event: token\r\ndata: {"text":"x"}\r\n\r\nevent: done\r\ndata: {}',
      ),
    );
    expect(events.map((e) => e.event)).toEqual(["token", "done"]);
  });
});
