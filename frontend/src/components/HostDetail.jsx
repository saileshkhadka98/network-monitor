import { useEffect, useState } from 'react'
import Modal from './Modal'
import StatusBadge from './StatusBadge'
import ResponseChart from './ResponseChart'
import { deleteHost, getHostDetail, getHostStats } from '../api'
import { timeAgo } from '../time'

const pct = (v) => (v == null ? '—' : `${v}%`)
const ms = (v) => (v == null ? '—' : `${Math.round(v)} ms`)

function Stat({ label, value, title }) {
  return (
    <div className="rounded-lg border border-slate-200 p-3" title={title}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-0.5 text-lg font-semibold text-slate-800">{value}</p>
    </div>
  )
}

export default function HostDetail({ hostId, onClose, onEdit, onDeleted }) {
  const [host, setHost] = useState(null)
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([getHostDetail(hostId), getHostStats(hostId)])
      .then(([h, s]) => {
        if (cancelled) return
        setHost(h)
        setStats(s)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [hostId])

  async function handleDelete() {
    const ok = window.confirm(`Delete "${host.name}"? Its check history and alerts will be deleted too.`)
    if (!ok) return
    setDeleting(true)
    try {
      await deleteHost(hostId)
      onDeleted()
    } catch (err) {
      setError(`Delete failed: ${err.message}`)
      setDeleting(false)
    }
  }

  const target = host ? (host.check_type === 'HTTP' ? host.url : host.ip_address) : ''

  return (
    <Modal title={host ? host.name : 'Host details'} onClose={onClose} wide>
      {!host ? (
        <p className="p-5 text-sm text-slate-500">{error ? `Failed to load: ${error}` : 'Loading…'}</p>
      ) : (
        <div className="space-y-5 p-5">
          {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <StatusBadge status={host.is_active ? host.status : 'PAUSED'} />
            <span className="font-mono text-sm text-slate-600">{target}</span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-500">
              {host.check_type}
            </span>
            <span className="text-sm text-slate-500">
              {host.device_type}
              {host.location ? ` · ${host.location}` : ''}
            </span>
          </div>

          {host.description && <p className="text-sm text-slate-600">{host.description}</p>}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label="Uptime (24h)" value={pct(stats.uptime_24h)} />
            <Stat label="Uptime (7d)" value={pct(stats.uptime_7d)} />
            <Stat label="Avg response (24h)" value={ms(stats.avg_response_ms_24h)} />
            <Stat label="Failed checks (24h)" value={stats.failed_checks_24h} />
            <Stat label="Incidents (7d)" value={stats.incidents_7d} />
            <Stat
              label="Last failure"
              value={timeAgo(stats.last_failure)}
              title={stats.last_failure ? new Date(stats.last_failure).toLocaleString() : ''}
            />
          </div>

          <div>
            <h3 className="mb-1 text-sm font-semibold text-slate-700">
              Response time (last {host.logs.length} checks)
            </h3>
            <ResponseChart logs={host.logs} />
            <p className="mt-1 text-xs text-slate-400">
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-red-600" />
              Failed check
            </p>
          </div>

          <div className="flex justify-between border-t border-slate-100 pt-4">
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              {deleting ? 'Deleting…' : 'Delete host'}
            </button>
            <button
              onClick={() => onEdit(host)}
              className="rounded-md bg-sky-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-sky-700"
            >
              Edit host
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}