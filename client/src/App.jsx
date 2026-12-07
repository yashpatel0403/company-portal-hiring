import { BrowserRouter, Route, Routes } from 'react-router-dom';

import PublicLayout from './layouts/PublicLayout';
import HomePage from './pages/public/HomePage';
import ServicesPage from './pages/public/ServicesPage';
import PortfolioPage from './pages/public/PortfolioPage';
import AboutPage from './pages/public/AboutPage';
import ContactPage from './pages/public/ContactPage';
import HiringPage from './pages/public/HiringPage';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';

function PagePlaceholder({ title, subtitle }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-6">
        <span className="text-xs font-semibold tracking-wider text-[#2563EB] uppercase">
          Public Portal
        </span>
        <h2 className="text-2xl font-bold text-slate-950">{title}</h2>
        <p className="text-sm text-slate-600">{subtitle}</p>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/hiring" element={<HiringPage />} />
        </Route>

        {/* Admin Login */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Protected Admin Routes (No PublicLayout) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminDashboard initialTab="overview" />} />
          <Route path="/admin/services" element={<AdminDashboard initialTab="services" />} />
          <Route path="/admin/portfolio" element={<AdminDashboard initialTab="portfolio" />} />
          <Route path="/admin/jobs" element={<AdminDashboard initialTab="jobs" />} />
          <Route path="/admin/inquiries" element={<AdminDashboard initialTab="inquiries" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}