import { describe, expect, it } from "vitest";
import { mentionQueryAt, splitMentions } from "./comment-mentions";

describe("mentionQueryAt", () => {
  it("finds the @ being typed, including a full name with a space", () => {
    expect(mentionQueryAt("hi @Gra", 7)).toEqual({ start: 3, query: "Gra" });
    expect(mentionQueryAt("@Grace Ho", 9)).toEqual({
      start: 0,
      query: "Grace Ho",
    });
    expect(mentionQueryAt("hi @", 4)).toEqual({ start: 3, query: "" });
  });

  it("ignores an @ inside a word, after a line break, or long ago", () => {
    expect(mentionQueryAt("mail me@example", 15)).toBeNull();
    expect(mentionQueryAt("@Grace\nnext", 11)).toBeNull();
    expect(mentionQueryAt(`@${"x".repeat(31)}`, 32)).toBeNull();
    expect(mentionQueryAt("no tag here", 11)).toBeNull();
  });
});

describe("splitMentions", () => {
  const people = [
    { userId: "u-ada", name: "Ada" },
    { userId: "u-adal", name: "Ada Lovelace" },
    { userId: "u-grace", name: "Grace Hopper" },
  ];

  it("marks tagged names and keeps the rest as text", () => {
    expect(splitMentions("Thanks @Grace Hopper!", people)).toEqual([
      { kind: "text", text: "Thanks " },
      { kind: "mention", text: "@Grace Hopper", userId: "u-grace" },
      { kind: "text", text: "!" },
    ]);
  });

  it("prefers the longest matching name", () => {
    expect(splitMentions("@Ada Lovelace hi", people)[0]).toEqual({
      kind: "mention",
      text: "@Ada Lovelace",
      userId: "u-adal",
    });
  });

  it("leaves an @ for someone not tagged as plain text", () => {
    expect(splitMentions("ask @Kemi", people)).toEqual([
      { kind: "text", text: "ask @Kemi" },
    ]);
  });
});
