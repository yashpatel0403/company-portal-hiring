import React, { useEffect, useState, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { STATUS_BADGES, getErrorMessage } from '../../utils/adminHelpers';
import ServicesManager from '../../components/admin/ServicesManager';
import PortfolioManager from '../../components/admin/PortfolioManager';
import JobPostingsManager from '../../components/admin/JobPostingsManager';
import InquiriesManager from '../../components/admin/InquiriesManager';
import CandidateRecordsManager from '../../components/admin/CandidateRecordsManager';

const resolveTab = (pathname = '', fallback = 'overview') => {
  const path = pathname.toLowerCase();
  if (path.endsWith('/jobs')) return 'jobs';
  if (path.endsWith('/services')) return 'services';
  if (path.endsWith('/portfolio')) return 'portfolio';
  if (path.endsWith('/candidates')) return 'candidates';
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

  const [servicesCount, setServicesCount] = useState(0);
  const [portfolioCount, setPortfolioCount] = useState(0);
  const [jobsList, setJobsList] = useState([]);
  const [candidatesCount, setCandidatesCount] = useState(0);
  const [selectedInquiryId, setSelectedInquiryId] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadDashboard = useCallback(async () => {
    const res = await api.get('/admin/dashboard');
    if (res.data?.data) {
      setSummary(res.data.data);
    }
  }, []);

  const loadCounts = useCallback(async () => {
    const [srvRes, portRes, jobsRes, attemptsRes] = await Promise.all([
      api.get('/admin/services'),
      api.get('/admin/portfolio'),
      api.get('/admin/jobs'),
      api.get('/screening/attempts').catch(() => ({ data: { data: [] } })),
    ]);
    setServicesCount((srvRes.data?.data || []).length);
    setPortfolioCount((portRes.data?.data || []).length);
    setJobsList(jobsRes.data?.data || []);
    setCandidatesCount((attemptsRes.data?.data || []).length);
  }, []);

  const refreshAllAdminData = useCallback(async () => {
    await Promise.all([loadDashboard(), loadCounts()]);
  }, [loadDashboard, loadCounts]);

  useEffect(() => {
    setActiveTab(resolveTab(location.pathname, initialTab));
  }, [location.pathname, initialTab]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setInitialLoading(true);
      try {
        await refreshAllAdminData();
      } catch (err) {
        if (!cancelled) {
          showToast('error', getErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setInitialLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshAllAdminData, showToast]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    const nextPath = tabId === 'overview' ? '/admin' : `/admin/${tabId}`;
    if (location.pathname !== nextPath) {
      navigate(nextPath);
    }
  };

  const { counts, recentInquiries } = summary;

  const sidebarItems = [
    { id: 'overview', label: 'Dashboard' },
    { id: 'services', label: `Services (${servicesCount})` },
    { id: 'portfolio', label: `Portfolio (${portfolioCount})` },
    { id: 'jobs', label: `Job Postings (${jobsList.length})` },
    { id: 'candidates', label: `Candidate Records (${candidatesCount})` },
    { id: 'inquiries', label: `Client Inquiries (${counts.inquiries})` },
  ];

  const tabTitles = {
    overview: 'Admin Overview',
    services: 'Services Management',
    portfolio: 'Portfolio Management',
    jobs: 'Job Postings',
    candidates: 'Candidate Applications & Exam Records',
    inquiries: 'Client Quote Inquiries',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      {toast && (
        <div
          className={`fixed right-5 bottom-5 z-50 rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ${
            toast.type === 'error'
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
                  className={`shrink-0 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition ${
                    active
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
                    {jobsList.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {jobsList.filter((j) => j.isActive).length} open roles ·{' '}
                    {candidatesCount} candidates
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
                            setSelectedInquiryId(inq._id);
                            handleSelectTab('inquiries');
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
                            className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
                              STATUS_BADGES[st] || STATUS_BADGES.new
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
            <ServicesManager
              onToast={showToast}
              onDataChange={refreshAllAdminData}
            />
          )}

          {activeTab === 'portfolio' && (
            <PortfolioManager
              onToast={showToast}
              onDataChange={refreshAllAdminData}
            />
          )}

          {activeTab === 'jobs' && (
            <JobPostingsManager
              onToast={showToast}
              onJobsChange={setJobsList}
            />
          )}

          {activeTab === 'candidates' && (
            <CandidateRecordsManager
              onToast={showToast}
              onCountChange={setCandidatesCount}
            />
          )}

          {activeTab === 'inquiries' && (
            <InquiriesManager
              onToast={showToast}
              onDataChange={refreshAllAdminData}
              initialSelectedId={selectedInquiryId}
              onClearInitialSelected={() => setSelectedInquiryId(null)}
            />
          )}
        </main>
      </div>
    </div>
  );
}