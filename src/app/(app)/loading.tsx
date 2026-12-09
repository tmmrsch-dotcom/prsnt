export default function Loading() {
  return (
    <div className="animate-pulse space-y-8" aria-busy="true" aria-label="Loading">
      <div className="h-12 w-64 rounded-2xl bg-ink/5" />
      <div className="grid grid-cols-3 gap-4">{[0, 1, 2].map((i) => <div key={i} className="h-28 rounded-card bg-ink/5" />)}</div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-72 rounded-card bg-ink/5" />)}</div>
    </div>
  );
}
