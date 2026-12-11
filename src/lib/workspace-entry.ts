/* @info - Where /dashboard sends a signed-in user: their last-opened workspace if
   they still belong to it, else the first one, else nowhere (empty state). */
export function pickWorkspaceSlug(
  workspaces: { slug: string }[],
  lastSlug: string | undefined,
): string | null {
  const match = workspaces.find((workspace) => workspace.slug === lastSlug);
  return (match ?? workspaces[0])?.slug ?? null;
}
