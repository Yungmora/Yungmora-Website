
import { NavLink } from 'react-router-dom'

const menuItems = [
  { label: 'Dashboard', path: '/admin' },
  { label: 'Music Manager', path: '/admin/music' },
  { label: 'Portfolio Manager', path: '/admin/portfolio' },
  { label: 'Media Manager', path: '/admin/media' },
  { label: 'Services Manager', path: '/admin/services' },
  { label: 'Homepage Manager', path: '/admin/homepage' },
  { label: 'Feedback & Enquiries', path: '/admin/feedback' },
]

function AdminSidebar() {
  return (
    <aside className="admin-sidebar">
      <h2>YUNG MORA</h2>
      <p>Content Management</p>

      <nav>
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/admin'}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}

export default AdminSidebar
