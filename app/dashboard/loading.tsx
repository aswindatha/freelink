export default function DashboardLoading() {
  return (
    <div className="container animate-pulse py-10 sm:py-12">
      <div className="flex items-end justify-between">
        <div className="space-y-3">
          <div className="h-3 w-20 rounded bg-muted" />
          <div className="h-8 w-48 rounded bg-muted" />
          <div className="h-3 w-56 rounded bg-muted" />
        </div>
        <div className="h-9 w-32 rounded-md bg-muted" />
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="h-24 rounded-xl border bg-card" />
        ))}
      </div>
      <div className="mt-8 h-80 rounded-xl border bg-card" />
    </div>
  );
}
