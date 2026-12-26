
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'

import logo from '../assets/logo.png'

const NavbarContent = () => {
  const [isOpen, setIsOpen] = useState(false)

  const closeMenu = () => {
    setIsOpen(false)
  }

  const scrollToTop = () => {
    closeMenu()
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  }

  useEffect(() => {
    if (!isOpen) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeMenu()
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <nav className="navbar">
      <div className="logo">
        <Link to="/" onClick={scrollToTop}>
          <img
            src={logo}
            alt="YungMora Logo"
            style={{
              height: '55px',
              width: 'auto',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid #ff00aa',
            }}
          />
        </Link>
      </div>

      <ul
        id="primary-navigation"
        className={`nav-links ${isOpen ? 'active' : ''}`}
      >
        <li>
          <NavLink
            to="/"
            onClick={scrollToTop}
            end
          >
            Home
          </NavLink>
        </li>

        <li>
          <NavLink to="/music" onClick={closeMenu}>
            Music
          </NavLink>
        </li>

        <li>
          <NavLink to="/portfolio" onClick={closeMenu}>
            Portfolio
          </NavLink>
        </li>

        <li>
          <NavLink to="/store" onClick={closeMenu}>
            Digital Store
          </NavLink>
        </li>

        <li>
          <NavLink to="/behind-the-scenes" onClick={closeMenu}>
            Behind the Scenes
          </NavLink>
        </li>

        <li>
          <NavLink to="/contact" onClick={closeMenu}>
            Contact
          </NavLink>
        </li>
      </ul>

      <button
        type="button"
        className="menu-toggle"
        onClick={() => setIsOpen((current) => !current)}
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={isOpen}
        aria-controls="primary-navigation"
      >
        <span aria-hidden="true">{isOpen ? '×' : '☰'}</span>
      </button>
    </nav>
  )
}

const Navbar = () => {
  const location = useLocation()
  return <NavbarContent key={location.key} />
}

export default Navbar
