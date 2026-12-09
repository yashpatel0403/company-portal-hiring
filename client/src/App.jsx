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

        {/* Protected Admin Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminDashboard initialTab="overview" />} />
          <Route path="/admin/services" element={<AdminDashboard initialTab="services" />} />
          <Route path="/admin/portfolio" element={<AdminDashboard initialTab="portfolio" />} />
          <Route path="/admin/jobs" element={<AdminDashboard initialTab="jobs" />} />
          <Route path="/admin/candidates" element={<AdminDashboard initialTab="candidates" />} />
          <Route path="/admin/inquiries" element={<AdminDashboard initialTab="inquiries" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}