import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';

export default function PublicLayout() {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" onClick={() => setNavOpen(false)}>
            <span className="brand-mark" aria-hidden="true">N</span>
            <span className="brand-name">NovaStack<span>.</span></span>
          </Link>

          <button
            type="button"
            className="nav-burger"
            aria-label="Toggle navigation"
            aria-expanded={navOpen}
            onClick={() => setNavOpen((prev) => !prev)}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>

          <nav className={`site-nav ${navOpen ? 'is-open' : ''}`} aria-label="Primary Navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setNavOpen(false)}
            >
              Home
            </NavLink>
            <NavLink
              to="/services"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setNavOpen(false)}
            >
              Services
            </NavLink>
            <NavLink
              to="/portfolio"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setNavOpen(false)}
            >
              Portfolio
            </NavLink>
            <NavLink
              to="/about"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setNavOpen(false)}
            >
              About Us
            </NavLink>
            <NavLink
              to="/hiring"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setNavOpen(false)}
            >
              Hiring
            </NavLink>
            <Link
              to="/contact"
              className="btn btn-primary"
              onClick={() => setNavOpen(false)}
            >
              Get a Quote
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <p>&copy; 2026 NovaStack Solutions. All rights reserved.</p>
          <div className="footer-links">
            <Link to="/services">Services</Link>
            <Link to="/portfolio">Portfolio</Link>
            <Link to="/about">About Us</Link>
            <Link to="/hiring">Hiring</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/admin/login">Admin</Link>
          </div>
        </div>
      </footer>
    </>
  );
}