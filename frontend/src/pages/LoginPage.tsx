import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { apiLogin } from '../lib/api'
import { useAuth } from '../auth/AuthContext'

export default function LoginPage() {
  const nav = useNavigate()
  const { token, loading, setToken } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!loading && token) return <Navigate to="/dashboard" replace />

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const res = await apiLogin(email, password)
      setToken(res.accessToken)
      nav('/dashboard')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h2>Sign in</h2>
        <p className="auth-lead">Use an existing account. No need to register again.</p>
        <form onSubmit={onSubmit} className="stack">
          <div className="field field--full">
            <div className="label">Email</div>
            <input
              className="input"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field field--full">
            <div className="label">Password</div>
            <input
              className="input"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="auth-actions">
            <button className="btn primary" disabled={busy} type="submit">
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
            <Link className="navlink" to="/register">
              New here? Create an account
            </Link>
          </div>
        </form>
        {error && <div className="error">{error}</div>}
      </div>
    </div>
  )
}
