import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { ProtectedRoute } from './components/routing/ProtectedRoute'
import { AdminPage } from './pages/AdminPage'
import { AuthPage } from './pages/AuthPage'
import { ConferencesPage } from './pages/ConferencesPage'
import { DashboardPage } from './pages/DashboardPage'
import { DecisionsPage } from './pages/DecisionsPage'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ParticipantFeedbackPage } from './pages/ParticipantFeedbackPage'
import { RegistrationsPage } from './pages/RegistrationsPage'
import { ReportsPage } from './pages/ReportsPage'
import { ReviewsPage } from './pages/ReviewsPage'
import { SubmissionsPage } from './pages/SubmissionsPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/auth" replace />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route
          path="conferences"
          element={
            <ProtectedRoute allowedRoles={['admin', 'organizer']}>
              <ConferencesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="submissions"
          element={
            <ProtectedRoute allowedRoles={['admin', 'organizer', 'author']}>
              <SubmissionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="reviews"
          element={
            <ProtectedRoute allowedRoles={['admin', 'organizer', 'reviewer']}>
              <ReviewsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="decisions"
          element={
            <ProtectedRoute allowedRoles={['admin', 'organizer']}>
              <DecisionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="reports"
          element={
            <ProtectedRoute allowedRoles={['admin', 'organizer']}>
              <ReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="participant-feedback"
          element={
            <ProtectedRoute allowedRoles={['admin', 'organizer']}>
              <ParticipantFeedbackPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="registrations"
          element={
            <ProtectedRoute allowedRoles={['speaker', 'attendee']}>
              <RegistrationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminPage />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
