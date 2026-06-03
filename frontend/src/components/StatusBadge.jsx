import { statusBadgeClass } from '../utils/helpers'

export default function StatusBadge({ status }) {
  const label = (status || 'pending').toUpperCase()
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusBadgeClass(status)}`}
    >
      {label}
    </span>
  )
}
