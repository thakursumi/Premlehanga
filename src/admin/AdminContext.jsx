import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { adminFetch } from './adminApi'

// Mirrors server/adminSecurity.js solely for UI visibility — backend enforces RBAC independently.
const ROLE_PERMISSIONS = {
  owner: new Set(['*']),
  studio_manager: new Set([
    'dashboard:read', 'appointments:read', 'appointments:write', 'availability:read',
    'enquiries:read', 'enquiries:write', 'customers:read', 'notifications:read',
    'notifications:write', 'products:read', 'collections:read', 'analytics:read',
    'exports:appointments',
  ]),
  catalogue_manager: new Set([
    'dashboard:read', 'products:read', 'products:write', 'collections:read',
    'collections:write', 'media:read', 'media:write', 'content:read', 'content:write',
    'analytics:read', 'exports:catalogue',
  ]),
  viewer: new Set([
    'dashboard:read', 'appointments:read', 'availability:read', 'enquiries:read',
    'notifications:read', 'products:read', 'collections:read', 'media:read', 'analytics:read',
  ]),
}

export const ROLE_LABELS = {
  owner: 'Owner',
  studio_manager: 'Studio Manager',
  catalogue_manager: 'Catalogue Manager',
  viewer: 'Viewer',
}

const AdminContext = createContext(null)

export function AdminProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')
  const [toasts, setToasts] = useState([])

  const notify = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev.slice(-3), { id, message, type }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4200)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const refreshSession = useCallback(async () => {
    try {
      const data = await adminFetch('/api/admin/auth/me')
      setUser(data.user)
      setAuthError('')
    } catch (err) {
      setUser(null)
      if (err.status === 503) setAuthError(err.message)
      else setAuthError('')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshSession()
  }, [refreshSession])

  const login = useCallback(async (email, password) => {
    const data = await adminFetch('/api/admin/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    setUser(data.user)
    setAuthError('')
    return data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await adminFetch('/api/admin/auth/logout', { method: 'POST' })
    } catch { /* ignore */ }
    setUser(null)
  }, [])

  const can = useCallback((permission) => {
    if (!user) return false
    const set = ROLE_PERMISSIONS[user.role]
    return Boolean(set && (set.has('*') || set.has(permission)))
  }, [user])

  return (
    <AdminContext.Provider
      value={{ user, loading, authError, login, logout, refreshSession, can, toasts, notify, dismissToast }}
    >
      {children}
    </AdminContext.Provider>
  )
}

export function useAdmin() {
  return useContext(AdminContext)
}
