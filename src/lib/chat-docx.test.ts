import { describe, expect, it } from "vitest";
import { chatToDocx } from "./chat-docx";

describe("chatToDocx", () => {
  it("builds a Word package (zip with word/document.xml)", async () => {
    const blob = await chatToDocx({
      title: "Metaphase",
      workspaceName: "Biology 101",
      exportedAt: new Date("2026-12-10T12:00:00Z"),
      messages: [
        {
          workspaceId: "w1",
          id: "m1",
          threadId: "t1",
          role: "assistant",
          content: "## Stages\n- Prophase\n1. Metaphase[[1]]",
          citations: [
            {
              workspaceId: "w1",
              fileId: "f1",
              fileName: "Cell Division.pdf",
              page: 14,
            },
          ],
          grounded: true,
          createdAt: "2026-12-10T09:00:00.000Z",
        },
      ],
    });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(String.fromCharCode(bytes[0], bytes[1])).toBe("PK");
    expect(new TextDecoder().decode(bytes)).toContain("word/document.xml");
  });
});
