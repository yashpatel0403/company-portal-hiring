import { BrowserRouter, Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import HomePage from './pages/public/HomePage';
import ServicesPage from './pages/public/ServicesPage';
import AboutPage from './pages/public/AboutPage';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './layouts/AdminLayout';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';

function PagePlaceholder({ title, subtitle }) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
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
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/about" element={<AboutPage />} />

          {/* Placeholder routes until Day 4 / Hiring pages are built */}
          <Route
            path="/portfolio"
            element={
              <PagePlaceholder
                title="Portfolio & Case Studies"
                subtitle="Filterable gallery of delivered client projects and case studies."
              />
            }
          />
          <Route
            path="/hiring"
            element={
              <PagePlaceholder
                title="Hiring & Assessments"
                subtitle="Open positions, 1-hour interview slots (9:00 AM – 5:00 PM), and 25-MCQ screening."
              />
            }
          />
          <Route
            path="/contact"
            element={
              <PagePlaceholder
                title="Contact / Get a Quote"
                subtitle="Submit your project requirements to request an estimate."
              />
            }
          />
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