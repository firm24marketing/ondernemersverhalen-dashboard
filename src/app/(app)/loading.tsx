export default function Loading() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-7 w-48 rounded bg-gray-200" />
      <div className="flex gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-64 w-64 shrink-0 rounded-lg bg-gray-100" />
        ))}
      </div>
    </div>
  );
}
