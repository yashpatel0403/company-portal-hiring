import { useState } from 'react';
import { BrowserRouter, Link, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './layouts/AdminLayout';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';

function PublicLayout() {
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
            <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setNavOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/services" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setNavOpen(false)}>
              Services
            </NavLink>
            <NavLink to="/portfolio" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setNavOpen(false)}>
              Portfolio
            </NavLink>
            <NavLink to="/about" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setNavOpen(false)}>
              About Us
            </NavLink>
            <NavLink to="/hiring" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setNavOpen(false)}>
              Hiring
            </NavLink>
            <Link to="/contact" className="btn btn-primary" onClick={() => setNavOpen(false)}>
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

function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">IT Service &amp; Engineering Studio</span>
            <h1>We build web, mobile &amp; custom software that scales.</h1>
            <p className="hero-lead">
              End-to-end engineering for ambitious teams—from web platforms and mobile apps to
              structured technical hiring.
            </p>
            <div className="hero-actions">
              <Link to="/contact" className="btn btn-primary">Start a Project</Link>
              <Link to="/hiring" className="btn btn-secondary">Explore Open Roles</Link>
            </div>
          </div>

          <div className="card hero-preview">
            <div className="preview-top">
              <span className="badge badge-blue">Screening Session</span>
              <span className="timer-display">45:00</span>
            </div>
            <h2>25-MCQ Technical Assessment</h2>
            <p className="muted">
              Single-question focus view with instant 1–25 palette tracking and 9:00 AM – 5:00 PM slot booking.
            </p>
            <div className="palette-demo" aria-hidden="true">
              <span className="q-pill is-answered">1</span>
              <span className="q-pill is-answered">2</span>
              <span className="q-pill is-visited">3</span>
              <span className="q-pill is-active">4</span>
              <span className="q-pill">5</span>
              <span className="q-pill">6</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Core Capabilities</span>
            <h2>Services tailored to real business outcomes</h2>
          </div>

          <div className="cards-grid">
            <article className="card service-card">
              <h3>Web Applications</h3>
              <p>Fast, responsive full-stack platforms, customer portals, and admin dashboards.</p>
              <div className="tags">
                <span>React</span>
                <span>Node.js</span>
                <span>MongoDB</span>
              </div>
            </article>

            <article className="card service-card">
              <h3>Mobile &amp; Cross-Platform</h3>
              <p>Smooth, reliable mobile experiences engineered for performance and clarity.</p>
              <div className="tags">
                <span>React Native</span>
                <span>REST / GraphQL</span>
                <span>Cloud APIs</span>
              </div>
            </article>

            <article className="card service-card">
              <h3>AI &amp; Workflow Automation</h3>
              <p>Structured MCQ assessments, calendar invites, and automated notifications.</p>
              <div className="tags">
                <span>Gemini API</span>
                <span>Proctoring</span>
                <span>.ics Invites</span>
              </div>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}

function PagePlaceholder({ title, subtitle }) {
  return (
    <section className="section">
      <div className="container">
        <div className="card">
          <span className="eyebrow">Public Portal</span>
          <h2>{title}</h2>
          <p className="muted">{subtitle}</p>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/services" element={<PagePlaceholder title="Services" subtitle="Web Development, Mobile Apps, UI/UX Design, Cloud & DevOps, and AI Solutions." />} />
          <Route path="/portfolio" element={<PagePlaceholder title="Portfolio & Case Studies" subtitle="Filterable gallery of delivered client projects and case studies." />} />
          <Route path="/about" element={<PagePlaceholder title="About Us" subtitle="Our engineering culture, mission, and delivery workflow." />} />
          <Route path="/hiring" element={<PagePlaceholder title="Hiring & Assessments" subtitle="Open positions, 1-hour interview slots (9:00 AM – 5:00 PM), and 25-MCQ screening." />} />
          <Route path="/contact" element={<PagePlaceholder title="Contact / Get a Quote" subtitle="Submit your project requirements to request an estimate." />} />
        </Route>

        <Route path="/admin/login" element={<AdminLogin />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}