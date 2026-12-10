import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, ArrowUpRight, MapPin, Phone, Mail, Clock } from 'lucide-react';

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Services', to: '/services' },
  { label: 'Portfolio', to: '/portfolio' },
  { label: 'About Us', to: '/about' },
  { label: 'Hiring', to: '/hiring' },
];

export default function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-lg tracking-tight">
            <span className="w-8 h-8 rounded-lg bg-[#2563EB] text-white flex items-center justify-center font-mono-num text-sm">
              NS
            </span>
            <span>
              NovaStack<span className="text-[#2563EB]">.</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `transition-colors ${isActive ? 'text-[#2563EB] font-semibold' : 'text-slate-600 hover:text-slate-950'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] text-white hover:bg-blue-700 transition-colors"
            >
              <span>Get a Quote</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </nav>

          <button
            type="button"
            className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block py-2 px-3 rounded-lg text-sm font-medium ${isActive ? 'bg-blue-50 text-[#2563EB]' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center mt-2 py-2.5 px-4 rounded-lg bg-[#2563EB] text-white text-sm font-semibold"
            >
              Get a Quote
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-white border-t border-slate-200 pt-12 pb-8 mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-slate-200 text-sm">
            <div className="space-y-3">
              <Link to="/" className="inline-flex items-center gap-2 font-bold text-lg tracking-tight">
                <span className="w-7 h-7 rounded-lg bg-[#2563EB] text-white flex items-center justify-center font-mono-num text-xs">
                  NS
                </span>
                <span>
                  NovaStack<span className="text-[#2563EB]">.</span>
                </span>
              </Link>
              <p className="text-slate-600 leading-relaxed">
                NovaStack Solutions builds reliable web platforms, mobile applications, cloud systems,
                and AI-powered workflows.
              </p>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                Company &amp; Contact
              </h3>
              <ul className="space-y-2 text-slate-600">
                <li className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                  <span>SG Highway, Ahmedabad, Gujarat, India</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#2563EB] shrink-0" />
                  <a href="tel:+919876543210" className="hover:text-slate-950 font-mono-num">
                    +91 98765 43210
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#2563EB] shrink-0" />
                  <a href="mailto:hello@novastack.in" className="hover:text-slate-950">
                    hello@novastack.in
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#2563EB] shrink-0" />
                  <span>Mon – Sat: 9:00 AM – 6:00 PM IST</span>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                Quick Links
              </h3>
              <div className="grid grid-cols-2 gap-2 text-slate-600">
                <Link to="/services" className="hover:text-slate-950">Services</Link>
                <Link to="/portfolio" className="hover:text-slate-950">Portfolio</Link>
                <Link to="/about" className="hover:text-slate-950">About Us</Link>
                <Link to="/hiring" className="hover:text-slate-950">Hiring</Link>
                <Link to="/contact" className="hover:text-slate-950">Get a Quote</Link>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <p className="font-mono-num">
              &copy; {new Date().getFullYear()} NovaStack Solutions. All rights reserved.
            </p>
            <p>Built &amp; operated by NovaStack</p>
          </div>
        </div>
      </footer>
    </div>
  );
}