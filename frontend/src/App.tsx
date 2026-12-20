import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Layout from './components/layout/Layout'
import LoginPage from './components/auth/LoginPage'
import { Spinner } from './components/ui'

const DashboardPage = lazy(() => import('./components/dashboard/DashboardPage'))
const PartnersPage = lazy(() => import('./components/partners/PartnersPage'))
const StructurePage = lazy(() => import('./components/structure/StructurePage'))
const CommunitiesPage = lazy(() => import('./components/communities/CommunitiesPage'))
const ConnectionsPage = lazy(() => import('./components/connections/ConnectionsPage'))
const ConnectionDetailPage = lazy(() => import('./components/connections/ConnectionDetailPage'))
const BillingPage = lazy(() => import('./components/billing/BillingPage'))
const ExpensesPage = lazy(() => import('./components/expenses/ExpensesPage'))
const MaintenancePage = lazy(() => import('./components/maintenance/MaintenancePage'))
const AnalyticsPage = lazy(() => import('./components/reports/AnalyticsPage'))
const WaterCommitteesPage = lazy(() => import('./components/committees/WaterCommitteesPage'))
const TariffsPage = lazy(() => import('./components/tariffs/TariffsPage'))
const ReadingsPage = lazy(() => import('./components/readings/ReadingsPage'))
const UsersPage = lazy(() => import('./components/users/UsersPage'))
const SystemPage = lazy(() => import('./components/system/SystemPage'))
const FieldView = lazy(() => import('./components/field/FieldView'))
const PrintBill = lazy(() => import('./components/billing/PrintBill'))

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

function FieldOrRedirect() {
  const { user, isField } = useAuth()
  if (!user) return <Spinner />
  return isField ? <FieldView /> : <Navigate to="/" replace />
}

function AdminOrRedirect() {
  const { user, isField } = useAuth()
  if (!user) return <Spinner />
  if (isField) return <Navigate to="/field" replace />
  return <Layout />
}

export default function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
      <Route path="/login" element={<LoginPage />} />
      {/* Field view: operators and readers */}
      <Route
        path="/field"
        element={
          <ProtectedRoute>
            <FieldOrRedirect />
          </ProtectedRoute>
        }
      />
      {/* Administration: system admins and treasurers */}
      <Route
        element={
          <ProtectedRoute>
            <AdminOrRedirect />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/structure" element={<StructurePage />} />
        <Route path="/partners" element={<PartnersPage />} />
        <Route path="/water-committees" element={<WaterCommitteesPage />} />
        <Route path="/communities" element={<CommunitiesPage />} />
        <Route path="/connections" element={<ConnectionsPage />} />
        <Route path="/connections/:connectionId" element={<ConnectionDetailPage />} />
        <Route path="/readings" element={<ReadingsPage />} />
        <Route path="/tariffs" element={<TariffsPage />} />
        <Route path="/billing" element={<BillingPage />} />
        <Route path="/billing/print" element={<PrintBill />} />
        <Route path="/expenses" element={<ExpensesPage />} />
        <Route path="/maintenance" element={<MaintenancePage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/team" element={<UsersPage />} />
        <Route path="/system" element={<SystemPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
