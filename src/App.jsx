
import {
  HashRouter as Router,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom'

import { useEffect } from 'react'

import Navbar from './components/Navbar'
import Footer from './components/Footer'

import Home from './pages/Home'
import Music from './pages/Music'
import Portfolio from './pages/portfolio'
import Contact from './pages/Contact'
import FormPage from './pages/FormPage'
import BehindTheScenes from './pages/BehindTheScenes'

import { AuthProvider } from './admin/context/AuthContext'
import ProtectedRoute from './admin/components/ProtectedRoute'
import AdminLayout from './admin/layouts/AdminLayout'
import Dashboard from './admin/pages/Dashboard'
import Login from './admin/pages/Login'
import ManagementPage from './admin/pages/ManagementPage'
import MusicManager from './admin/pages/MusicManager'

const ScrollToTop = () => {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    })
  }, [pathname])

  return null
}

function AppContent() {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')

  return (
    <>
      <ScrollToTop />

      {!isAdmin && <Navbar />}

      <Routes>
        {/* Public Website */}
        <Route path="/" element={<Home />} />
        <Route path="/music" element={<Music />} />
        <Route path="/portfolio" element={<Portfolio />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/form" element={<FormPage />} />

        <Route
          path="/behind-the-scenes"
          element={<BehindTheScenes />}
        />

        {/* Administrator Login */}
        <Route path="/admin/login" element={<Login />} />

        {/* Protected CMS */}
        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />

            {/* Music Manager */}
            <Route
              path="music"
              element={<MusicManager />}
            />

            {/* Portfolio Manager */}
            <Route
              path="portfolio"
              element={
                <ManagementPage
                  title="Portfolio Manager"
                  description="Manage your projects, production credits and professional experience."
                />
              }
            />

            {/* Media Manager */}
            <Route
              path="media"
              element={
                <ManagementPage
                  title="Media Manager"
                  description="Manage your studio photos, videos and behind-the-scenes content."
                />
              }
            />

            {/* Services Manager */}
            <Route
              path="services"
              element={
                <ManagementPage
                  title="Services Manager"
                  description="Manage your recording, production, mixing and mastering services."
                />
              }
            />

            {/* Homepage Manager */}
            <Route
              path="homepage"
              element={
                <ManagementPage
                  title="Homepage Manager"
                  description="Manage your homepage content, featured sections and genre poll."
                />
              }
            />

            {/* Feedback & Enquiries */}
            <Route
              path="feedback"
              element={
                <ManagementPage
                  title="Feedback & Enquiries"
                  description="Manage client feedback, testimonials and incoming enquiries."
                />
              }
            />
          </Route>
        </Route>
      </Routes>

      {!isAdmin && <Footer />}
    </>
  )
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  )
}

export default App
