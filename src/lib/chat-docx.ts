import type { ChatMessage } from "@/types";
import {
  exportDate,
  exportEntries,
  GENERAL_NOTE,
  markdownLines,
} from "./chat-export";

/* @info - The docx package is imported here on demand, so it is only downloaded when
   someone asks for a Word file. */
export async function chatToDocx(input: {
  title: string;
  workspaceName: string;
  exportedAt: Date;
  messages: ChatMessage[];
}): Promise<Blob> {
  const { Document, HeadingLevel, Packer, Paragraph, TextRun } = await import(
    "docx"
  );

  const body: InstanceType<typeof Paragraph>[] = [
    new Paragraph({ text: input.title, heading: HeadingLevel.TITLE }),
    new Paragraph({
      children: [
        new TextRun({
          text: `${input.workspaceName} · Exported ${exportDate(input.exportedAt)}`,
          color: "666666",
        }),
      ],
      spacing: { after: 240 },
    }),
  ];

  for (const entry of exportEntries(input.messages)) {
    body.push(
      new Paragraph({
        text: entry.role === "user" ? "You" : "Novex",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240 },
      }),
    );
    if (entry.about) {
      body.push(
        new Paragraph({
          children: [
            new TextRun({ text: `About: ${entry.about}`, italics: true }),
          ],
        }),
      );
    }
    if (entry.ungrounded) {
      body.push(
        new Paragraph({
          children: [
            new TextRun({
              text: "Not found in the workspace files.",
              italics: true,
            }),
          ],
        }),
      );
      continue;
    }

    let number = 0;
    for (const line of markdownLines(entry.text)) {
      number = line.kind === "numbered" ? number + 1 : 0;
      if (line.kind === "heading") {
        body.push(
          new Paragraph({ text: line.text, heading: HeadingLevel.HEADING_3 }),
        );
      } else if (line.kind === "bullet") {
        body.push(new Paragraph({ text: line.text, bullet: { level: 0 } }));
      } else if (line.kind === "numbered") {
        body.push(
          new Paragraph({
            text: `${number}. ${line.text}`,
            indent: { left: 360 },
          }),
        );
      } else {
        body.push(new Paragraph({ text: line.text, spacing: { after: 120 } }));
      }
    }

    if (entry.general) {
      body.push(
        new Paragraph({
          children: [new TextRun({ text: GENERAL_NOTE, italics: true })],
        }),
      );
    }

    if (entry.sources.length > 0) {
      body.push(
        new Paragraph({
          children: [new TextRun({ text: "Sources", bold: true })],
          spacing: { before: 120 },
        }),
      );
      entry.sources.forEach((label, i) => {
        body.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${i + 1}. ${label}`, color: "444444" }),
            ],
          }),
        );
      });
    }
  }

  const doc = new Document({
    creator: "Novex",
    title: input.title,
    sections: [{ children: body }],
  });
  return Packer.toBlob(doc);
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  /* @info - Revoke on the next tick: some browsers start the download after click. */
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
