import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, Sparkles, X } from 'lucide-react';

const navLinks = [
    { to: '/', label: 'Home', end: true },
    { to: '/services', label: 'Services' },
    { to: '/portfolio', label: 'Portfolio' },
    { to: '/about', label: 'About Us' },
    { to: '/hiring', label: 'Hiring' },
];

export default function PublicLayout() {
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] overflow-x-hidden">
            <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
                    <Link to="/" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 shrink-0">
                        <span className="h-9 w-9 rounded-lg bg-[#2563EB] text-white flex items-center justify-center shadow-xs">
                            <Sparkles className="w-4 h-4" />
                        </span>
                        <span className="font-display font-bold text-lg tracking-tight text-slate-900">
                            NovaStack<span className="text-[#2563EB]">.</span>
                        </span>
                    </Link>

                    <nav className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium">
                        {navLinks.map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.end}
                                className={({ isActive }) =>
                                    `py-1 transition-colors whitespace-nowrap ${isActive
                                        ? 'text-[#2563EB] font-semibold border-b-2 border-[#2563EB]'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`
                                }
                            >
                                {item.label}
                            </NavLink>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2 sm:gap-3">
                        <Link
                            to="/contact"
                            className="px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                        >
                            Get a Quote
                        </Link>

                        <button
                            type="button"
                            onClick={() => setMenuOpen((prev) => !prev)}
                            aria-label="Toggle navigation menu"
                            aria-expanded={menuOpen}
                            className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                        </button>
                    </div>
                </div>

                {menuOpen && (
                    <nav className="md:hidden bg-white border-t border-slate-200 px-4 py-3 space-y-1">
                        {navLinks.map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.end}
                                onClick={() => setMenuOpen(false)}
                                className={({ isActive }) =>
                                    `block px-3 py-2.5 rounded-lg text-sm font-medium ${isActive
                                        ? 'bg-blue-50 text-[#2563EB] font-semibold'
                                        : 'text-slate-700 hover:bg-slate-50'
                                    }`
                                }
                            >
                                {item.label}
                            </NavLink>
                        ))}
                    </nav>
                )}
            </header>

            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
                <Outlet />
            </main>

            <footer className="bg-white border-t border-slate-200/80 py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-500 text-center sm:text-left">
                    <span>© {new Date().getFullYear()} NovaStack Solutions. Built for web, mobile & AI.</span>
                    <Link to="/admin/login" className="text-slate-400 hover:text-slate-700 transition-colors">
                        Admin Portal
                    </Link>
                </div>
            </footer>
        </div>
    );
}