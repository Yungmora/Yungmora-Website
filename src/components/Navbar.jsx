
import { Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';

import logo from "../assets/logo.png";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  // Close the mobile menu whenever the page changes.
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const closeMenu = () => {
    setIsOpen(false);
  };

  const scrollToTop = () => {
    closeMenu();
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  };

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
              border: '2px solid #ff00aa'
            }}
          />
        </Link>
      </div>

      <ul className={`nav-links ${isOpen ? 'active' : ''}`}>
        <li>
          <Link
            to="/"
            onClick={scrollToTop}
            className={location.pathname === '/' ? 'active' : ''}
          >
            Home
          </Link>
        </li>

        <li>
          <Link
            to="/music"
            onClick={closeMenu}
            className={location.pathname === '/music' ? 'active' : ''}
          >
            Music
          </Link>
        </li>

        <li>
          <Link
            to="/portfolio"
            onClick={closeMenu}
            className={location.pathname === '/portfolio' ? 'active' : ''}
          >
            Portfolio
          </Link>
        </li>

        <li>
          <Link
            to="/behind-the-scenes"
            onClick={closeMenu}
            className={location.pathname === '/behind-the-scenes' ? 'active' : ''}
          >
            Behind the Scenes
          </Link>
        </li>

        <li>
          <Link
            to="/contact"
            onClick={closeMenu}
            className={location.pathname === '/contact' ? 'active' : ''}
          >
            Contact
          </Link>
        </li>
      </ul>

      <button
        type="button"
        className="menu-toggle"
        onClick={() => setIsOpen((current) => !current)}
        aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={isOpen}
      >
        ☰
      </button>
    </nav>
  );
};

export default Navbar;
