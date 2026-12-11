import { describe, expect, it } from "vitest";
import type { ChatMessage } from "@/types";
import {
  chatToMarkdown,
  exportEntries,
  exportFileName,
  markdownLines,
} from "./chat-export";

function message(overrides: Partial<ChatMessage>): ChatMessage {
  return {
    workspaceId: "w1",
    id: Math.random().toString(36),
    threadId: "t1",
    role: "assistant",
    content: "",
    citations: [],
    grounded: true,
    createdAt: "2026-12-10T09:00:00.000Z",
    ...overrides,
  };
}

const question = message({
  role: "user",
  content: "What happens in metaphase?",
  scope: { fileId: "f1", title: "Cell Division.pdf" },
});
const answer = message({
  content: "Chromosomes line up.[[1]] Then anaphase starts.[[2]]",
  citations: [
    {
      workspaceId: "w1",
      fileId: "f1",
      fileName: "Cell Division.pdf",
      page: 14,
    },
    { workspaceId: "w1", fileId: "f2", fileName: "Lecture 6.pptx" },
  ],
});

describe("chatToMarkdown", () => {
  const md = chatToMarkdown({
    title: "Metaphase",
    workspaceName: "Biology 101",
    exportedAt: new Date("2026-12-10T12:00:00Z"),
    messages: [question, answer],
  });

  it("starts with the title and the workspace", () => {
    expect(
      md.startsWith("# Metaphase\n\nBiology 101 · Exported 10 Dec 2026"),
    ).toBe(true);
  });

  it("labels each turn and keeps the question scope", () => {
    expect(md).toContain(
      "## You\n\n_About: Cell Division.pdf_\n\nWhat happens in metaphase?",
    );
    expect(md).toContain("## Novex");
  });

  it("turns [[n]] citations into [n] and lists the sources in order", () => {
    expect(md).toContain("Chromosomes line up.[1] Then anaphase starts.[2]");
    expect(md).not.toContain("[[");
    expect(md).toContain(
      "**Sources**\n\n1. Cell Division.pdf, page 14\n2. Lecture 6.pptx",
    );
  });

  it("marks a missing answer as not found", () => {
    const out = chatToMarkdown({
      title: "x",
      workspaceName: "y",
      exportedAt: new Date("2026-12-10T12:00:00Z"),
      messages: [message({ content: "", grounded: false })],
    });
    expect(out).toContain("_Not found in the workspace files._");
  });

  it("prints a direct reply with a note that it is not from the files", () => {
    const out = chatToMarkdown({
      title: "x",
      workspaceName: "y",
      exportedAt: new Date("2026-12-10T12:00:00Z"),
      messages: [message({ content: "Hello there!", grounded: false })],
    });
    expect(out).toContain("Hello there!");
    expect(out).toContain("_Not from your workspace files._");
    expect(out).not.toContain("Not found in the workspace files");
  });
});

describe("exportEntries", () => {
  it("drops answers still streaming and empty failed answers", () => {
    const entries = exportEntries([
      question,
      message({ content: "half", status: "streaming" }),
      message({ content: "  ", status: "error" }),
    ]);
    expect(entries.map((e) => e.role)).toEqual(["user"]);
  });
});

describe("exportFileName", () => {
  it("slugs the title and falls back for an empty one", () => {
    expect(exportFileName("Stages of Mitosis?", "md")).toBe(
      "stages-of-mitosis.md",
    );
    expect(exportFileName("  ", "pdf")).toBe("novex-chat.pdf");
  });
});

describe("markdownLines", () => {
  it("reads headings, bullets, numbers and paragraphs without markers", () => {
    expect(
      markdownLines(
        "## Stages\n- **Prophase** first\n2. Metaphase\n\nPlain `text`.",
      ),
    ).toEqual([
      { kind: "heading", text: "Stages" },
      { kind: "bullet", text: "Prophase first" },
      { kind: "numbered", text: "Metaphase" },
      { kind: "paragraph", text: "Plain text." },
    ]);
  });

  it("skips code fences and table separator rows", () => {
    expect(markdownLines("```\n| a | b |\n|---|---|")).toEqual([
      { kind: "paragraph", text: "a · b" },
    ]);
  });
});
