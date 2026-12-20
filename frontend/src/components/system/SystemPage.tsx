import { FormEvent, useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'
import { Card, Field, PageHeader, Spinner, buttonClass, inputClass } from '../ui'

const CONFIRM_WORD = 'RESET'

export default function SystemPage() {
  const { user, logout } = useAuth()
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)

  useEffect(() => {
    api
      .get('/system/settings')
      .then((res) => setEnabled(res.data.factory_reset_enabled))
      .catch(() => setEnabled(false))
  }, [])

  async function factoryReset(e: FormEvent) {
    e.preventDefault()
    if (!window.confirm('Delete every record in Flow? This cannot be undone.')) return
    setRunning(true)
    setError('')
    try {
      await api.post('/system/factory-reset', { password, confirm }, { timeout: 180000 })
      logout()
      window.location.href = '/login?reset=1'
    } catch (err: any) {
      setError(err?.response?.data?.detail ?? 'The reset did not complete. Try again.')
      setRunning(false)
    }
  }

  if (user && user.role !== 'super_admin') {
    return <p className="text-sm text-gray-600">Only the system administrator can open this page.</p>
  }

  return (
    <div>
      <PageHeader title="System" subtitle="Maintenance tools for the system administrator" />

      <Card className="p-6 border-red-200 max-w-2xl">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-6 w-6 text-red-600 shrink-0" />
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Factory reset</h2>
            <p className="mt-1 text-sm text-gray-600">
              Deletes every record (organizations, partners, water committees, connections, meters, readings, bills,
              payments, expenses, maintenance and all accounts) and rebuilds empty tables. Your account is kept as the
              only system administrator, with the same email and password. Everyone, including you, is signed out.
            </p>
            <p className="mt-2 text-sm text-gray-600">Use it while testing to be sure you are working on a fresh database.</p>
          </div>
        </div>

        {enabled === null ? (
          <Spinner className="h-6 w-6 mt-6" />
        ) : !enabled ? (
          <p className="mt-6 text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
            Factory reset is turned off on this server.
          </p>
        ) : (
          <form onSubmit={factoryReset} className="mt-6 grid gap-4 sm:grid-cols-2">
            {error && (
              <p className="sm:col-span-2 bg-red-50 border border-red-200 text-red-600 rounded-lg px-3 py-2 text-sm">
                {error}
              </p>
            )}
            <Field label="Your password">
              <input
                type="password"
                className={inputClass}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </Field>
            <Field label={`Type ${CONFIRM_WORD} to confirm`}>
              <input className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            </Field>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className={`${buttonClass} bg-red-600 text-white hover:bg-red-700`}
                disabled={running || confirm.trim() !== CONFIRM_WORD || !password}
              >
                {running ? 'Wiping…' : 'Wipe everything and restart'}
              </button>
            </div>
          </form>
        )}
      </Card>
    </div>
  )
}
