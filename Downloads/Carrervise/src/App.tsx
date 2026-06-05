import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import ApplicationTracker from './pages/ApplicationTracker'
import CoverLetterGenerator from './pages/CoverLetterGenerator'
import Dashboard from './pages/Dashboard'
import JobSearch from './pages/JobSearch'
import Landing from './pages/Landing'
import ResumeBuilder from './pages/ResumeBuilder'
import Settings from './pages/Settings'
import Onboarding from './pages/Onboarding'
import LinkedInOptimizer from './pages/LinkedInOptimizer'
import InterviewPrep from './pages/InterviewPrep'
import ResumeScore from './pages/ResumeScore'

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex min-h-screen items-center justify-center text-primary">Loading Careervise...</div>
  if (!user) return <Navigate to="/" replace />
  return <>{children}</>
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="onboarding" element={<Onboarding />} />
            <Route path="resume" element={<ResumeBuilder />} />
            <Route path="jobs" element={<JobSearch />} />
            <Route path="tracker" element={<ApplicationTracker />} />
            <Route path="cover-letter" element={<CoverLetterGenerator />} />
            <Route path="linkedin" element={<LinkedInOptimizer />} />
            <Route path="interview" element={<InterviewPrep />} />
            <Route path="resume-score" element={<ResumeScore />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
