import { useState, useEffect, useRef, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Droplets, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../services/api'

const inputClass =
  'w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const wasReset = new URLSearchParams(window.location.search).has('reset')
  const [loading, setLoading] = useState(false)
  const [waking, setWaking] = useState(false)
  const wakeTimer = useRef<number>()
  const { login } = useAuth()
  const navigate = useNavigate()

  // The API host suspends an idle instance, so reach it while the person is
  // still typing rather than making them wait after they press Sign in.
  useEffect(() => {
    api.get('/health').catch(() => {})
  }, [])

  async function handleSignIn(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    wakeTimer.current = window.setTimeout(() => setWaking(true), 4000)
    try {
      await login(email, password)
      navigate('/')
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ??
          (err?.response
            ? 'That email and password combination was not recognised.'
            : 'Could not reach Flow. Check your connection and try again.')
      )
    } finally {
      window.clearTimeout(wakeTimer.current)
      setWaking(false)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2.5 mb-10">
          <div className="w-9 h-9 rounded-lg bg-primary-600 flex items-center justify-center">
            <Droplets className="h-5 w-5 text-white" />
          </div>
          <span className="font-semibold text-lg text-gray-900">Flow</span>
        </div>

        <h1 className="text-xl font-semibold text-gray-900">Sign in</h1>
        <form onSubmit={handleSignIn} className="mt-6 space-y-4">
          {wasReset && !error && (
            <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg px-3.5 py-2.5 text-sm">
              The database was wiped. Sign in with your system administrator account.
            </div>
          )}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-3.5 py-2.5 text-sm">
              {error}
            </div>
          )}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            placeholder="Email"
            autoComplete="email"
            required
          />
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputClass} pr-11`}
              placeholder="Password"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
          {waking && (
            <p className="text-xs text-gray-500 text-center">
              Starting the server — this can take up to a minute after a quiet period.
            </p>
          )}
        </form>
      </div>
    </div>
  )
}
