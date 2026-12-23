
import { NavLink } from 'react-router-dom'

const menuItems = [
  {
    label: 'Dashboard',
    path: '/admin',
    icon: 'dashboard',
    group: 'Overview',
  },
  {
    label: 'Music Manager',
    path: '/admin/music',
    icon: 'music',
    group: 'Management',
  },
  {
    label: 'Store Manager',
    path: '/admin/store',
    icon: 'shopping-bag',
    group: 'Management',
  },
  {
    label: 'Store Pricing',
    path: '/admin/store-pricing',
    icon: 'pricing',
    group: 'Management',
  },
  {
    label: 'Product Files',
    path: '/admin/store-files',
    icon: 'files',
    group: 'Management',
  },
  {
    label: 'Portfolio Manager',
    path: '/admin/portfolio',
    icon: 'portfolio',
    group: 'Management',
  },
  {
    label: 'Media Manager',
    path: '/admin/media',
    icon: 'media',
    group: 'Management',
  },
  {
    label: 'Services Manager',
    path: '/admin/services',
    icon: 'services',
    group: 'Management',
  },
  {
    label: 'Homepage Manager',
    path: '/admin/homepage',
    icon: 'home',
    group: 'Management',
  },
  {
    label: 'Feedback & Enquiries',
    path: '/admin/feedback',
    icon: 'feedback',
    group: 'Communication',
  },
]

function SidebarIcon({ name }) {
  const common = {
    width: 19,
    height: 19,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }

  switch (name) {
    case 'dashboard':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="5" rx="1.5" />
          <rect x="13" y="10" width="8" height="11" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
        </svg>
      )

    case 'music':
      return (
        <svg {...common}>
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      )

    case 'portfolio':
      return (
        <svg {...common}>
          <rect x="3" y="7" width="18" height="14" rx="2" />
          <path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2" />
        </svg>
      )

    case 'media':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
      )

    case 'shopping-bag':
      return (
        <svg {...common}>
          <path d="M6 7h12l1 14H5L6 7z" />
          <path d="M9 7a3 3 0 0 1 6 0" />
        </svg>
      )

    case 'pricing':
      return (
        <svg {...common}>
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      )

    case 'files':
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M8 13h8M8 17h8" />
        </svg>
      )

    case 'services':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v10M7 12h10" />
        </svg>
      )

    case 'home':
      return (
        <svg {...common}>
          <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z" />
        </svg>
      )

    case 'feedback':
      return (
        <svg {...common}>
          <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
        </svg>
      )

    default:
      return null
  }
}

function AdminSidebar() {
  const groups = ['Overview', 'Management', 'Communication']

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-brand">
        <div className="admin-brand-mark">YM</div>

        <div>
          <h2>YUNG MORA</h2>
          <p>Content Management</p>
        </div>
      </div>

      <nav className="admin-sidebar-nav" aria-label="Admin navigation">
        {groups.map((group) => {
          const items = menuItems.filter((item) => item.group === group)

          return (
            <div className="admin-nav-group" key={group}>
              <p className="admin-nav-heading">{group}</p>

              {items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/admin'}
                  className={({ isActive }) =>
                    `admin-nav-link${isActive ? ' active' : ''}`
                  }
                >
                  <SidebarIcon name={item.icon} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          )
        })}
      </nav>

      <div className="admin-sidebar-footer">
        <span className="admin-sidebar-status-dot" />
        <span>CMS Workspace</span>
      </div>
    </aside>
  )
}

export default AdminSidebar
