import type { WorkspaceComment } from "@/types";

export interface CommentNode {
  comment: WorkspaceComment;
  children: CommentNode[];
  /** every reply below this one, at any depth */
  replyCount: number;
}

/* @info - Turns the flat list from the service into reply trees, oldest first
   at every level. A reply whose parent is missing becomes a top comment, so
   nothing is ever silently dropped. */
export function buildCommentTree(list: WorkspaceComment[]): CommentNode[] {
  const sorted = [...list].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
  const ids = new Set(sorted.map((c) => c.id));
  const nodes = new Map<string, CommentNode>(
    sorted.map((c) => [c.id, { comment: c, children: [], replyCount: 0 }]),
  );
  const roots: CommentNode[] = [];
  for (const c of sorted) {
    const node = nodes.get(c.id) as CommentNode;
    const parent = c.parentId && ids.has(c.parentId) && nodes.get(c.parentId);
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  const count = (node: CommentNode): number => {
    node.replyCount = node.children.reduce((n, ch) => n + 1 + count(ch), 0);
    return node.replyCount;
  };
  for (const root of roots) count(root);
  return roots;
}

/* Finds a node anywhere in the forest, for "Continue this thread". */
export function findNode(
  roots: CommentNode[],
  id: string,
): CommentNode | undefined {
  for (const node of roots) {
    if (node.comment.id === id) return node;
    const hit = findNode(node.children, id);
    if (hit) return hit;
  }
  return undefined;
}
