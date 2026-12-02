export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-28 sm:px-6" aria-busy>
      <div className="skeleton mb-3 h-10 w-56" />
      <div className="skeleton mb-8 h-5 w-80 max-w-full" />
      <div className="skeleton mb-8 h-12 w-full" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-52" />)}
      </div>
    </div>
  );
}
