export default function ResponseChart({ logs }) {
  // The API returns logs newest first; the chart reads oldest to newest
  const points = [...logs].reverse()

  if (points.length < 2) {
    return <p className="py-6 text-sm text-slate-400">Not enough checks yet to draw a chart.</p>
  }

  const W = 600
  const H = 180
  const PAD_L = 44
  const PAD_R = 12
  const PAD_T = 12
  const PAD_B = 24
  const base = H - PAD_B

  const isOk = (p) => p.is_up && p.response_time_ms != null
  const max = Math.max(10, ...points.filter(isOk).map((p) => p.response_time_ms)) * 1.1
  const x = (i) => PAD_L + (i / (points.length - 1)) * (W - PAD_L - PAD_R)
  const y = (v) => base - (v / max) * (H - PAD_T - PAD_B)

  // Break the line at failed checks
  let path = ''
  let drawing = false
  points.forEach((p, i) => {
    if (isOk(p)) {
      path += `${drawing ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.response_time_ms).toFixed(1)} `
      drawing = true
    } else {
      drawing = false
    }
  })

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Response time chart">
      <line x1={PAD_L} y1={PAD_T} x2={W - PAD_R} y2={PAD_T} stroke="#f1f5f9" />
      <line x1={PAD_L} y1={base} x2={W - PAD_R} y2={base} stroke="#e2e8f0" />
      <text x={PAD_L - 6} y={PAD_T + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
        {Math.round(max)} ms
      </text>
      <text x={PAD_L - 6} y={base + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
        0
      </text>
      {path && <path d={path} fill="none" stroke="#0284c7" strokeWidth="2" strokeLinejoin="round" />}
      {points.map((p, i) =>
        isOk(p) ? (
          <circle key={p.id} cx={x(i)} cy={y(p.response_time_ms)} r="2.5" fill="#0284c7" />
        ) : (
          <circle key={p.id} cx={x(i)} cy={base} r="4" fill="#dc2626" />
        ),
      )}
      <text x={PAD_L} y={H - 6} fontSize="10" fill="#94a3b8">
        older
      </text>
      <text x={W - PAD_R} y={H - 6} textAnchor="end" fontSize="10" fill="#94a3b8">
        newest
      </text>
    </svg>
  )
}