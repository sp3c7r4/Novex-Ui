import { describe, expect, it } from "vitest";
import { checkUpload, kindOf, MAX_BYTES } from "./file-rules";

const MB = 1024 * 1024;

describe("checkUpload", () => {
  it("accepts the five supported types up to their own limit", () => {
    for (const name of ["a.pdf", "a.docx", "a.pptx", "a.md", "a.txt"]) {
      expect(checkUpload(name, 1024)).toBeNull();
    }
    expect(checkUpload("a.pdf", MAX_BYTES.pdf)).toBeNull();
    expect(checkUpload("a.md", MAX_BYTES.md)).toBeNull();
  });

  it("refuses a rich file one byte over 25 MB, and text one byte over 10 MB", () => {
    expect(checkUpload("a.pdf", MAX_BYTES.pdf + 1)).toContain("25 MB");
    expect(checkUpload("a.docx", MAX_BYTES.docx + 1)).toContain("25 MB");
    expect(checkUpload("a.pptx", MAX_BYTES.pptx + 1)).toContain("25 MB");
    expect(checkUpload("a.md", MAX_BYTES.md + 1)).toContain("10 MB");
    expect(checkUpload("a.txt", MAX_BYTES.txt + 1)).toContain("10 MB");
  });

  it("accepts the 33 MB file a four-format cap used to refuse only if it is text", () => {
    expect(checkUpload("guide.pdf", 33 * MB)).toContain("25 MB");
    expect(checkUpload("notes.md", 9 * MB)).toBeNull();
  });

  it("refuses an unknown type and an empty file", () => {
    expect(checkUpload("run.exe", 10)).toContain("PDF");
    expect(checkUpload("a.pdf", 0)).toContain("empty");
  });
});

describe("kindOf", () => {
  it("reads the extension case-insensitively and ignores the rest", () => {
    expect(kindOf("Report.PDF")).toBe("pdf");
    expect(kindOf("my.notes.md")).toBe("md");
    expect(kindOf("archive.zip")).toBeNull();
  });
});
