import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import './index.css'

// Each page is its own chunk: the product page does not download the console, and the reverse.
const Shell = lazy(() => import('./components/Shell').then((m) => ({ default: m.Shell })))
const Landing = lazy(() => import('./pages/Landing').then((m) => ({ default: m.Landing })))
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })))
const NewAudit = lazy(() => import('./pages/NewAudit').then((m) => ({ default: m.NewAudit })))
const Audits = lazy(() => import('./pages/Audits').then((m) => ({ default: m.Audits })))
const Audit = lazy(() => import('./pages/Audit').then((m) => ({ default: m.Audit })))
const Model = lazy(() => import('./pages/Model').then((m) => ({ default: m.Model })))

/** Shown for the instant a page chunk takes to arrive. */
function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-[40vh] items-center justify-center">
      <span className="h-1 w-24 overflow-hidden rounded-full bg-hairline">
        <span className="block h-1 w-1/2 animate-pulse rounded-full bg-accent" />
      </span>
    </div>
  )
}

const page = (el: React.ReactNode) => <Suspense fallback={<Loading />}>{el}</Suspense>

// The theme is set in index.html before the first paint: the saved choice, else the system setting.

/** Old links (/audit/:id) from reports and earlier versions. */
function OldAudit() {
  const { id } = useParams()
  return <Navigate to={`/app/audit/${id}`} replace />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route index element={page(<Landing />)} />
        <Route path="audit/:id" element={<OldAudit />} />
        <Route path="history" element={<Navigate to="/app/audits" replace />} />
        <Route path="model" element={<Navigate to="/app/model" replace />} />
        <Route path="app" element={page(<Shell />)}>
          <Route index element={page(<Dashboard />)} />
          <Route path="new" element={page(<NewAudit />)} />
          <Route path="audits" element={page(<Audits />)} />
          <Route path="review" element={page(<Audits review />)} />
          <Route path="audit/:id" element={page(<Audit />)} />
          <Route path="model" element={page(<Model />)} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
