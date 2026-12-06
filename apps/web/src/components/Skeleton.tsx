export function PageSkeleton() {
  return (
    <div className="min-h-screen bg-[#0A0A0B] p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="h-12 animate-pulse rounded-lg border border-[#27272A] bg-[#111113]" />
        <div className="h-64 animate-pulse rounded-lg border border-[#27272A] bg-[#111113]" />
      </div>
    </div>
  );
}

export function StudioSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="h-80 animate-pulse rounded-lg border border-[#27272A] bg-[#111113] lg:col-span-3" />
      <div className="h-96 animate-pulse rounded-lg border border-[#27272A] bg-[#111113] lg:col-span-6" />
      <div className="h-80 animate-pulse rounded-lg border border-[#27272A] bg-[#111113] lg:col-span-3" />
    </div>
  );
}

export function TableRowSkeleton({ cols = 6 }: { cols?: number }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, idx) => (
        <td key={idx} className="px-4 py-3">
          <div className="h-4 animate-pulse rounded border border-[#27272A] bg-[#0A0A0B]" />
        </td>
      ))}
    </tr>
  );
}
