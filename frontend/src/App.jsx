import { useEffect, useState } from 'react'

export default function App() {
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch('/api/summary/')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then(setSummary)
      .catch((err) => setError(err.message))
  }, [])

  if (error) return <p className="p-6 text-red-600">Failed to load: {error}</p>
  if (!summary) return <p className="p-6 text-gray-500">Loading...</p>

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-slate-800">Network Health Dashboard</h1>
      <p className="mt-2 text-slate-600">
        {summary.total_hosts} hosts · {summary.online} online · {summary.warning} warning ·{' '}
        {summary.offline} offline
      </p>
    </div>
  )
}