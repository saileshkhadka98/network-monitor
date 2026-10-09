function Card({ label, value, valueClass = 'text-slate-900', hint }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-bold ${valueClass}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}

export default function SummaryCards({ summary }) {
  const uptime = summary.overall_uptime_24h
  const hints = []
  if (summary.unknown) hints.push(`${summary.unknown} not checked yet`)
  if (summary.inactive_hosts) hints.push(`${summary.inactive_hosts} paused`)

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
      <Card label="Total hosts" value={summary.total_hosts} hint={hints.join(' · ')} />
      <Card label="Online" value={summary.online} valueClass="text-emerald-600" />
      <Card label="Warning" value={summary.warning} valueClass="text-amber-600" />
      <Card label="Offline" value={summary.offline} valueClass="text-red-600" />
      <Card
        label="Uptime (24h)"
        value={uptime == null ? '—' : `${uptime}%`}
        valueClass="text-sky-600"
      />
    </div>
  )
}