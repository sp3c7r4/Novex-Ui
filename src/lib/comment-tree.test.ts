import { describe, expect, it } from "vitest";
import type { WorkspaceComment } from "@/types";
import { buildCommentTree, findNode } from "./comment-tree";

const c = (
  id: string,
  createdAt: string,
  parentId?: string,
): WorkspaceComment => ({
  workspaceId: "ws",
  id,
  authorId: "u",
  authorName: "Test User",
  body: id,
  createdAt,
  ...(parentId && { parentId }),
});

describe("buildCommentTree", () => {
  it("nests replies at any depth and counts every reply below a comment", () => {
    const roots = buildCommentTree([
      c("a", "1"),
      c("b", "2", "a"),
      c("c", "3", "b"),
      c("d", "4", "c"),
      c("e", "5"),
    ]);
    expect(roots.map((n) => n.comment.id)).toEqual(["a", "e"]);
    expect(roots[0].children[0].children[0].children[0].comment.id).toBe("d");
    expect(roots[0].replyCount).toBe(3);
    expect(roots[0].children[0].replyCount).toBe(2);
    expect(roots[1].replyCount).toBe(0);
  });

  it("orders siblings oldest first whatever order they arrive in", () => {
    const [root] = buildCommentTree([
      c("late", "3", "a"),
      c("a", "1"),
      c("early", "2", "a"),
    ]);
    expect(root.children.map((n) => n.comment.id)).toEqual(["early", "late"]);
  });

  it("keeps a reply whose parent is gone as a top comment", () => {
    const roots = buildCommentTree([c("x", "1", "missing")]);
    expect(roots.map((n) => n.comment.id)).toEqual(["x"]);
  });

  it("finds a deep node by id", () => {
    const roots = buildCommentTree([
      c("a", "1"),
      c("b", "2", "a"),
      c("c", "3", "b"),
    ]);
    expect(findNode(roots, "c")?.comment.id).toBe("c");
    expect(findNode(roots, "nope")).toBeUndefined();
  });
});
