export function DashboardSkeleton() {
  return (
    <div
      aria-label="Loading air quality data"
      aria-busy="true"
      className="space-y-6"
    >
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex flex-col gap-3 border-b border-slate-800 pb-5 sm:flex-row sm:justify-between">
          <div className="space-y-2">
            <div className="h-7 w-52 rounded bg-slate-800" />
            <div className="h-4 w-64 rounded bg-slate-800/80" />
          </div>
          <div className="h-8 w-28 rounded bg-slate-800" />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <div className="h-4 w-36 rounded bg-slate-800" />
            <div className="h-14 w-32 rounded bg-slate-800" />
            <div className="h-2 w-full rounded bg-slate-800" />
          </div>
          <div className="h-32 rounded-xl bg-slate-800/60 lg:col-span-7" />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 7 }).map((_, index) => (
          <div
            key={index}
            className="animate-pulse rounded-xl border border-slate-800 bg-slate-900/70 p-4"
          >
            <div className="h-4 w-20 rounded bg-slate-800" />
            <div className="mt-2 h-4 w-32 rounded bg-slate-800/80" />
            <div className="mt-5 h-7 w-24 rounded bg-slate-800" />
            <div className="mt-3 h-3 w-full rounded bg-slate-800/70" />
          </div>
        ))}
      </div>
    </div>
  );
}
