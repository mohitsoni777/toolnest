export function ToolLoading() {
  return (
    <div className="flex min-h-[240px] flex-col gap-3" aria-busy="true" aria-label="Loading tool">
      <div className="h-10 w-1/3 animate-pulse rounded-[10px] bg-zinc-100 dark:bg-zinc-900" />
      <div className="h-32 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
      <div className="h-10 w-1/4 animate-pulse rounded-[10px] bg-zinc-100 dark:bg-zinc-900" />
    </div>
  );
}
