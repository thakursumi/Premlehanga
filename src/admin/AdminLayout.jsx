import { useState } from 'react'
import {
  BarChart3,
  Calendar,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ROLE_LABELS, useAdmin } from './AdminContext'

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard:read' },
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3, perm: 'analytics:read' },
    ],
  },
  {
    label: 'Studio Operations',
    items: [
      { to: '/admin/appointments', label: 'Appointments', icon: CalendarClock, perm: 'appointments:read', end: true },
      { to: '/admin/appointments/calendar', label: 'Calendar', icon: Calendar, perm: 'appointments:read' },
      { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox, perm: 'enquiries:read' },
      { to: '/admin/customers', label: 'Customers', icon: Users, perm: 'customers:read' },
      { to: '/admin/notifications', label: 'Notifications', icon: MessageSquare, perm: 'notifications:read' },
      { to: '/admin/availability', label: 'Availability', icon: CalendarClock, perm: 'availability:read' },
    ],
  },
  {
    label: 'Catalogue & Site',
    items: [
      { to: '/admin/products', label: 'Products', icon: ShoppingBag, perm: 'products:read' },
      { to: '/admin/collections', label: 'Collections', icon: FolderKanban, perm: 'collections:read' },
      { to: '/admin/media', label: 'Media Library', icon: ImageIcon, perm: 'media:read' },
      { to: '/admin/content', label: 'Site Content', icon: FileText, perm: 'content:read' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { to: '/admin/settings', label: 'Settings', icon: Settings, perm: 'settings:read' },
      { to: '/admin/users', label: 'Staff & Roles', icon: Users, perm: 'users:read' },
      { to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldCheck, perm: 'audit:read' },
    ],
  },
]

const PAGE_LABELS = {
  '/admin/dashboard': 'Dashboard',
  '/admin/appointments': 'Appointments',
  '/admin/appointments/calendar': 'Calendar',
  '/admin/enquiries': 'Enquiries',
  '/admin/customers': 'Customers',
  '/admin/notifications': 'Notifications',
  '/admin/products': 'Products',
  '/admin/collections': 'Collections',
  '/admin/media': 'Media Library',
  '/admin/content': 'Site Content',
  '/admin/availability': 'Availability',
  '/admin/analytics': 'Analytics',
  '/admin/settings': 'Settings',
  '/admin/users': 'Staff & Roles',
  '/admin/audit-logs': 'Audit Logs',
}

export default function AdminLayout({ children }) {
  const { user, can, logout, toasts, dismissToast } = useAdmin()
  const location = useLocation()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const currentLabel = PAGE_LABELS[location.pathname] || 'Admin'

  async function handleLogout() {
    await logout()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className={`adm-shell${collapsed ? ' adm-shell--collapsed' : ''}${mobileOpen ? ' adm-shell--mobile-open' : ''}`}>
      <div className="adm-sidebar-backdrop" onClick={() => setMobileOpen(false)} aria-hidden="true" />
      <aside className="adm-sidebar" aria-label="Admin navigation">
        <Link to="/admin/dashboard" className="adm-sidebar__brand" onClick={() => setMobileOpen(false)}>
          <img src="/assets/brand/prem-logo.svg" alt="" />
          <div className="adm-sidebar__brand-text">
            <strong>PREM</strong>
            <small>Studio Admin</small>
          </div>
        </Link>

        <nav>
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => can(item.perm))
            if (!visibleItems.length) return null
            return (
              <div key={group.label} className="adm-nav-group">
                <div className="adm-nav-group__label">{group.label}</div>
                {visibleItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) => `adm-nav-link${isActive ? ' is-active' : ''}`}
                    >
                      <Icon size={17} aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                })}
              </div>
            )
          })}
        </nav>

        <div className="adm-sidebar__footer">
          <Link to="/" className="adm-nav-link" onClick={() => setMobileOpen(false)}>
            <ExternalLink size={16} aria-hidden="true" />
            <span>View storefront</span>
          </Link>
          <button type="button" className="adm-collapse-btn" onClick={() => setCollapsed((c) => !c)}>
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            <span>Collapse</span>
          </button>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar__left">
            <button
              type="button"
              className="adm-mobile-menu-btn"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="adm-topbar__breadcrumb">
              <span>Admin</span>
              <span aria-hidden="true">/</span>
              <strong>{currentLabel}</strong>
            </div>
          </div>

          <div className="adm-topbar__right">
            {user && (
              <div className="adm-user-chip">
                <span className="adm-user-chip__name">{user.name}</span>
                <span className="adm-user-chip__role">{ROLE_LABELS[user.role] || user.role}</span>
              </div>
            )}
            <button type="button" className="adm-btn adm-btn--secondary adm-btn--sm" onClick={handleLogout}>
              <LogOut size={14} aria-hidden="true" /> Sign out
            </button>
          </div>
        </header>

        <main className="adm-content" id="admin-main">{children}</main>
      </div>

      {toasts.length > 0 && (
        <div className="adm-toasts" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`adm-toast${t.type === 'error' ? ' adm-toast--error' : ''}`}>
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                style={{ background: 'none', border: 0, color: 'inherit', cursor: 'pointer', padding: 0 }}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
