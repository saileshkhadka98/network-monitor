import { useMemo, useState } from 'react'
import StatusBadge from './StatusBadge'
import { timeAgo } from '../time'

const DEVICE_LABELS = {
  ROUTER: 'Router',
  SWITCH: 'Switch',
  SERVER: 'Server',
  DNS: 'DNS',
  WEB: 'Web service',
  API: 'API',
  OTHER: 'Other',
}

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'ONLINE', label: 'Online' },
  { key: 'WARNING', label: 'Warning' },
  { key: 'OFFLINE', label: 'Offline' },
  { key: 'UNKNOWN', label: 'Unknown' },
  { key: 'PAUSED', label: 'Paused' },
]

export default function HostTable({ hosts, onCheck, onDetails, checkingId, busy }) {
  const [filter, setFilter] = useState('ALL')
  const [query, setQuery] = useState('')

  // Inactive hosts are shown as PAUSED regardless of their last status
  const rows = useMemo(
    () => hosts.map((h) => ({ ...h, view: h.is_active ? h.status : 'PAUSED' })),
    [hosts],
  )

  const counts = useMemo(() => {
    const acc = { ALL: rows.length }
    for (const r of rows) acc[r.view] = (acc[r.view] ?? 0) + 1
    return acc
  }, [rows])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((r) => {
      if (filter !== 'ALL' && r.view !== filter) return false
      if (!q) return true
      return [r.name, r.ip_address, r.url, r.location].some((v) =>
        (v ?? '').toLowerCase().includes(q),
      )
    })
  }, [rows, filter, query])

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-sm font-semibold text-slate-700">Monitored hosts</h2>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, IP, URL, location"
          className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 sm:w-64"
        />
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-100 px-4 py-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              filter === f.key
                ? 'bg-slate-800 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {f.label} <span className="opacity-70">{counts[f.key] ?? 0}</span>
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="px-4 py-8 text-sm text-slate-400">
          No hosts yet. Click "Add host" to start monitoring.
        </p>
      ) : visible.length === 0 ? (
        <p className="px-4 py-8 text-sm text-slate-400">No hosts match your filter.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Host</th>
                <th className="px-4 py-2 font-medium">Type</th>
                <th className="px-4 py-2 font-medium">Location</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Response</th>
                <th className="px-4 py-2 font-medium">Last checked</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((h) => {
                const target = h.check_type === 'HTTP' ? h.url : h.ip_address
                return (
                  <tr key={h.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{h.name}</div>
                      <div className="font-mono text-xs text-slate-500">{target}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {DEVICE_LABELS[h.device_type] ?? h.device_type}
                      <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                        {h.check_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{h.location || '—'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={h.view} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {h.last_response_time_ms != null
                        ? `${Math.round(h.last_response_time_ms)} ms`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{timeAgo(h.last_checked)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        onClick={() => onDetails(h.id)}
                        className="mr-2 rounded-md px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-50"
                      >
                        Details
                      </button>
                      <button
                        onClick={() => onCheck(h.id)}
                        disabled={busy}
                        className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {checkingId === h.id ? 'Checking…' : 'Check'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}