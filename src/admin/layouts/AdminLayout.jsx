
import { Outlet, useNavigate } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import { useAuth } from '../context/AuthContext'
import '../styles/admin.css'

function AdminLayout() {
  const { signOut, user } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    const { error } = await signOut()

    if (error) {
      alert('Unable to sign out. Please try again.')
      return
    }

    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="admin-layout">
      <AdminSidebar />

      <div className="admin-main">
        <header className="admin-topbar">
          <span>Website Administration</span>

          <div className="admin-user">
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
