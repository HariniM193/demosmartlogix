import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import { homeRouteForRole, allowedRoutesForRole } from './utils/roleRoutes'
import LoginPage from './pages/LoginPage'
import UnauthorizedPage from './pages/UnauthorizedPage'
import AppShell from './pages/dashboard/AppShell'
import LogisticsManagerConsole from './pages/dashboard/LogisticsManagerConsole'
import DispatcherPlannerDashboard from './pages/dashboard/DispatcherPlannerDashboard'
import DriverMobileView from './pages/dashboard/DriverMobileView'
import MerchantPortal from './pages/dashboard/MerchantPortal'
import WelcomePage from './pages/dashboard/WelcomePage'
import CarrierPortal from './pages/dashboard/CarrierPortal'
import FinanceDashboard from './pages/dashboard/FinanceDashboard'
import ReportingPortal from './pages/dashboard/ReportingPortal'
import AdminPanel from './pages/dashboard/AdminPanel'
import FleetManagementPage from './pages/dashboard/FleetManagementPage'
import CustomerDashboard from './pages/dashboard/CustomerDashboard'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

/**
 * RoleGuard — enforces ROLE_ALLOWED at the URL level.
 * If the current path is not permitted for the user's role, they are
 * redirected to their role's home page instead of seeing the page at all.
 * ADMIN / SUPER_ADMIN (allowed === null) are unrestricted.
 */
function RoleGuard({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const allowed = allowedRoutesForRole(user?.role)

  // Unrestricted roles (ADMIN, SUPER_ADMIN)
  if (allowed === null) return <>{children}</>

  // Index route — RoleHome handles the redirect, let it through
  if (pathname === '/') return <>{children}</>

  // Check whether any allowed prefix matches the current path
  const permitted = allowed.some(
    (r) => pathname === r || pathname.startsWith(r + '/')
  )

  if (!permitted) {
    return <Navigate to={homeRouteForRole(user?.role)} replace />
  }

  return <>{children}</>
}

// Sends each role straight to the first page they can actually use
function RoleHome() {
  const { user } = useAuth()
  return <Navigate to={homeRouteForRole(user?.role)} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <RoleGuard>
                  <AppShell />
                </RoleGuard>
              </ProtectedRoute>
            }
          >
            <Route index element={<RoleHome />} />
            <Route path="logistics"  element={<LogisticsManagerConsole />} />
            <Route path="dispatcher" element={<DispatcherPlannerDashboard />} />
            <Route path="driver"     element={<DriverMobileView />} />
            <Route path="merchant"   element={<MerchantPortal />} />
            <Route path="carrier"    element={<CarrierPortal />} />
            <Route path="finance"    element={<FinanceDashboard />} />
            <Route path="reporting"  element={<ReportingPortal />} />
            <Route path="admin"      element={<AdminPanel />} />
            <Route path="fleet"      element={<FleetManagementPage />} />
          </Route>
          <Route
            path="/welcome"
            element={
              <ProtectedRoute>
                <RoleGuard>
                  <WelcomePage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer"
            element={
              <ProtectedRoute>
                <RoleGuard>
                  <CustomerDashboard />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
