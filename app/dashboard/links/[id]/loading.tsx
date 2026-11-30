export default function LinkAnalyticsLoading() {
  return (
    <div className="container animate-pulse py-10 sm:py-12">
      <div className="h-4 w-40 rounded bg-muted" />
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="h-9 w-52 rounded bg-muted" />
          <div className="h-4 w-64 rounded bg-muted" />
        </div>
        <div className="h-9 w-32 rounded-md bg-muted" />
      </div>
      <div className="mt-6 h-28 rounded-xl border bg-card" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 rounded-xl border bg-card" />
        ))}
      </div>
      <div className="mt-6 h-[360px] rounded-xl border bg-card" />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="h-72 rounded-xl border bg-card" />
        <div className="h-72 rounded-xl border bg-card" />
      </div>
    </div>
  );
}
