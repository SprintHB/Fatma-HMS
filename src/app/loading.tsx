export default function Loading() {
  return (
    <main role="status" className="mx-auto max-w-6xl px-6 py-12">
      <p className="mb-6 font-semibold text-teal-800">Loading page…</p>
      <div aria-hidden="true" className="space-y-5 motion-safe:animate-pulse">
        <div className="h-9 w-2/3 rounded-md bg-slate-100" />
        <div className="h-48 rounded-2xl bg-slate-100" />
      </div>
    </main>
  );
}
