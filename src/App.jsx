
import {
  HashRouter as Router,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom'

import { useEffect, useRef } from 'react'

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
import PortfolioManager from './admin/pages/PortfolioManager'
import Login from './admin/pages/Login'
import MusicManager from './admin/pages/MusicManager'
import MediaManager from './admin/pages/MediaManager'
import ServicesManager from './admin/pages/ServicesManager'
import StoreManager from './admin/pages/StoreManager'
import StorePricingManager from './admin/pages/StorePricingManager'
import StoreProductFilesManager from './admin/pages/StoreProductFilesManager'
import HomepageManager from './admin/pages/HomepageManager'
import FeedbackManager from './admin/pages/FeedbackManager'

import { recordAnalyticsEvent } from './lib/analytics'

import StoreLogin from './pages/StoreLogin'
import StoreAccount from './pages/StoreAccount'
import StoreRegister from './pages/StoreRegister'
import Store from './pages/Store'
import StorePaymentReturn from './pages/StorePaymentReturn'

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

  const lastTrackedNavigation = useRef(null)

  useEffect(() => {
    if (isAdmin) return

    if (lastTrackedNavigation.current === location.key) return

    lastTrackedNavigation.current = location.key

    recordAnalyticsEvent({
      event_type: 'page_view',
      page_path: location.pathname,
    })
  }, [location.key, location.pathname, isAdmin])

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

        {/* Digital Store */}
        <Route path="/store" element={<Store />} />
        <Route path="/store/login" element={<StoreLogin />} />
        <Route path="/store/register" element={<StoreRegister />} />
        <Route path="/store/account" element={<StoreAccount />} />
        <Route
  path="/store/payment-return"
  element={<StorePaymentReturn />}
/>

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

            <Route path="music" element={<MusicManager />} />
            <Route path="portfolio" element={<PortfolioManager />} />
            <Route path="media" element={<MediaManager />} />
            <Route path="services" element={<ServicesManager />} />

            {/* Digital Store Management */}
            <Route path="store" element={<StoreManager />} />
            <Route path="store-pricing" element={<StorePricingManager />} />
            <Route path="store-files" element={<StoreProductFilesManager />} />

            <Route path="homepage" element={<HomepageManager />} />
            <Route path="feedback" element={<FeedbackManager />} />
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
