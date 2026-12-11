import { beforeEach, describe, expect, it, vi } from "vitest";
import { addComment, deleteComment, listComments } from "./comments";
import { resetDb } from "./mock-db";

/* Seed: ws-bio has Ada (admin), Grace and Kemi (members), a comment by Grace
   (comment-1) and Ada's reply to it (comment-2). ws-res does not include Kemi. */
vi.mock("./mock-db", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./mock-db")>()),
  wait: () => Promise.resolve(),
}));

beforeEach(() => resetDb());

describe("workspace comments", () => {
  it("lists a workspace's comments for a member, oldest first", async () => {
    await addComment({
      workspaceId: "ws-bio",
      viewerId: "u-kemi",
      body: "Second",
    });
    const list = await listComments("ws-bio", "u-kemi");
    expect(list.map((c) => c.id).slice(0, 2)).toEqual([
      "comment-1",
      "comment-2",
    ]);
    expect(list.at(-1)?.body).toBe("Second");
  });

  it("refuses a non-member, for reading and for posting", async () => {
    await expect(listComments("ws-res", "u-kemi")).rejects.toMatchObject({
      code: "forbidden",
    });
    await expect(
      addComment({ workspaceId: "ws-res", viewerId: "u-kemi", body: "Hi" }),
    ).rejects.toMatchObject({ code: "forbidden" });
  });

  it("trims the body, names the author, and rejects blank or oversized text", async () => {
    const c = await addComment({
      workspaceId: "ws-bio",
      viewerId: "u-kemi",
      body: "  Thanks!  ",
    });
    expect(c).toMatchObject({ body: "Thanks!", authorName: "Kemi Adeyemi" });
    await expect(
      addComment({ workspaceId: "ws-bio", viewerId: "u-kemi", body: "   " }),
    ).rejects.toMatchObject({ code: "invalid" });
    await expect(
      addComment({
        workspaceId: "ws-bio",
        viewerId: "u-kemi",
        body: "x".repeat(2001),
      }),
    ).rejects.toMatchObject({ code: "invalid" });
  });

  it("lets the author or an admin delete, and nobody else", async () => {
    // Grace's seeded comment: Kemi (another member) may not delete it.
    await expect(
      deleteComment({ commentId: "comment-1", viewerId: "u-kemi" }),
    ).rejects.toMatchObject({ code: "forbidden" });

    // Ada is admin of ws-bio.
    await expect(
      deleteComment({ commentId: "comment-2", viewerId: "u-grace" }),
    ).rejects.toMatchObject({ code: "forbidden" });
    await deleteComment({ commentId: "comment-2", viewerId: "u-ada" });
    await deleteComment({ commentId: "comment-1", viewerId: "u-ada" });
    expect(await listComments("ws-bio", "u-ada")).toHaveLength(0);

    const own = await addComment({
      workspaceId: "ws-bio",
      viewerId: "u-kemi",
      body: "Mine",
    });
    await deleteComment({ commentId: own.id, viewerId: "u-kemi" });
    expect(await listComments("ws-bio", "u-kemi")).toHaveLength(0);
  });

  it("does not let an admin of another workspace delete", async () => {
    // Grace is admin of ws-res but only a member of ws-bio.
    const c = await addComment({
      workspaceId: "ws-bio",
      viewerId: "u-kemi",
      body: "Kemi's",
    });
    await expect(
      deleteComment({ commentId: c.id, viewerId: "u-grace" }),
    ).rejects.toMatchObject({ code: "forbidden" });
  });

  it("files a reply under the exact comment it answers, at any depth", async () => {
    const reply = await addComment({
      workspaceId: "ws-bio",
      viewerId: "u-kemi",
      body: "Same question",
      replyTo: "comment-2",
    });
    expect(reply.parentId).toBe("comment-2");
    const deeper = await addComment({
      workspaceId: "ws-bio",
      viewerId: "u-ada",
      body: "Deeper",
      replyTo: reply.id,
    });
    expect(deeper.parentId).toBe(reply.id);
    await expect(
      addComment({
        workspaceId: "ws-bio",
        viewerId: "u-kemi",
        body: "x",
        replyTo: "missing",
      }),
    ).rejects.toMatchObject({ code: "not-found" });
  });

  it("keeps a deleted comment as an empty marker while it has replies", async () => {
    await deleteComment({ commentId: "comment-1", viewerId: "u-grace" });
    const [top, reply] = await listComments("ws-bio", "u-ada");
    expect(top).toMatchObject({ id: "comment-1", body: "" });
    expect(top.deletedAt).toBeTruthy();
    expect(reply.id).toBe("comment-2");
  });

  it("keeps only tags for members whose @Name is still in the text", async () => {
    const c = await addComment({
      workspaceId: "ws-bio",
      viewerId: "u-ada",
      body: "@Grace Hopper can you check this?",
      mentions: ["u-grace", "u-kemi", "u-nobody"],
    });
    // Kemi was picked then deleted from the text; u-nobody is not a member.
    expect(c.mentions).toEqual([{ userId: "u-grace", name: "Grace Hopper" }]);

    const none = await addComment({
      workspaceId: "ws-bio",
      viewerId: "u-ada",
      body: "No tags",
      mentions: ["u-grace"],
    });
    expect(none.mentions).toBeUndefined();
  });
});
