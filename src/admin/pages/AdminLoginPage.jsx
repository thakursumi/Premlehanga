import { useState } from 'react'
import { Lock } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAdmin } from '../AdminContext'

export default function AdminLoginPage() {
  const { user, loading, authError, login } = useAdmin()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) {
    return <Navigate to="/admin/dashboard" replace />
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    setSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate('/admin/dashboard', { replace: true })
    } catch (err) {
      setError(err.message || 'Sign in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="adm-login-page">
      <div className="adm-login-card">
        <div className="adm-login-brand">
          <img src="/assets/brand/prem-logo.svg" alt="" />
          <div>
            <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 20, letterSpacing: '0.12em', color: 'var(--palette-burgundy)' }}>
              PREM LEHANGA
            </strong>
            <div style={{ fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--palette-champagne-ink)' }}>
              Studio Admin Console
            </div>
          </div>
        </div>

        <div>
          <h1>Welcome back.</h1>
          <p>Sign in with your provisioned studio account to manage appointments, catalogue, and content.</p>
        </div>

        {authError && (
          <div className="adm-alert adm-alert--info" role="alert">
            {authError}
          </div>
        )}

        {error && (
          <div className="adm-alert adm-alert--error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }} noValidate>
          <label className="adm-field">
            <span>Email address</span>
            <input
              className="adm-input"
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@example.com"
              required
            />
          </label>

          <label className="adm-field">
            <span>Password</span>
            <input
              className="adm-input"
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </label>

          <button className="adm-btn adm-btn--primary" type="submit" disabled={submitting} style={{ minHeight: 44 }}>
            <Lock size={15} aria-hidden="true" />
            {submitting ? 'Signing in…' : 'Sign in to Admin'}
          </button>
        </form>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--palette-muted)' }}>
          <Link to="/" style={{ color: 'var(--palette-burgundy)' }}>← Return to storefront</Link>
          <span>HttpOnly session</span>
        </div>
      </div>
    </div>
  )
}
