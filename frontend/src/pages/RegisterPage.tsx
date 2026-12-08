import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { apiRegister } from '../lib/api'
import { useAuth } from '../auth/AuthContext'

export default function RegisterPage() {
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
      const res = await apiRegister(email, password)
      setToken(res.accessToken)
      nav('/dashboard')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h2>Create account</h2>
        <p className="auth-lead">Already registered? Sign in instead — don’t create another account.</p>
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
            <div className="label">Password (min 8 chars)</div>
            <input
              className="input"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="auth-actions">
            <button className="btn primary" disabled={busy} type="submit">
              {busy ? 'Creating…' : 'Create account'}
            </button>
            <Link className="navlink" to="/login">
              Already have an account? Sign in
            </Link>
          </div>
        </form>
        {error && <div className="error">{error}</div>}
      </div>
    </div>
  )
}
