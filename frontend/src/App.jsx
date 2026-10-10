import { useCallback, useEffect, useState } from 'react'
import { checkAllHosts, checkHost, getAlerts, getHosts, getSummary } from './api'
import SummaryCards from './components/SummaryCards'
import HostTable from './components/HostTable'
import AlertList from './components/AlertList'
import HostForm from './components/HostForm'
import HostDetail from './components/HostDetail'

const REFRESH_MS = 30000

function TopFailingHosts({ hosts }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-700">
        Most failures (24h)
      </h2>
      {hosts.length === 0 ? (
        <p className="px-4 py-6 text-sm text-slate-400">No failed checks in the last 24 hours.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {hosts.map((h) => (
            <li key={h.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="truncate text-slate-700">{h.name}</span>
              <span className="ml-3 shrink-0 font-semibold text-red-600">
                {h.failed_checks_24h} failed
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function App() {
  const [summary, setSummary] = useState(null)
  const [hosts, setHosts] = useState([])
  const [alerts, setAlerts] = useState([])
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [checkingId, setCheckingId] = useState(null)
  const [checkingAll, setCheckingAll] = useState(false)
  const [formHost, setFormHost] = useState(undefined) // undefined = closed, null = new host, object = edit
  const [detailId, setDetailId] = useState(null)

  const load = useCallback(async () => {
    try {
      const [s, h, a] = await Promise.all([getSummary(), getHosts(), getAlerts()])
      setSummary(s)
      setHosts(h)
      setAlerts(a)
      setLastUpdated(new Date())
      setError(null)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  async function handleCheck(id) {
    setCheckingId(id)
    try {
      await checkHost(id)
      await load()
    } catch (err) {
      setError(`Check failed: ${err.message}`)
    } finally {
      setCheckingId(null)
    }
  }

  async function handleCheckAll() {
    setCheckingAll(true)
    try {
      await checkAllHosts()
      await load()
    } catch (err) {
      setError(`Check failed: ${err.message}`)
    } finally {
      setCheckingAll(false)
    }
  }

  if (!summary) {
    return (
      <main className="mx-auto max-w-6xl p-6">
        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            <p className="font-medium">Cannot load dashboard data</p>
            <p className="mt-1 text-sm">{error}. Make sure Django is running on port 8000.</p>
            <button
              onClick={() => load()}
              className="mt-3 rounded-md bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        ) : (
          <p className="text-slate-500">Loading…</p>
        )}
      </main>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-6xl space-y-6 p-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Network Health Dashboard</h1>
            <p className="text-sm text-slate-500">
              Automated monitoring and alerting
              {lastUpdated && ` · updated ${lastUpdated.toLocaleTimeString()}`}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFormHost(null)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              + Add host
            </button>
            <button
              onClick={() => load()}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Refresh
            </button>
            <button
              onClick={handleCheckAll}
              disabled={checkingAll || checkingId !== null}
              className="rounded-md bg-sky-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {checkingAll ? 'Checking…' : 'Check all hosts'}
            </button>
          </div>
        </header>

        {error && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {error} — showing the last loaded data.
          </div>
        )}

        <SummaryCards summary={summary} />

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <HostTable
              hosts={hosts}
              onCheck={handleCheck}
              onDetails={setDetailId}
              checkingId={checkingId}
              busy={checkingAll || checkingId !== null}
            />
          </div>
          <div className="space-y-6">
            <AlertList alerts={alerts} />
            <TopFailingHosts hosts={summary.top_failing_hosts ?? []} />
          </div>
        </div>
      </main>

      {formHost !== undefined && (
        <HostForm
          host={formHost}
          onClose={() => setFormHost(undefined)}
          onSaved={() => {
            setFormHost(undefined)
            load()
          }}
        />
      )}

      {detailId !== null && (
        <HostDetail
          hostId={detailId}
          onClose={() => setDetailId(null)}
          onEdit={(h) => {
            setDetailId(null)
            setFormHost(h)
          }}
          onDeleted={() => {
            setDetailId(null)
            load()
          }}
        />
      )}
    </div>
  )
}