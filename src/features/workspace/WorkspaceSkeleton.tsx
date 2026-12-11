import { Skeleton } from "@/components/ui/skeleton";

export function FileGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-1">
      <output className="sr-only">Loading files</output>
      {[0, 1, 2, 3].map((key) => (
        <div key={key} className="flex flex-col items-center px-2 pb-2.5 pt-3">
          <Skeleton className="h-16 w-[52px] rounded-lg" />
          <Skeleton className="mt-3 h-3 w-20" />
          <Skeleton className="mt-2 h-3 w-14" />
        </div>
      ))}
    </div>
  );
}

export function ThreadSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-6">
      <output className="sr-only">Loading chat</output>
      <Skeleton className="ml-auto h-10 w-2/5 rounded-3xl" />
      <div className="mx-auto max-w-[70ch] space-y-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </div>
  );
}

/** File sidebar and chat, for while a workspace is loading. */
export function WorkspaceContentSkeleton() {
  return (
    <>
      <aside className="hidden h-full w-[272px] shrink-0 flex-col border-r border-border/50 bg-card/30 lg:flex">
        <div className="flex items-center justify-between px-4 pb-1 pt-4">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="size-6" />
        </div>
        <div className="px-2.5">
          <FileGridSkeleton />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 shrink-0 items-center gap-3 px-3 sm:px-4">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="hidden h-6 w-40 sm:block" />
          <Skeleton className="ml-auto h-6 w-28" />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center px-4">
          <div className="w-full max-w-[760px] space-y-6">
            <Skeleton className="mx-auto h-8 w-3/4 max-w-md" />
            <Skeleton className="h-[104px] w-full rounded-3xl" />
            <div className="flex flex-wrap justify-center gap-2">
              <Skeleton className="h-8 w-44 rounded-full" />
              <Skeleton className="h-8 w-36 rounded-full" />
              <Skeleton className="h-8 w-40 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/** Whole app shell, for first load after sign-in when nothing is known yet. */
export function WorkspaceShellSkeleton() {
  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <output className="sr-only">Loading your workspace</output>
      <div className="hidden h-full w-16 shrink-0 flex-col items-center gap-2 border-r border-border/50 bg-card/30 py-3 lg:flex">
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="size-10 rounded-full" />
        ))}
        <Skeleton className="mt-auto size-10 rounded-full" />
      </div>
      <WorkspaceContentSkeleton />
    </div>
  );
}
