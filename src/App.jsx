
import {
  HashRouter as Router,
  Routes,
  Route,
  Link,
  useLocation,
} from 'react-router-dom'

import { lazy, Suspense, useEffect, useRef } from 'react'

import Navbar from './components/Navbar'
import Footer from './components/Footer'

import { AuthProvider } from './admin/context/AuthContext'

import { recordAnalyticsEvent } from './lib/analytics'

const Home = lazy(() => import('./pages/Home'))
const Music = lazy(() => import('./pages/Music'))
const Portfolio = lazy(() => import('./pages/portfolio'))
const Contact = lazy(() => import('./pages/Contact'))
const FormPage = lazy(() => import('./pages/FormPage'))
const BehindTheScenes = lazy(() => import('./pages/BehindTheScenes'))
const StoreLogin = lazy(() => import('./pages/StoreLogin'))
const StoreAccount = lazy(() => import('./pages/StoreAccount'))
const StoreRegister = lazy(() => import('./pages/StoreRegister'))
const Store = lazy(() => import('./pages/Store'))
const StoreProduct = lazy(() => import('./pages/StoreProduct'))
const StorePaymentReturn = lazy(() => import('./pages/StorePaymentReturn'))
const ProtectedRoute = lazy(() => import('./admin/components/ProtectedRoute'))
const AdminLayout = lazy(() => import('./admin/layouts/AdminLayout'))
const Dashboard = lazy(() => import('./admin/pages/Dashboard'))
const PortfolioManager = lazy(() => import('./admin/pages/PortfolioManager'))
const Login = lazy(() => import('./admin/pages/Login'))
const MusicManager = lazy(() => import('./admin/pages/MusicManager'))
const MediaManager = lazy(() => import('./admin/pages/MediaManager'))
const ServicesManager = lazy(() => import('./admin/pages/ServicesManager'))
const StoreManager = lazy(() => import('./admin/pages/StoreManager'))
const StorePricingManager = lazy(() => import('./admin/pages/StorePricingManager'))
const StoreProductFilesManager = lazy(() => import('./admin/pages/StoreProductFilesManager'))
const HomepageManager = lazy(() => import('./admin/pages/HomepageManager'))
const FeedbackManager = lazy(() => import('./admin/pages/FeedbackManager'))

const pageMetadata = {
  '/': {
    title: 'Yung Mora | Music Producer & Sound Engineer',
    description:
      'Explore original music, beats, production services and the creative journey of Yung Mora.',
  },
  '/music': {
    title: 'Music | Yung Mora',
    description: 'Listen to music releases and previews from Yung Mora.',
  },
  '/portfolio': {
    title: 'Portfolio | Yung Mora',
    description:
      'Explore Yung Mora’s professional experience, projects, credits and achievements.',
  },
  '/contact': {
    title: 'Contact | Yung Mora',
    description: 'Get in touch with Yung Mora about music and production services.',
  },
  '/form': {
    title: 'Music Community Form | Yung Mora',
    description: 'Share your interests with the Yung Mora music community.',
  },
  '/behind-the-scenes': {
    title: 'Behind the Scenes | Yung Mora',
    description:
      'See the studios, projects and performances behind Yung Mora’s music.',
  },
  '/store': {
    title: 'Digital Store | Yung Mora',
    description: 'Browse instrumentals, sound kits and production packs.',
  },
  '/store/login': {
    title: 'Store Sign In | Yung Mora',
    description: 'Sign in to your Yung Mora Digital Store account.',
  },
  '/store/register': {
    title: 'Create Store Account | Yung Mora',
    description: 'Create an account for the Yung Mora Digital Store.',
  },
  '/store/account': {
    title: 'Store Account | Yung Mora',
    description: 'View your Yung Mora Digital Store account and purchases.',
  },
  '/store/payment-return': {
    title: 'Payment Status | Yung Mora',
    description: 'View the status of your Digital Store payment.',
  },
  '/admin/login': {
    title: 'Admin Sign In | Yung Mora',
    description: 'Sign in to the Yung Mora website administration area.',
  },
}

function NotFound() {
  return (
    <main className="not-found-page">
      <p className="section-label">404 · PAGE NOT FOUND</p>
      <h1>This page isn’t here.</h1>
      <p>The address may be incorrect, or the page may have moved.</p>
      <Link className="btn primary" to="/">
        Return home
      </Link>
    </main>
  )
}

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
    const metadata =
      pageMetadata[location.pathname] ||
      (location.pathname.startsWith('/store/product/')
        ? {
            title: 'Digital Store Product | Yung Mora',
            description: 'View product details in the Yung Mora Digital Store.',
          }
        : {
            title: 'Page Not Found | Yung Mora',
            description: 'The requested page could not be found.',
          })

    document.title = metadata.title

    let description = document.querySelector('meta[name="description"]')
    if (!description) {
      description = document.createElement('meta')
      description.name = 'description'
      document.head.appendChild(description)
    }
    description.content = metadata.description
  }, [location.pathname])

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

      <Suspense fallback={<div className="page-loading" role="status">Loading page…</div>}>
        <Routes>
          {/* Public Website */}
          <Route path="/" element={<Home />} />
          <Route path="/music" element={<Music />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/form" element={<FormPage />} />

          {/* Digital Store */}
          <Route path="/store" element={<Store />} />
          <Route path="/store/product/:slug" element={<StoreProduct />} />
          <Route path="/store/login" element={<StoreLogin />} />
          <Route path="/store/register" element={<StoreRegister />} />
          <Route path="/store/account" element={<StoreAccount />} />
          <Route path="/store/payment-return" element={<StorePaymentReturn />} />

          <Route path="/behind-the-scenes" element={<BehindTheScenes />} />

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
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>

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
