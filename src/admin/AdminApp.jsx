import { Navigate, Route, Routes } from 'react-router-dom'
import '../styles/admin.css'
import { AdminProvider, useAdmin } from './AdminContext'
import AdminLayout from './AdminLayout'
import AdminLoginPage from './pages/AdminLoginPage'
import DashboardPage from './pages/DashboardPage'
import AppointmentsPage from './pages/AppointmentsPage'
import CalendarPage from './pages/CalendarPage'
import EnquiriesPage from './pages/EnquiriesPage'
import CustomersPage from './pages/CustomersPage'
import NotificationsPage from './pages/NotificationsPage'
import ProductsPage from './pages/ProductsPage'
import CollectionsPage from './pages/CollectionsPage'
import MediaPage from './pages/MediaPage'
import ContentPage from './pages/ContentPage'
import AvailabilityPage from './pages/AvailabilityPage'
import AnalyticsPage from './pages/AnalyticsPage'
import SettingsPage from './pages/SettingsPage'
import UsersPage from './pages/UsersPage'
import AuditLogsPage from './pages/AuditLogsPage'

function Protected({ perm, children }) {
  const { user, loading, can } = useAdmin()
  if (loading) {
    return <div className="adm-login-page"><div className="adm-card">Verifying session…</div></div>
  }
  if (!user) {
    return <Navigate to="/admin/login" replace />
  }
  if (perm && !can(perm)) {
    return (
      <AdminLayout>
        <div className="adm-alert adm-alert--error" role="alert">
          You do not have permission to view this section ({perm}). Contact a Studio Owner if you need access.
        </div>
      </AdminLayout>
    )
  }
  return <AdminLayout>{children}</AdminLayout>
}

function AdminRoutes() {
  return (
    <Routes>
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/dashboard" element={<Protected perm="dashboard:read"><DashboardPage /></Protected>} />
      <Route path="/admin/appointments" element={<Protected perm="appointments:read"><AppointmentsPage /></Protected>} />
      <Route path="/admin/appointments/calendar" element={<Protected perm="appointments:read"><CalendarPage /></Protected>} />
      <Route path="/admin/enquiries" element={<Protected perm="enquiries:read"><EnquiriesPage /></Protected>} />
      <Route path="/admin/customers" element={<Protected perm="customers:read"><CustomersPage /></Protected>} />
      <Route path="/admin/notifications" element={<Protected perm="notifications:read"><NotificationsPage /></Protected>} />
      <Route path="/admin/products" element={<Protected perm="products:read"><ProductsPage /></Protected>} />
      <Route path="/admin/collections" element={<Protected perm="collections:read"><CollectionsPage /></Protected>} />
      <Route path="/admin/media" element={<Protected perm="media:read"><MediaPage /></Protected>} />
      <Route path="/admin/content" element={<Protected perm="content:read"><ContentPage /></Protected>} />
      <Route path="/admin/availability" element={<Protected perm="availability:read"><AvailabilityPage /></Protected>} />
      <Route path="/admin/analytics" element={<Protected perm="analytics:read"><AnalyticsPage /></Protected>} />
      <Route path="/admin/settings" element={<Protected perm="settings:read"><SettingsPage /></Protected>} />
      <Route path="/admin/users" element={<Protected perm="users:read"><UsersPage /></Protected>} />
      <Route path="/admin/audit-logs" element={<Protected perm="audit:read"><AuditLogsPage /></Protected>} />
      <Route path="/admin/*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  )
}

export default function AdminApp() {
  return (
    <AdminProvider>
      <AdminRoutes />
    </AdminProvider>
  )
}
