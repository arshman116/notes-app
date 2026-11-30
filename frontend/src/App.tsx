import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell, AppSkeleton } from './components/AppShell'
import { GuestRoute, ProtectedRoute } from './components/AuthRoutes'
import { AuthPage } from './pages/AuthPage'
import { Dashboard } from './pages/Dashboard'

// TipTap and the read-only renderer are only needed on their pages.
const NoteEditorPage = lazy(() =>
  import('./pages/NoteEditorPage').then((module) => ({ default: module.NoteEditorPage })),
)
const SharedNotePage = lazy(() =>
  import('./pages/SharedNotePage').then((module) => ({ default: module.SharedNotePage })),
)
const CalendarPage = lazy(() =>
  import('./pages/CalendarPage').then((module) => ({ default: module.CalendarPage })),
)
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })),
)
const NoteTypesPage = lazy(() =>
  import('./pages/NoteTypesPage').then((module) => ({ default: module.NoteTypesPage })),
)

export default function App() {
  return (
    <Suspense fallback={<AppSkeleton />}>
      <Routes>
        <Route
          path="/login"
          element={
            <GuestRoute>
              <AuthPage mode="login" />
            </GuestRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestRoute>
              <AuthPage mode="register" />
            </GuestRoute>
          }
        />
        <Route path="/shared/:token" element={<SharedNotePage />} />
        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/recent" element={<Dashboard />} />
          <Route path="/favourites" element={<Dashboard />} />
          <Route path="/pinned" element={<Dashboard />} />
          <Route path="/archived" element={<Dashboard />} />
          <Route path="/reminders" element={<Dashboard />} />
          <Route path="/types" element={<NoteTypesPage />} />
          <Route path="/types/:type" element={<Dashboard />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notes/new" element={<NoteEditorPage />} />
          <Route path="/notes/:id" element={<NoteEditorPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
