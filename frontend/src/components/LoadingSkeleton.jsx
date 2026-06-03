export default function LoadingSkeleton({ variant = 'card', count = 1 }) {
  const base = 'animate-pulse bg-gray-700/50 rounded'

  if (variant === 'stat') {
    return (
      <div className={`${base} h-24 rounded-xl border border-electric/10`} />
    )
  }

  if (variant === 'row') {
    return (
      <div className="space-y-3">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className={`${base} h-12 w-full`} />
        ))}
      </div>
    )
  }

  return (
    <div className={`${base} h-48 rounded-xl border border-electric/10`} />
  )
}
