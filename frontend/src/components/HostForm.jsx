import { useState } from 'react'
import Modal from './Modal'
import { createHost, updateHost } from '../api'

const DEVICE_TYPES = [
  ['ROUTER', 'Router'],
  ['SWITCH', 'Switch'],
  ['SERVER', 'Server'],
  ['DNS', 'DNS'],
  ['WEB', 'Web service'],
  ['API', 'API'],
  ['OTHER', 'Other'],
]

const EMPTY = {
  name: '',
  check_type: 'PING',
  ip_address: '',
  url: '',
  device_type: 'OTHER',
  location: '',
  description: '',
  is_active: true,
}

const inputCls =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500'

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  )
}

function toForm(host) {
  if (!host) return EMPTY
  return {
    name: host.name,
    check_type: host.check_type,
    ip_address: host.ip_address ?? '',
    url: host.url ?? '',
    device_type: host.device_type,
    location: host.location ?? '',
    description: host.description ?? '',
    is_active: host.is_active,
  }
}

export default function HostForm({ host, onClose, onSaved }) {
  const [form, setForm] = useState(() => toForm(host))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const set = (field) => (e) =>
    setForm((f) => ({
      ...f,
      [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
    }))

  const fieldError = (name) => {
    const e = errors[name]
    return Array.isArray(e) ? e.join(' ') : e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setErrors({})

    const payload = {
      ...form,
      name: form.name.trim(),
      ip_address: form.check_type === 'PING' ? form.ip_address.trim() || null : null,
      url: form.check_type === 'HTTP' ? form.url.trim() || null : null,
    }

    try {
      if (host) await updateHost(host.id, payload)
      else await createHost(payload)
      onSaved()
    } catch (err) {
      setErrors(err.body && typeof err.body === 'object' ? err.body : { form: err.message })
      setSaving(false)
    }
  }

  const generalError = errors.form || errors.detail || errors.non_field_errors

  return (
    <Modal title={host ? `Edit ${host.name}` : 'Add host'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        {generalError && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {Array.isArray(generalError) ? generalError.join(' ') : generalError}
          </p>
        )}

        <Field label="Name" error={fieldError('name')}>
          <input className={inputCls} value={form.name} onChange={set('name')} placeholder="Pokhara Router 01" />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Check type" error={fieldError('check_type')}>
            <select className={inputCls} value={form.check_type} onChange={set('check_type')}>
              <option value="PING">ICMP Ping</option>
              <option value="HTTP">HTTP/HTTPS</option>
            </select>
          </Field>
          <Field label="Device type" error={fieldError('device_type')}>
            <select className={inputCls} value={form.device_type} onChange={set('device_type')}>
              {DEVICE_TYPES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {form.check_type === 'PING' ? (
          <Field label="IP address or hostname" error={fieldError('ip_address')}>
            <input className={inputCls} value={form.ip_address} onChange={set('ip_address')} placeholder="192.168.1.1" />
          </Field>
        ) : (
          <Field label="URL" error={fieldError('url')}>
            <input className={inputCls} value={form.url} onChange={set('url')} placeholder="https://example.com" />
          </Field>
        )}

        <Field label="Location" error={fieldError('location')}>
          <input className={inputCls} value={form.location} onChange={set('location')} placeholder="Pokhara" />
        </Field>

        <Field label="Description" error={fieldError('description')}>
          <textarea className={inputCls} rows={2} value={form.description} onChange={set('description')} />
        </Field>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={form.is_active} onChange={set('is_active')} />
          Active (inactive hosts are skipped by scheduled and bulk checks)
        </label>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-sky-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-sky-700 disabled:opacity-60"
          >
            {saving ? 'Saving…' : host ? 'Save changes' : 'Add host'}
          </button>
        </div>
      </form>
    </Modal>
  )
}