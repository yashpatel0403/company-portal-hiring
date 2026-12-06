import React, { useEffect, useState, useCallback } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const STATUS_BADGES = {
  new: 'bg-blue-100 text-blue-800 border-blue-200',
  in_progress: 'bg-amber-100 text-amber-800 border-amber-200',
  quoted: 'bg-purple-100 text-purple-800 border-purple-200',
  closed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const EMPTY_SERVICE = {
  title: '',
  slug: '',
  shortDescription: '',
  description: '',
  category: 'Web Development',
  startingPrice: '',
  order: 0,
  isFeatured: false,
  isActive: true,
};

const EMPTY_PORTFOLIO = {
  title: '',
  clientName: '',
  category: 'Full-Stack',
  summary: '',
  techStackText: '',
  liveUrl: '',
  repoUrl: '',
  isFeatured: false,
};

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Dashboard state
  const [summary, setSummary] = useState({
    counts: {
      services: 0,
      featuredServices: 0,
      portfolio: 0,
      featuredPortfolio: 0,
      inquiries: 0,
      newInquiries: 0,
      inProgressInquiries: 0,
      quotedInquiries: 0,
      closedInquiries: 0,
    },
    recentInquiries: [],
  });

  // Services state
  const [services, setServices] = useState([]);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE);

  // Portfolio state
  const [portfolioItems, setPortfolioItems] = useState([]);
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [editingPortfolioId, setEditingPortfolioId] = useState(null);
  const [portfolioForm, setPortfolioForm] = useState(EMPTY_PORTFOLIO);

  // Inquiries state
  const [inquiries, setInquiries] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [inquiryStatus, setInquiryStatus] = useState('new');
  const [adminNotes, setAdminNotes] = useState('');
  const [savingInquiry, setSavingInquiry] = useState(false);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const authFetch = useCallback(async (path, options = {}) => {
    const token =
      localStorage.getItem('token') ||
      localStorage.getItem('novastack_token') ||
      '';

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `Request failed (${res.status})`);
    }
    return data;
  }, []);

  const loadDashboard = useCallback(async () => {
    const res = await authFetch('/admin/dashboard');
    if (res.data) setSummary(res.data);
  }, [authFetch]);

  const loadServices = useCallback(async () => {
    const res = await authFetch('/admin/services');
    setServices(res.data || []);
  }, [authFetch]);

  const loadPortfolio = useCallback(async () => {
    const res = await authFetch('/admin/portfolio');
    setPortfolioItems(res.data || []);
  }, [authFetch]);

  const loadInquiries = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await authFetch(`/admin/inquiries${qs}`);
    setInquiries(res.data || []);
  }, [authFetch, statusFilter, searchQuery]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await Promise.all([
          loadDashboard(),
          loadServices(),
          loadPortfolio(),
          loadInquiries(),
        ]);
      } catch (err) {
        if (!cancelled) showToast('error', err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadDashboard, loadServices, loadPortfolio, loadInquiries]);

  // --- SERVICE CRUD HANDLERS ---
  const openCreateService = () => {
    setEditingServiceId(null);
    setServiceForm(EMPTY_SERVICE);
    setServiceModalOpen(true);
  };

  const openEditService = (service) => {
    setEditingServiceId(service._id);
    setServiceForm({
      title: service.title || '',
      slug: service.slug || '',
      shortDescription: service.shortDescription || '',
      description: service.description || '',
      category: service.category || 'Web Development',
      startingPrice: service.startingPrice ?? '',
      order: service.order ?? 0,
      isFeatured: Boolean(service.isFeatured),
      isActive: service.isActive !== undefined ? Boolean(service.isActive) : true,
    });
    setServiceModalOpen(true);
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...serviceForm,
        order: Number(serviceForm.order) || 0,
      };
      if (editingServiceId) {
        await authFetch(`/admin/services/${editingServiceId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('success', 'Service updated.');
      } else {
        await authFetch('/admin/services', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('success', 'Service created.');
      }
      setServiceModalOpen(false);
      await Promise.all([loadServices(), loadDashboard()]);
    } catch (err) {
      showToast('error', err.message);
    }
  };

  const handleDeleteService = async (id) => {
    if (!window.confirm('Delete this service?')) return;
    try {
      await authFetch(`/admin/services/${id}`, { method: 'DELETE' });
      showToast('success', 'Service deleted.');
      await Promise.all([loadServices(), loadDashboard()]);
    } catch (err) {
      showToast('error', err.message);
    }
  };

  // --- PORTFOLIO CRUD HANDLERS ---
  const openCreatePortfolio = () => {
    setEditingPortfolioId(null);
    setPortfolioForm(EMPTY_PORTFOLIO);
    setPortfolioModalOpen(true);
  };

  const openEditPortfolio = (item) => {
    setEditingPortfolioId(item._id);
    setPortfolioForm({
      title: item.title || '',
      clientName: item.clientName || '',
      category: item.category || 'Full-Stack',
      summary: item.summary || '',
      techStackText: Array.isArray(item.techStack)
        ? item.techStack.join(', ')
        : item.techStack || '',
      liveUrl: item.liveUrl || '',
      repoUrl: item.repoUrl || '',
      isFeatured: Boolean(item.isFeatured),
    });
    setPortfolioModalOpen(true);
  };

  const handleSavePortfolio = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: portfolioForm.title,
        clientName: portfolioForm.clientName,
        category: portfolioForm.category,
        summary: portfolioForm.summary,
        techStack: portfolioForm.techStackText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        liveUrl: portfolioForm.liveUrl,
        repoUrl: portfolioForm.repoUrl,
        isFeatured: portfolioForm.isFeatured,
      };

      if (editingPortfolioId) {
        await authFetch(`/admin/portfolio/${editingPortfolioId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('success', 'Portfolio item updated.');
      } else {
        await authFetch('/admin/portfolio', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('success', 'Portfolio item created.');
      }
      setPortfolioModalOpen(false);
      await Promise.all([loadPortfolio(), loadDashboard()]);
    } catch (err) {
      showToast('error', err.message);
    }
  };

  const handleDeletePortfolio = async (id) => {
    if (!window.confirm('Delete this portfolio item?')) return;
    try {
      await authFetch(`/admin/portfolio/${id}`, { method: 'DELETE' });
      showToast('success', 'Portfolio item deleted.');
      await Promise.all([loadPortfolio(), loadDashboard()]);
    } catch (err) {
      showToast('error', err.message);
    }
  };

  // --- INQUIRY HANDLERS ---
  const openInquiryDrawer = (inq) => {
    setSelectedInquiry(inq);
    setInquiryStatus(inq.status || 'new');
    setAdminNotes(inq.adminNotes || '');
  };

  const handleSaveInquiry = async (e) => {
    e.preventDefault();
    if (!selectedInquiry) return;
    setSavingInquiry(true);
    try {
      const res = await authFetch(`/admin/inquiries/${selectedInquiry._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: inquiryStatus,
          adminNotes,
        }),
      });
      showToast('success', 'Inquiry updated.');
      setSelectedInquiry(res.data);
      await Promise.all([loadInquiries(), loadDashboard()]);
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSavingInquiry(false);
    }
  };

  const handleDeleteInquiry = async (id) => {
    if (!window.confirm('Delete this client inquiry?')) return;
    try {
      await authFetch(`/admin/inquiries/${id}`, { method: 'DELETE' });
      showToast('success', 'Inquiry deleted.');
      if (selectedInquiry?._id === id) setSelectedInquiry(null);
      await Promise.all([loadInquiries(), loadDashboard()]);
    } catch (err) {
      showToast('error', err.message);
    }
  };

  const { counts, recentInquiries } = summary;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed right-5 bottom-5 z-50 rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ${toast.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
        >
          {toast.message}
        </div>
      )}

      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-blue-600 uppercase">
              NovaStack Control Center
            </p>
            <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          </div>
          <nav className="flex flex-wrap gap-2">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'services', label: `Services (${services.length})` },
              { id: 'portfolio', label: `Portfolio (${portfolioItems.length})` },
              { id: 'inquiries', label: `Inquiries (${counts.inquiries})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {loading && (
          <div className="mb-6 rounded-lg border border-blue-100 bg-blue-50 px-4 py-2.5 text-sm text-blue-700">
            Syncing workspace data...
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase">
                  Total Inquiries
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {counts.inquiries}
                </p>
                <p className="mt-1 text-xs text-blue-600">
                  {counts.newInquiries} new awaiting review
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase">
                  Active Services
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {counts.services}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {counts.featuredServices} featured on home
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase">
                  Portfolio Projects
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {counts.portfolio}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {counts.featuredPortfolio} featured case studies
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500 uppercase">
                  Quotes & Pipeline
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {counts.quotedInquiries}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {counts.inProgressInquiries} in progress · {counts.closedInquiries} closed
                </p>
              </div>
            </div>

            {/* Recent Inquiries */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Recent Client Inquiries
                </h2>
                <button
                  onClick={() => setActiveTab('inquiries')}
                  className="text-sm font-medium text-blue-600 hover:underline"
                >
                  Manage all →
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {recentInquiries.length === 0 ? (
                  <p className="px-6 py-8 text-center text-sm text-slate-500">
                    No inquiries yet.
                  </p>
                ) : (
                  recentInquiries.map((inq) => (
                    <div
                      key={inq._id}
                      onClick={() => {
                        setActiveTab('inquiries');
                        openInquiryDrawer(inq);
                      }}
                      className="flex cursor-pointer flex-wrap items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50"
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          {inq.fullName}{' '}
                          <span className="text-sm font-normal text-slate-500">
                            ({inq.email})
                          </span>
                        </p>
                        <p className="text-sm text-slate-600">
                          {inq.serviceInterest}
                          {inq.estimatedBudget ? ` · ${inq.estimatedBudget}` : ''}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${STATUS_BADGES[inq.status] || STATUS_BADGES.new
                          }`}
                      >
                        {inq.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* SERVICES CRUD TAB */}
        {activeTab === 'services' && (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Services</h2>
                <p className="text-sm text-slate-500">
                  Create, edit, and manage NovaStack service offerings.
                </p>
              </div>
              <button
                onClick={openCreateService}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                + Add Service
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-6 py-3">Title</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Starting Price</th>
                    <th className="px-6 py-3">Featured</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {services.map((srv) => (
                    <tr key={srv._id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {srv.title}
                      </td>
                      <td className="px-6 py-4 text-slate-600">{srv.category}</td>
                      <td className="px-6 py-4 text-slate-600">
                        {srv.startingPrice || '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${srv.isFeatured
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                            }`}
                        >
                          {srv.isFeatured ? 'Featured' : 'Standard'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => openEditService(srv)}
                          className="mr-3 font-medium text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteService(srv._id)}
                          className="font-medium text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {services.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-6 py-8 text-center text-slate-500"
                      >
                        No services found. Click &ldquo;+ Add Service&rdquo; to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PORTFOLIO CRUD TAB */}
        {activeTab === 'portfolio' && (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Portfolio</h2>
                <p className="text-sm text-slate-500">
                  Manage case studies, tech stacks, and featured showcase items.
                </p>
              </div>
              <button
                onClick={openCreatePortfolio}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                + Add Project
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-6 py-3">Project</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Tech Stack</th>
                    <th className="px-6 py-3">Featured</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {portfolioItems.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">{item.title}</div>
                        {item.clientName && (
                          <div className="text-xs text-slate-500">
                            {item.clientName}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-600">{item.category}</td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {(item.techStack || []).map((tech, idx) => (
                            <span
                              key={idx}
                              className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${item.isFeatured
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                            }`}
                        >
                          {item.isFeatured ? 'Featured' : 'Standard'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => openEditPortfolio(item)}
                          className="mr-3 font-medium text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeletePortfolio(item._id)}
                          className="font-medium text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {portfolioItems.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-6 py-8 text-center text-slate-500"
                      >
                        No portfolio projects found. Click &ldquo;+ Add Project&rdquo; to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* INQUIRIES MANAGEMENT TAB */}
        {activeTab === 'inquiries' && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Client Quote Inquiries
                </h2>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="Search name, email, company..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                  />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="new">New</option>
                    <option value="in_progress">In Progress</option>
                    <option value="quoted">Quoted</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {inquiries.map((inq) => {
                  const isSelected = selectedInquiry?._id === inq._id;
                  return (
                    <div
                      key={inq._id}
                      onClick={() => openInquiryDrawer(inq)}
                      className={`cursor-pointer px-6 py-4 transition ${isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-semibold text-slate-900">
                            {inq.fullName}
                            {inq.company ? (
                              <span className="ml-2 text-xs font-normal text-slate-500">
                                · {inq.company}
                              </span>
                            ) : null}
                          </p>
                          <p className="text-xs text-slate-500">
                            {inq.email} · {inq.phone}
                          </p>
                          <p className="mt-1 text-sm text-slate-700">
                            <span className="font-medium">{inq.serviceInterest}</span>
                            {inq.estimatedBudget ? ` — ${inq.estimatedBudget}` : ''}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_BADGES[inq.status] || STATUS_BADGES.new
                            }`}
                        >
                          {inq.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {inquiries.length === 0 && (
                  <p className="px-6 py-8 text-center text-sm text-slate-500">
                    No matching inquiries found.
                  </p>
                )}
              </div>
            </div>

            {/* Selected Inquiry Inspector */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              {selectedInquiry ? (
                <form onSubmit={handleSaveInquiry} className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">
                        {selectedInquiry.fullName}
                      </h3>
                      <p className="text-xs text-slate-500">{selectedInquiry.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteInquiry(selectedInquiry._id)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>

                  <div className="space-y-1 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                    <p>
                      <strong>Phone:</strong> {selectedInquiry.phone || '—'}
                    </p>
                    <p>
                      <strong>Company:</strong> {selectedInquiry.company || '—'}
                    </p>
                    <p>
                      <strong>Service:</strong> {selectedInquiry.serviceInterest}
                    </p>
                    <p>
                      <strong>Budget:</strong>{' '}
                      {selectedInquiry.estimatedBudget || 'Not specified'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase">
                      Project Details
                    </label>
                    <p className="mt-1 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm whitespace-pre-line text-slate-800">
                      {selectedInquiry.projectDetails}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase">
                      Status
                    </label>
                    <select
                      value={inquiryStatus}
                      onChange={(e) => setInquiryStatus(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    >
                      <option value="new">New</option>
                      <option value="in_progress">In Progress</option>
                      <option value="quoted">Quoted</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase">
                      Internal Admin Notes
                    </label>
                    <textarea
                      rows={4}
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Add follow-up notes, quote details, or call summary..."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingInquiry}
                    className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {savingInquiry ? 'Saving...' : 'Save Status & Notes'}
                  </button>
                </form>
              ) : (
                <p className="py-12 text-center text-sm text-slate-500">
                  Select an inquiry on the left to inspect details, update status, and save admin notes.
                </p>
              )}
            </div>
          </div>
        )}
      </main>

      {/* SERVICE MODAL */}
      {serviceModalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              {editingServiceId ? 'Edit Service' : 'Add New Service'}
            </h3>
            <form onSubmit={handleSaveService} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Title *
                </label>
                <input
                  required
                  type="text"
                  value={serviceForm.title}
                  onChange={(e) =>
                    setServiceForm({ ...serviceForm, title: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Category
                  </label>
                  <input
                    type="text"
                    value={serviceForm.category}
                    onChange={(e) =>
                      setServiceForm({ ...serviceForm, category: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Starting Price
                  </label>
                  <input
                    type="text"
                    placeholder="$5,000+"
                    value={serviceForm.startingPrice}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        startingPrice: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Short Description
                </label>
                <input
                  type="text"
                  value={serviceForm.shortDescription}
                  onChange={(e) =>
                    setServiceForm({
                      ...serviceForm,
                      shortDescription: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Full Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={serviceForm.description}
                  onChange={(e) =>
                    setServiceForm({
                      ...serviceForm,
                      description: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={serviceForm.isFeatured}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        isFeatured: e.target.checked,
                      })
                    }
                  />
                  Featured
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={serviceForm.isActive}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        isActive: e.target.checked,
                      })
                    }
                  />
                  Active
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setServiceModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  {editingServiceId ? 'Update Service' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PORTFOLIO MODAL */}
      {portfolioModalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              {editingPortfolioId ? 'Edit Portfolio Project' : 'Add Portfolio Project'}
            </h3>
            <form onSubmit={handleSavePortfolio} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Project Title *
                </label>
                <input
                  required
                  type="text"
                  value={portfolioForm.title}
                  onChange={(e) =>
                    setPortfolioForm({ ...portfolioForm, title: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Client Name
                  </label>
                  <input
                    type="text"
                    value={portfolioForm.clientName}
                    onChange={(e) =>
                      setPortfolioForm({
                        ...portfolioForm,
                        clientName: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Category
                  </label>
                  <input
                    type="text"
                    value={portfolioForm.category}
                    onChange={(e) =>
                      setPortfolioForm({
                        ...portfolioForm,
                        category: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Tech Stack (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="React, Node.js, MongoDB, Tailwind"
                  value={portfolioForm.techStackText}
                  onChange={(e) =>
                    setPortfolioForm({
                      ...portfolioForm,
                      techStackText: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Summary *
                </label>
                <textarea
                  required
                  rows={3}
                  value={portfolioForm.summary}
                  onChange={(e) =>
                    setPortfolioForm({
                      ...portfolioForm,
                      summary: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Live URL
                  </label>
                  <input
                    type="url"
                    value={portfolioForm.liveUrl}
                    onChange={(e) =>
                      setPortfolioForm({
                        ...portfolioForm,
                        liveUrl: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Repo URL
                  </label>
                  <input
                    type="url"
                    value={portfolioForm.repoUrl}
                    onChange={(e) =>
                      setPortfolioForm({
                        ...portfolioForm,
                        repoUrl: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={portfolioForm.isFeatured}
                  onChange={(e) =>
                    setPortfolioForm({
                      ...portfolioForm,
                      isFeatured: e.target.checked,
                    })
                  }
                />
                Featured Case Study
              </label>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setPortfolioModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  {editingPortfolioId ? 'Update Project' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}