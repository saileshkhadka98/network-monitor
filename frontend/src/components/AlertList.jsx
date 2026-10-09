import { timeAgo } from '../time'

const TYPE_STYLES = {
  DOWN: { label: 'Host down', dot: 'bg-red-500', text: 'text-red-700' },
  RECOVERED: { label: 'Recovered', dot: 'bg-emerald-500', text: 'text-emerald-700' },
}
const FALLBACK = { label: 'Alert', dot: 'bg-slate-400', text: 'text-slate-600' }

export default function AlertList({ alerts }) {
  const items = alerts.slice(0, 8)

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-700">
        Recent alerts
      </h2>
      {items.length === 0 ? (
        <p className="px-4 py-6 text-sm text-slate-400">No alerts yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((a) => {
            const t = TYPE_STYLES[a.alert_type] ?? FALLBACK
            return (
              <li key={a.id} className="flex items-start gap-3 px-4 py-3">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${t.dot}`} />
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-medium ${t.text}`}>{t.label}</p>
                  <p className="truncate text-sm text-slate-600">{a.host_name}</p>
                </div>
                <time
                  dateTime={a.created_at}
                  title={new Date(a.created_at).toLocaleString()}
                  className="shrink-0 text-xs text-slate-400"
                >
                  {timeAgo(a.created_at)}
                </time>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}