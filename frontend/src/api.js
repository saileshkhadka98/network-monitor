async function request(path, options = {}) {
  const res = await fetch(path, options)
  if (!res.ok) {
    let body = null
    try {
      body = await res.json()
    } catch {
      // response body was not JSON
    }
    const err = new Error(`HTTP ${res.status}`)
    err.status = res.status
    err.body = body
    throw err
  }
  if (res.status === 204) return null
  return res.json()
}

const withJson = (method, data) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
})

// Works whether or not DRF pagination is enabled later
const asList = (data) => (Array.isArray(data) ? data : data.results ?? [])

export const getSummary = () => request('/api/summary/')
export const getHosts = async () => asList(await request('/api/hosts/'))
export const getAlerts = async () => asList(await request('/api/alerts/'))
export const getHostDetail = (id) => request(`/api/hosts/${id}/`)
export const getHostStats = (id) => request(`/api/hosts/${id}/stats/`)
export const createHost = (data) => request('/api/hosts/', withJson('POST', data))
export const updateHost = (id, data) => request(`/api/hosts/${id}/`, withJson('PATCH', data))
export const deleteHost = (id) => request(`/api/hosts/${id}/`, { method: 'DELETE' })
export const checkAllHosts = () => request('/api/hosts/check-all/', { method: 'POST' })
export const checkHost = (id) => request(`/api/hosts/${id}/check/`, { method: 'POST' })