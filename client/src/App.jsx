import { useState } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './layouts/AdminLayout';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';

function HomePage() {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand">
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
            <Link to="/" className="nav-link active" onClick={() => setNavOpen(false)}>Home</Link>
            <a href="#services" className="nav-link" onClick={() => setNavOpen(false)}>Services</a>
            <Link to="/admin/login" className="nav-link" onClick={() => setNavOpen(false)}>Admin Login</Link>
            <a href="#contact" className="btn btn-primary" onClick={() => setNavOpen(false)}>Get a Quote</a>
          </nav>
        </div>
      </header>

      <main>
        <section id="home" className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <span className="eyebrow">IT Service &amp; Engineering Studio</span>
              <h1>We build web, mobile &amp; custom software that scales.</h1>
              <p className="hero-lead">
                End-to-end engineering for ambitious teams—from web platforms and mobile apps to
                structured technical hiring.
              </p>
              <div className="hero-actions">
                <Link to="/admin/login" className="btn btn-primary">Open Admin Login</Link>
                <a href="#services" className="btn btn-secondary">View Services</a>
              </div>
            </div>

            <div className="card hero-preview">
              <div className="preview-top">
                <span className="badge badge-blue">Screening Session</span>
                <span className="timer-display">45:00</span>
              </div>
              <h2>25-MCQ Technical Assessment</h2>
              <p className="muted">
                Single-question view with instant 1–25 palette tracking and 9:00 AM – 5:00 PM slot booking.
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

        <section id="services" className="section">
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
      </main>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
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