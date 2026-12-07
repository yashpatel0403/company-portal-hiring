import React, { useEffect, useState, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const STATUS_BADGES = {
  new: 'bg-blue-100 text-blue-800 border-blue-200',
  in_progress: 'bg-amber-100 text-amber-800 border-amber-200',
  quoted: 'bg-purple-100 text-purple-800 border-purple-200',
  closed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const PORTFOLIO_CATEGORIES = [
  'Web Development',
  'Mobile Apps',
  'UI/UX Design',
  'Cloud & DevOps',
  'AI Solutions',
];

const EMPTY_SERVICE = {
  title: '',
  slug: '',
  summary: '',
  description: '',
  techStackText: '',
  order: 0,
  isFeatured: true,
};

const EMPTY_PORTFOLIO = {
  title: '',
  category: 'Web Development',
  clientName: '',
  problemStatement: '',
  solutionSummary: '',
  techStackText: '',
  coverImage: '',
  liveUrl: '',
  isFeatured: false,
};

const EMPTY_JOB = {
  title: '',
  department: 'Engineering',
  experienceLevel: '1–3 Years',
  locationType: 'Remote / Hybrid',
  coverImage: '',
  description: '',
  requiredSkillsText: '',
  eligibilityCriteria: '',
  totalQuestions: 25,
  durationMinutes: 45,
  passingScore: 18,
  isActive: true,
};

const toSlug = (text = '') =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const parseTags = (text = '') =>
  text
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const resolveTab = (pathname = '', fallback = 'overview') => {
  const path = pathname.toLowerCase();
  if (path.endsWith('/jobs')) return 'jobs';
  if (path.endsWith('/services')) return 'services';
  if (path.endsWith('/portfolio')) return 'portfolio';
  if (path.endsWith('/inquiries')) return 'inquiries';
  if (path.endsWith('/admin') || path.endsWith('/admin/')) return 'overview';
  return fallback;
};

export default function AdminDashboard({ initialTab = 'overview' }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(() =>
    resolveTab(location.pathname, initialTab)
  );
  const [initialLoading, setInitialLoading] = useState(false);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [toast, setToast] = useState(null);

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

  const [services, setServices] = useState([]);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE);

  const [portfolioItems, setPortfolioItems] = useState([]);
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [editingPortfolioId, setEditingPortfolioId] = useState(null);
  const [portfolioForm, setPortfolioForm] = useState(EMPTY_PORTFOLIO);

  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [jobForm, setJobForm] = useState(EMPTY_JOB);

  const [inquiries, setInquiries] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [inquiryStatus, setInquiryStatus] = useState('new');
  const [adminNotes, setAdminNotes] = useState('');
  const [savingInquiry, setSavingInquiry] = useState(false);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }, []);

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

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    try {
      const res = await authFetch('/admin/jobs');
      setJobs(res.data || []);
    } finally {
      setJobsLoading(false);
    }
  }, [authFetch]);

  const loadInquiries = useCallback(async () => {
    setInquiriesLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await authFetch(`/admin/inquiries${qs}`);
      setInquiries(res.data || []);
    } finally {
      setInquiriesLoading(false);
    }
  }, [authFetch, statusFilter, searchQuery]);

  useEffect(() => {
    setActiveTab(resolveTab(location.pathname, initialTab));
  }, [location.pathname, initialTab]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setInitialLoading(true);
      try {
        await Promise.all([
          loadDashboard(),
          loadServices(),
          loadPortfolio(),
          loadJobs(),
        ]);
      } catch (err) {
        if (!cancelled) showToast('error', err.message);
      } finally {
        if (!cancelled) setInitialLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadDashboard, loadServices, loadPortfolio, loadJobs, showToast]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadInquiries();
      } catch (err) {
        if (!cancelled) showToast('error', err.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadInquiries, showToast]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setServiceModalOpen(false);
        setPortfolioModalOpen(false);
        setJobModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    const nextPath = tabId === 'overview' ? '/admin' : `/admin/${tabId}`;
    if (location.pathname !== nextPath) {
      navigate(nextPath);
    }
  };

  // --- SERVICE CRUD ---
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
      summary: service.summary || '',
      description: service.description || '',
      techStackText: Array.isArray(service.techStack)
        ? service.techStack.join(', ')
        : '',
      order: service.order ?? 0,
      isFeatured: service.isFeatured !== undefined ? Boolean(service.isFeatured) : true,
    });
    setServiceModalOpen(true);
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    try {
      const computedSlug = toSlug(serviceForm.slug || serviceForm.title);
      if (!computedSlug) {
        throw new Error('Please provide a valid service title or slug.');
      }

      const payload = {
        title: serviceForm.title.trim(),
        slug: computedSlug,
        summary: serviceForm.summary.trim(),
        description: serviceForm.description.trim(),
        techStack: parseTags(serviceForm.techStackText),
        order: Number(serviceForm.order) || 0,
        isFeatured: Boolean(serviceForm.isFeatured),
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

  // --- PORTFOLIO CRUD ---
  const openCreatePortfolio = () => {
    setEditingPortfolioId(null);
    setPortfolioForm(EMPTY_PORTFOLIO);
    setPortfolioModalOpen(true);
  };

  const openEditPortfolio = (item) => {
    setEditingPortfolioId(item._id);
    setPortfolioForm({
      title: item.title || '',
      category: PORTFOLIO_CATEGORIES.includes(item.category)
        ? item.category
        : 'Web Development',
      clientName: item.clientName || '',
      problemStatement: item.problemStatement || '',
      solutionSummary: item.solutionSummary || '',
      techStackText: Array.isArray(item.techStack)
        ? item.techStack.join(', ')
        : '',
      coverImage: item.coverImage || '',
      liveUrl: item.liveUrl || '',
      isFeatured: Boolean(item.isFeatured),
    });
    setPortfolioModalOpen(true);
  };

  const handleSavePortfolio = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: portfolioForm.title.trim(),
        category: portfolioForm.category,
        clientName: portfolioForm.clientName.trim(),
        problemStatement: portfolioForm.problemStatement.trim(),
        solutionSummary: portfolioForm.solutionSummary.trim(),
        techStack: parseTags(portfolioForm.techStackText),
        coverImage: portfolioForm.coverImage.trim(),
        liveUrl: portfolioForm.liveUrl.trim(),
        isFeatured: Boolean(portfolioForm.isFeatured),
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

  // --- JOB POSTINGS CRUD ---
  const openCreateJob = () => {
    setEditingJobId(null);
    setJobForm(EMPTY_JOB);
    setJobModalOpen(true);
  };

  const openEditJob = (job) => {
    setEditingJobId(job._id);
    setJobForm({
      title: job.title || '',
      department: job.department || 'Engineering',
      experienceLevel: job.experienceLevel || '1–3 Years',
      locationType: job.locationType || 'Remote / Hybrid',
      coverImage: job.coverImage || '',
      description: job.description || '',
      requiredSkillsText: Array.isArray(job.requiredSkills)
        ? job.requiredSkills.join(', ')
        : '',
      eligibilityCriteria: job.eligibilityCriteria || '',
      totalQuestions: job.totalQuestions ?? 25,
      durationMinutes: job.durationMinutes ?? 45,
      passingScore: job.passingScore ?? 18,
      isActive: job.isActive !== undefined ? Boolean(job.isActive) : true,
    });
    setJobModalOpen(true);
  };

  const handleSaveJob = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: jobForm.title.trim(),
        department: jobForm.department.trim(),
        experienceLevel: jobForm.experienceLevel.trim(),
        locationType: jobForm.locationType.trim() || 'Remote / Hybrid',
        coverImage: jobForm.coverImage.trim(),
        description: jobForm.description.trim(),
        requiredSkills: parseTags(jobForm.requiredSkillsText),
        eligibilityCriteria: jobForm.eligibilityCriteria.trim(),
        totalQuestions: Number(jobForm.totalQuestions) || 25,
        durationMinutes: Number(jobForm.durationMinutes) || 45,
        passingScore: Number(jobForm.passingScore) || 18,
        isActive: Boolean(jobForm.isActive),
      };

      if (editingJobId) {
        await authFetch(`/admin/jobs/${editingJobId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('success', 'Job posting updated.');
      } else {
        await authFetch('/admin/jobs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('success', 'Job posting created.');
      }
      setJobModalOpen(false);
      await loadJobs();
    } catch (err) {
      showToast('error', err.message);
    }
  };

  const handleToggleJobActive = async (id) => {
    try {
      await authFetch(`/admin/jobs/${id}/toggle`, { method: 'PATCH' });
      showToast('success', 'Job status updated.');
      await loadJobs();
    } catch (err) {
      showToast('error', err.message);
    }
  };

  const handleDeleteJob = async (id) => {
    if (!window.confirm('Delete this job posting permanently?')) return;
    try {
      await authFetch(`/admin/jobs/${id}`, { method: 'DELETE' });
      showToast('success', 'Job posting deleted.');
      await loadJobs();
    } catch (err) {
      showToast('error', err.message);
    }
  };

  // --- INQUIRIES ---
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
        body: JSON.stringify({ status: inquiryStatus, adminNotes }),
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

  const sidebarItems = [
    { id: 'overview', label: 'Dashboard' },
    { id: 'services', label: `Services (${services.length})` },
    { id: 'portfolio', label: `Portfolio (${portfolioItems.length})` },
    { id: 'jobs', label: `Job Postings (${jobs.length})` },
    { id: 'inquiries', label: `Client Inquiries (${counts.inquiries})` },
  ];

  const tabTitles = {
    overview: 'Admin Overview',
    services: 'Services Management',
    portfolio: 'Portfolio Management',
    jobs: 'Job Postings',
    inquiries: 'Client Quote Inquiries',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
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

      {/* Left Sidebar */}
      <aside className="flex w-full shrink-0 flex-col justify-between border-b border-slate-200 bg-white md:min-h-screen md:w-64 md:border-r md:border-b-0">
        <div>
          <div className="flex items-center gap-2.5 border-b border-slate-100 px-6 py-5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
              N
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              NovaStack.
            </span>
            <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-blue-700 uppercase">
              ADMIN
            </span>
          </div>

          <nav className="flex gap-1 overflow-x-auto p-3 md:flex-col md:space-y-1">
            {sidebarItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`shrink-0 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition ${active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom-left link to Public Site */}
        <div className="border-t border-slate-100 p-3">
          <Link
            to="/"
            className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            <span>Public Site</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="min-w-0 flex-1">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
            <div>
              <p className="text-xs font-semibold tracking-wider text-blue-600 uppercase">
                NovaStack Control Center
              </p>
              <h1 className="text-2xl font-bold text-slate-900">
                {tabTitles[activeTab] || 'Admin Dashboard'}
              </h1>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-6 py-8">
          {initialLoading && (
            <div className="mb-6 rounded-lg border border-blue-100 bg-blue-50 px-4 py-2.5 text-sm text-blue-700">
              Syncing workspace data...
            </div>
          )}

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
                    Job Postings
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {jobs.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {jobs.filter((j) => j.isActive).length} open roles
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Recent Client Inquiries
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('inquiries')}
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
                    recentInquiries.map((inq) => {
                      const st = inq.status || 'new';
                      return (
                        <div
                          key={inq._id}
                          onClick={() => {
                            handleSelectTab('inquiries');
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
                            className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${STATUS_BADGES[st] || STATUS_BADGES.new
                              }`}
                          >
                            {st.replace('_', ' ')}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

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
                  type="button"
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
                      <th className="px-6 py-3">Slug</th>
                      <th className="px-6 py-3">Tech Stack</th>
                      <th className="px-6 py-3">Featured</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {services.map((srv) => (
                      <tr key={srv._id} className="hover:bg-slate-50">
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-900">{srv.title}</div>
                          {srv.summary && (
                            <div className="text-xs text-slate-500">{srv.summary}</div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-500">{srv.slug}</td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1">
                            {(srv.techStack || []).map((tech, idx) => (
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
                            type="button"
                            onClick={() => openEditService(srv)}
                            className="mr-3 font-medium text-blue-600 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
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
                        <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                          No services found. Click &ldquo;+ Add Service&rdquo; to create one.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'portfolio' && (
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Portfolio</h2>
                  <p className="text-sm text-slate-500">
                    Manage case studies, problem/solution summaries, and tech stacks.
                  </p>
                </div>
                <button
                  type="button"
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
                            type="button"
                            onClick={() => openEditPortfolio(item)}
                            className="mr-3 font-medium text-blue-600 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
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
                        <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                          No portfolio projects found. Click &ldquo;+ Add Project&rdquo; to create one.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'jobs' && (
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Job Postings</h2>
                  <p className="text-sm text-slate-500">
                    Create open roles, set passing cutoffs (out of 25 MCQs), and toggle visibility.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateJob}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  + New Job Posting
                </button>
              </div>

              {jobsLoading && jobs.length === 0 ? (
                <p className="px-6 py-8 text-center text-sm text-slate-500">
                  Loading job postings...
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 uppercase">
                      <tr>
                        <th className="px-6 py-3">Role</th>
                        <th className="px-6 py-3">Department & Mode</th>
                        <th className="px-6 py-3">Skills</th>
                        <th className="px-6 py-3">Cutoff</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {jobs.map((job) => (
                        <tr key={job._id} className="hover:bg-slate-50">
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-900">{job.title}</div>
                            <div className="text-xs text-slate-500">
                              {job.experienceLevel} · {job.durationMinutes || 45}m exam
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            <div>{job.department}</div>
                            <div className="text-xs text-slate-400">{job.locationType}</div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1">
                              {(job.requiredSkills || []).map((skill, idx) => (
                                <span
                                  key={idx}
                                  className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4 font-medium text-slate-800">
                            {job.passingScore} / {job.totalQuestions || 25}
                          </td>
                          <td className="px-6 py-4">
                            <button
                              type="button"
                              onClick={() => handleToggleJobActive(job._id)}
                              className={`rounded-full px-3 py-1 text-xs font-medium transition ${job.isActive
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                }`}
                            >
                              {job.isActive ? 'Active (Open)' : 'Closed'}
                            </button>
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openEditJob(job)}
                              className="mr-3 font-medium text-blue-600 hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteJob(job._id)}
                              className="font-medium text-red-600 hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                      {jobs.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                            No job postings yet. Click &ldquo;+ New Job Posting&rdquo; to publish one.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'inquiries' && (
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Client Quote Inquiries
                  </h2>
                  <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    <input
                      type="text"
                      placeholder="Search name or email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none sm:w-52"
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
                  {inquiriesLoading && inquiries.length === 0 ? (
                    <p className="px-6 py-8 text-center text-sm text-slate-500">
                      Loading inquiries...
                    </p>
                  ) : inquiries.length === 0 ? (
                    <p className="px-6 py-8 text-center text-sm text-slate-500">
                      No matching inquiries found.
                    </p>
                  ) : (
                    inquiries.map((inq) => {
                      const isSelected = selectedInquiry?._id === inq._id;
                      const st = inq.status || 'new';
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
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_BADGES[st] || STATUS_BADGES.new
                                }`}
                            >
                              {st.replace('_', ' ')}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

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
      </div>

      {/* SERVICE MODAL */}
      {serviceModalOpen && (
        <div
          onClick={() => setServiceModalOpen(false)}
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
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
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setServiceForm((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug: editingServiceId ? prev.slug : toSlug(nextTitle),
                    }));
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Slug *
                  </label>
                  <input
                    required
                    type="text"
                    value={serviceForm.slug}
                    onChange={(e) =>
                      setServiceForm({ ...serviceForm, slug: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={serviceForm.order}
                    onChange={(e) =>
                      setServiceForm({ ...serviceForm, order: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Summary *
                </label>
                <input
                  required
                  type="text"
                  value={serviceForm.summary}
                  onChange={(e) =>
                    setServiceForm({ ...serviceForm, summary: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Tech Stack (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="React, Node.js, MongoDB"
                  value={serviceForm.techStackText}
                  onChange={(e) =>
                    setServiceForm({
                      ...serviceForm,
                      techStackText: e.target.value,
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

              <label className="flex items-center gap-2 pt-1 text-sm text-slate-700">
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
                Featured on Home
              </label>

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
        <div
          onClick={() => setPortfolioModalOpen(false)}
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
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
                    Category *
                  </label>
                  <select
                    value={portfolioForm.category}
                    onChange={(e) =>
                      setPortfolioForm({
                        ...portfolioForm,
                        category: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {PORTFOLIO_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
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
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Problem Statement *
                </label>
                <textarea
                  required
                  rows={2}
                  value={portfolioForm.problemStatement}
                  onChange={(e) =>
                    setPortfolioForm({
                      ...portfolioForm,
                      problemStatement: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Solution Summary *
                </label>
                <textarea
                  required
                  rows={2}
                  value={portfolioForm.solutionSummary}
                  onChange={(e) =>
                    setPortfolioForm({
                      ...portfolioForm,
                      solutionSummary: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Cover Image URL
                  </label>
                  <input
                    type="url"
                    value={portfolioForm.coverImage}
                    onChange={(e) =>
                      setPortfolioForm({
                        ...portfolioForm,
                        coverImage: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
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

      {/* JOB POSTING MODAL */}
      {jobModalOpen && (
        <div
          onClick={() => setJobModalOpen(false)}
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">
              {editingJobId ? 'Edit Job Posting' : 'Create Job Posting'}
            </h3>

            <form onSubmit={handleSaveJob} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Role Title *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="Full-Stack MERN Engineer"
                    value={jobForm.title}
                    onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Department *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="Engineering"
                    value={jobForm.department}
                    onChange={(e) =>
                      setJobForm({ ...jobForm, department: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Experience Level *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="1–3 Years"
                    value={jobForm.experienceLevel}
                    onChange={(e) =>
                      setJobForm({ ...jobForm, experienceLevel: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Location / Work Mode
                  </label>
                  <input
                    type="text"
                    value={jobForm.locationType}
                    onChange={(e) =>
                      setJobForm({ ...jobForm, locationType: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Passing Score (out of {jobForm.totalQuestions || 25}) *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={jobForm.totalQuestions || 25}
                    value={jobForm.passingScore}
                    onChange={(e) =>
                      setJobForm({ ...jobForm, passingScore: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Required Tech Stack / Skills (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="React, Node.js, MongoDB, Express, TypeScript"
                  value={jobForm.requiredSkillsText}
                  onChange={(e) =>
                    setJobForm({ ...jobForm, requiredSkillsText: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Cover Image URL
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={jobForm.coverImage}
                  onChange={(e) =>
                    setJobForm({ ...jobForm, coverImage: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Eligibility Criteria *
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="B.Tech/MCA/B.Sc CS or equivalent hands-on experience..."
                  value={jobForm.eligibilityCriteria}
                  onChange={(e) =>
                    setJobForm({ ...jobForm, eligibilityCriteria: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Role Description *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Responsibilities, architecture ownership, and deliverables..."
                  value={jobForm.description}
                  onChange={(e) =>
                    setJobForm({ ...jobForm, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={jobForm.isActive}
                  onChange={(e) =>
                    setJobForm({ ...jobForm, isActive: e.target.checked })
                  }
                />
                Publish immediately as Active (visible on public Hiring board)
              </label>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setJobModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  {editingJobId ? 'Save Changes' : 'Publish Job Posting'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}