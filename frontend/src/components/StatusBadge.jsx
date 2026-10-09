const STYLES = {
  ONLINE: { badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', dot: 'bg-emerald-500', label: 'Online' },
  WARNING: { badge: 'bg-amber-50 text-amber-700 ring-amber-600/20', dot: 'bg-amber-500', label: 'Warning' },
  OFFLINE: { badge: 'bg-red-50 text-red-700 ring-red-600/20', dot: 'bg-red-500', label: 'Offline' },
  UNKNOWN: { badge: 'bg-slate-50 text-slate-600 ring-slate-500/20', dot: 'bg-slate-400', label: 'Unknown' },
  PAUSED: { badge: 'bg-slate-100 text-slate-500 ring-slate-500/20', dot: 'bg-slate-300', label: 'Paused' },
}

export default function StatusBadge({ status }) {
  const s = STYLES[status] ?? STYLES.UNKNOWN
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${s.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  )
}