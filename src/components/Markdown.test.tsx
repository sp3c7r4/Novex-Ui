import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Markdown } from "./Markdown";

const render = (content: string) =>
  renderToStaticMarkup(
    <Markdown
      content={content}
      renderCitation={(n) => <cite data-n={n}>[{n}]</cite>}
    />,
  );

describe("Markdown", () => {
  it("renders headings, bold and inline code", () => {
    const html = render("## Title\n\nSome **bold** and `code`.");
    expect(html).toContain("<h3");
    expect(html).toContain("Title");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<code");
  });

  it("renders bullet and numbered lists as list items", () => {
    const html = render("- one\n- two\n\n1. first\n2. second");
    expect(html).toContain("<ul");
    expect(html).toContain("<ol");
    expect(html.match(/<li/g)).toHaveLength(4);
  });

  /* Not covered: React only reports duplicate keys in the browser renderer, so the
     index-based keys need a DOM test (jsdom) to be guarded. */
  it("keeps two identical bullets as two items", () => {
    expect(render("- same\n- same").match(/<li/g)).toHaveLength(2);
  });

  it("renders a table with a header and body rows", () => {
    const html = render("| A | B |\n| --- | --- |\n| 1 | 2 |\n| 1 | 2 |");
    expect(html).toContain("<th");
    expect(html.match(/<td/g)).toHaveLength(4);
  });

  it("turns [[n]] into the citation element the caller supplies", () => {
    expect(render("A claim [[2]].")).toContain('data-n="2"');
  });

  it("never lets model output become markup", () => {
    const html = render(
      "<script>alert(1)</script> and <img src=x onerror=alert(1)>",
    );
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;");
  });

  it("shows an unfinished bold marker as plain text while streaming", () => {
    expect(render("half **bold")).toContain("half **bold");
  });
});
