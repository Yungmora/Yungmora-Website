
import { useEffect, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import { useAuth } from '../context/AuthContext'
import '../styles/admin.css'

function AdminLayout() {
  const { signOut, user } = useAuth()
  const navigate = useNavigate()

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('yungmora-admin-theme') || 'light'
  })

  useEffect(() => {
    localStorage.setItem('yungmora-admin-theme', theme)
  }, [theme])

  function toggleTheme() {
    setTheme((currentTheme) =>
      currentTheme === 'light' ? 'dark' : 'light'
    )
  }

  async function handleLogout() {
    const { error } = await signOut()

    if (error) {
      alert('Unable to sign out. Please try again.')
      return
    }

    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="admin-layout" data-theme={theme}>
      <AdminSidebar />

      <div className="admin-main">
        <header className="admin-topbar">
          <span>Website Administration</span>

          <div className="admin-user">
            <button
              type="button"
              className="admin-theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode'}
            </button>

            <span>{user?.email}</span>

            <button onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <section className="admin-content">
          <Outlet />
        </section>
      </div>
    </div>
  )
}

export default AdminLayout
