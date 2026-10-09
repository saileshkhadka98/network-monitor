async function request(path, options) {
  const res = await fetch(path, options)
  if (!res.ok) {
    let detail = ''
    try {
      detail = JSON.stringify(await res.json()).slice(0, 200)
    } catch {
      // response body was not JSON
    }
    throw new Error(`HTTP ${res.status}${detail ? ` ${detail}` : ''}`)
  }
  return res.json()
}

// Works whether or not DRF pagination is enabled later
const asList = (data) => (Array.isArray(data) ? data : data.results ?? [])

export const getSummary = () => request('/api/summary/')
export const getHosts = async () => asList(await request('/api/hosts/'))
export const getAlerts = async () => asList(await request('/api/alerts/'))
export const checkAllHosts = () => request('/api/hosts/check-all/', { method: 'POST' })
export const checkHost = (id) => request(`/api/hosts/${id}/check/`, { method: 'POST' })