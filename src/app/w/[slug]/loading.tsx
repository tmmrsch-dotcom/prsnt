export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-5 pt-24 sm:px-8" aria-busy="true" aria-label="Loading wishlist">
      <div className="size-[72px] rounded-full bg-ink/5" />
      <div className="mt-6 h-14 w-3/4 rounded-2xl bg-ink/5" />
      <div className="mt-4 h-5 w-1/2 rounded-xl bg-ink/5" />
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-96 rounded-card bg-ink/5" />)}</div>
    </div>
  );
}
