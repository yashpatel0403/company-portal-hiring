import React, { useCallback, useEffect, useRef, useState } from 'react';
import api from '../../api/axios';
import { getErrorMessage } from '../../utils/adminHelpers';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const SLOT_OPTIONS = [
    '09:00 AM - 10:00 AM',
    '10:00 AM - 11:00 AM',
    '11:00 AM - 12:00 PM',
    '12:00 PM - 01:00 PM',
    '01:00 PM - 02:00 PM',
    '02:00 PM - 03:00 PM',
    '03:00 PM - 04:00 PM',
    '04:00 PM - 05:00 PM',
];

function getTodayDateString() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

const EMPTY_CREATE_FORM = {
    jobId: '',
    candidateName: '',
    candidateEmail: '',
    candidatePhone: '',
    slotDate: getTodayDateString(),
    slotLabel: SLOT_OPTIONS[0],
    status: 'slot_booked',
    passed: false,
};

function formatDateTime(value) {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString();
}

function escapeCsvCell(val) {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function getFileServerBaseUrl() {
    const base = api.defaults?.baseURL || 'http://localhost:5000/api';
    return base.replace(/\/api\/?$/, '');
}

export default function CandidateRecordsManager({
    mode = 'exam_candidates',
    onToast,
    onCountChange,
    onRecordsChanged,
}) {
    const isBookedSlotsSection = mode === 'booked_slots';

    const onToastRef = useRef(onToast);
    const onCountChangeRef = useRef(onCountChange);
    const onRecordsChangedRef = useRef(onRecordsChanged);
    onToastRef.current = onToast;
    onCountChangeRef.current = onCountChange;
    onRecordsChangedRef.current = onRecordsChanged;

    const [attempts, setAttempts] = useState([]);
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all');
    const [slotDateFilter, setSlotDateFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedAttempt, setSelectedAttempt] = useState(null);

    const [createOpen, setCreateOpen] = useState(false);
    const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
    const [creating, setCreating] = useState(false);

    const [editingAttempt, setEditingAttempt] = useState(null);
    const [editForm, setEditForm] = useState({
        candidateName: '',
        candidateEmail: '',
        candidatePhone: '',
        slotDate: '',
        slotLabel: SLOT_OPTIONS[0],
        status: 'slot_booked',
        passed: false,
    });
    const [savingEdit, setSavingEdit] = useState(false);

    const loadJobs = useCallback(async () => {
        try {
            const res = await api.get('/admin/jobs');
            const list = Array.isArray(res.data?.data) ? res.data.data : [];
            setJobs(list);
            setCreateForm((prev) => ({
                ...prev,
                jobId: prev.jobId || list[0]?._id || '',
            }));
        } catch {
            // Optional job dropdown fallback
        }
    }, []);

    const loadAttempts = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get('/screening/attempts', {
                params: {
                    status: 'all',
                    search: searchQuery.trim(),
                },
            });
            const rawList = Array.isArray(res.data?.data) ? res.data.data : [];
            let baseList = [];

            if (isBookedSlotsSection) {
                // ONLY candidates who booked a slot and have NOT finished/submitted the exam yet
                baseList = rawList.filter(
                    (item) =>
                        item?.status !== 'submitted' &&
                        Boolean(item?.bookedSlot?.date) &&
                        Boolean(item?.bookedSlot?.slotLabel)
                );
            } else {
                // ONLY candidates who have taken & submitted the exam
                baseList = rawList.filter((item) => item?.status === 'submitted');
            }

            if (statusFilter === 'all' && !searchQuery.trim() && !slotDateFilter) {
                onCountChangeRef.current?.(baseList.length);
            }

            let filteredList = baseList;

            if (isBookedSlotsSection) {
                if (statusFilter === 'slot_booked') {
                    filteredList = filteredList.filter(
                        (item) => item?.status === 'slot_booked'
                    );
                } else if (statusFilter === 'in_progress') {
                    filteredList = filteredList.filter(
                        (item) => item?.status === 'in_progress'
                    );
                }
                if (slotDateFilter) {
                    filteredList = filteredList.filter(
                        (item) => item?.bookedSlot?.date === slotDateFilter
                    );
                }
            } else {
                if (statusFilter === 'shortlisted') {
                    filteredList = filteredList.filter((item) => Boolean(item?.passed));
                } else if (statusFilter === 'rejected') {
                    filteredList = filteredList.filter((item) => !Boolean(item?.passed));
                }
            }

            setAttempts(filteredList);
        } catch (err) {
            onToastRef.current?.('error', getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [statusFilter, searchQuery, slotDateFilter, isBookedSlotsSection]);

    useEffect(() => {
        loadJobs();
    }, [loadJobs]);

    useEffect(() => {
        loadAttempts();
    }, [loadAttempts]);

    useEffect(() => {
        if (!selectedAttempt && !createOpen && !editingAttempt) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setSelectedAttempt(null);
                setCreateOpen(false);
                setEditingAttempt(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [selectedAttempt, createOpen, editingAttempt]);

    const handleCreateRecord = async (e) => {
        e.preventDefault();
        setCreating(true);
        try {
            const payload = {
                ...createForm,
                status: 'slot_booked',
                passed: false,
            };
            const res = await api.post('/screening/attempts', payload);
            setCreateOpen(false);
            setCreateForm({
                ...EMPTY_CREATE_FORM,
                jobId: jobs[0]?._id || '',
            });
            await loadAttempts();
            onRecordsChangedRef.current?.();
            onToastRef.current?.(
                'success',
                res.data?.message || 'Slot booked for candidate.'
            );
        } catch (err) {
            onToastRef.current?.('error', getErrorMessage(err));
        } finally {
            setCreating(false);
        }
    };

    const openEditModal = (attempt) => {
        setEditingAttempt(attempt);
        setEditForm({
            candidateName: attempt?.candidateName || '',
            candidateEmail: attempt?.candidateEmail || '',
            candidatePhone: attempt?.candidatePhone || '',
            slotDate: attempt?.bookedSlot?.date || getTodayDateString(),
            slotLabel: attempt?.bookedSlot?.slotLabel || SLOT_OPTIONS[0],
            status: attempt?.status || 'slot_booked',
            passed: Boolean(attempt?.passed),
        });
    };

    const handleSaveEdit = async (e) => {
        e.preventDefault();
        if (!editingAttempt?._id) return;
        setSavingEdit(true);
        try {
            const res = await api.patch(
                `/screening/attempts/${editingAttempt._id}`,
                editForm
            );
            setEditingAttempt(null);
            await loadAttempts();
            onRecordsChangedRef.current?.();
            onToastRef.current?.(
                'success',
                res.data?.message || 'Booked slot updated.'
            );
        } catch (err) {
            onToastRef.current?.('error', getErrorMessage(err));
        } finally {
            setSavingEdit(false);
        }
    };

    const handleToggleShortlist = async (attempt) => {
        if (!attempt?._id) return;
        try {
            const nextPassed = !Boolean(attempt.passed);
            await api.patch(`/screening/attempts/${attempt._id}`, {
                passed: nextPassed,
                status: 'submitted',
            });
            await loadAttempts();
            onRecordsChangedRef.current?.();
            onToastRef.current?.(
                'success',
                nextPassed
                    ? 'Candidate marked as Shortlisted.'
                    : 'Candidate marked as Rejected.'
            );
        } catch (err) {
            onToastRef.current?.('error', getErrorMessage(err));
        }
    };

    const handleDeleteAttempt = async (attemptId) => {
        if (!attemptId) return;
        if (!window.confirm('Delete this candidate record permanently?')) return;
        try {
            await api.delete(`/screening/attempts/${attemptId}`);
            if (selectedAttempt?._id === attemptId) {
                setSelectedAttempt(null);
            }
            await loadAttempts();
            onRecordsChangedRef.current?.();
            onToastRef.current?.('success', 'Record deleted.');
        } catch (err) {
            onToastRef.current?.('error', getErrorMessage(err));
        }
    };

    const handleExportCsv = () => {
        const headers = isBookedSlotsSection
            ? [
                'Candidate Name',
                'Email',
                'Email Verified',
                'Phone',
                'Resume URL',
                'Applied Role',
                'Slot Date',
                'Time Slot',
                'Slot Status',
                'Booked At',
            ]
            : [
                'Candidate Name',
                'Email',
                'Email Verified',
                'Phone',
                'Resume URL',
                'Applied Role',
                'Exam Date',
                'Time Slot',
                'Outcome',
                'Score',
                'Total Questions',
                'Cutoff',
                'Warnings',
                'Submission Reason',
                'Submitted At',
            ];

        const rows = attempts.map((a) => {
            if (isBookedSlotsSection) {
                return [
                    a?.candidateName || '',
                    a?.candidateEmail || '',
                    a?.isEmailVerified ? 'Yes' : 'No',
                    a?.candidatePhone || '',
                    a?.resumeUrl ? `${getFileServerBaseUrl()}${a.resumeUrl}` : '',
                    a?.jobId?.title || 'Role',
                    a?.bookedSlot?.date || '',
                    a?.bookedSlot?.slotLabel || '',
                    a?.status === 'in_progress' ? 'In Progress' : 'Slot Booked',
                    a?.createdAt ? new Date(a.createdAt).toISOString() : '',
                ]
                    .map(escapeCsvCell)
                    .join(',');
            }

            return [
                a?.candidateName || '',
                a?.candidateEmail || '',
                a?.isEmailVerified ? 'Yes' : 'No',
                a?.candidatePhone || '',
                a?.resumeUrl ? `${getFileServerBaseUrl()}${a.resumeUrl}` : '',
                a?.jobId?.title || 'Role',
                a?.bookedSlot?.date || '',
                a?.bookedSlot?.slotLabel || '',
                a?.passed ? 'Shortlisted' : 'Rejected',
                a?.score ?? 0,
                a?.totalQuestions ?? 25,
                a?.passingScore ?? 18,
                a?.warningCount ?? 0,
                a?.submissionReason || '',
                a?.submittedAt ? new Date(a.submittedAt).toISOString() : '',
            ]
                .map(escapeCsvCell)
                .join(',');
        });

        const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${isBookedSlotsSection ? 'booked-slots' : 'exam-candidates'
            }-${statusFilter}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const filterTabs = isBookedSlotsSection
        ? [
            { id: 'all', label: 'All Booked' },
            { id: 'slot_booked', label: 'Slot Booked' },
            { id: 'in_progress', label: 'In Progress' },
        ]
        : [
            { id: 'all', label: 'All Exam Taken' },
            { id: 'shortlisted', label: 'Shortlisted' },
            { id: 'rejected', label: 'Rejected' },
        ];

    return (
        <>
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900">
                            {isBookedSlotsSection
                                ? 'Booked Slots (Candidates Scheduled for Exam)'
                                : 'Exam Completed Candidates (Shortlisted & Rejected)'}
                        </h2>
                        <p className="text-sm text-slate-500">
                            {isBookedSlotsSection
                                ? 'Shows only candidates who booked a 9:00 AM – 5:00 PM slot and have not finished the exam yet.'
                                : 'Shows only candidates who have submitted their screening exam, with scores, answers, and proctoring logs.'}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {isBookedSlotsSection && (
                            <button
                                type="button"
                                onClick={() => {
                                    loadJobs();
                                    setCreateOpen(true);
                                }}
                                className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                            >
                                + Book Slot for Candidate
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={loadAttempts}
                            className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Refresh
                        </button>
                        <button
                            type="button"
                            onClick={handleExportCsv}
                            disabled={attempts.length === 0}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            Export CSV ({attempts.length})
                        </button>
                    </div>
                </div>

                {/* Filter & Search Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-6 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                        {filterTabs.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setStatusFilter(tab.id)}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${statusFilter === tab.id
                                        ? 'bg-slate-900 text-white'
                                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                                    }`}
                            >
                                {tab.label}
                            </button>
                        ))}

                        {isBookedSlotsSection && (
                            <div className="flex items-center gap-1.5 pl-2">
                                <input
                                    type="date"
                                    value={slotDateFilter}
                                    onChange={(e) => setSlotDateFilter(e.target.value)}
                                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                                />
                                {slotDateFilter && (
                                    <button
                                        type="button"
                                        onClick={() => setSlotDateFilter('')}
                                        className="text-xs font-medium text-blue-600 hover:underline"
                                    >
                                        Clear date
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search candidate, email, phone, or role..."
                        className="w-full sm:w-64 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                    />
                </div>

                {loading && attempts.length === 0 ? (
                    <p className="px-6 py-8 text-center text-sm text-slate-500">
                        Loading records...
                    </p>
                ) : attempts.length === 0 ? (
                    <p className="px-6 py-8 text-center text-sm text-slate-500">
                        {isBookedSlotsSection
                            ? 'No booked slots waiting for exam right now.'
                            : 'No candidates have completed the exam yet.'}
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 uppercase">
                                {isBookedSlotsSection ? (
                                    <tr>
                                        <th className="px-6 py-3">Candidate</th>
                                        <th className="px-6 py-3">Role</th>
                                        <th className="px-6 py-3">Booked Slot</th>
                                        <th className="px-6 py-3">Status</th>
                                        <th className="px-6 py-3">Booked On</th>
                                        <th className="px-6 py-3 text-right">Actions</th>
                                    </tr>
                                ) : (
                                    <tr>
                                        <th className="px-6 py-3">Candidate</th>
                                        <th className="px-6 py-3">Role</th>
                                        <th className="px-6 py-3">Exam Slot</th>
                                        <th className="px-6 py-3">Score</th>
                                        <th className="px-6 py-3">Outcome</th>
                                        <th className="px-6 py-3">Warnings</th>
                                        <th className="px-6 py-3">Submitted At</th>
                                        <th className="px-6 py-3 text-right">Actions</th>
                                    </tr>
                                )}
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                                {attempts.map((a) => {
                                    if (isBookedSlotsSection) {
                                        const isInProgress = a?.status === 'in_progress';
                                        return (
                                            <tr key={a._id} className="hover:bg-slate-50">
                                                <td className="px-6 py-3.5">
                                                    <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                                                        <span>{a?.candidateName || '—'}</span>
                                                        {a?.isEmailVerified && (
                                                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                                                Verified
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-slate-500">
                                                        {a?.candidateEmail || '—'}
                                                    </div>
                                                    {a?.candidatePhone && (
                                                        <div className="text-slate-400">
                                                            {a.candidatePhone}
                                                        </div>
                                                    )}
                                                    {a?.resumeUrl && (
                                                        <a
                                                            href={`${getFileServerBaseUrl()}${a.resumeUrl}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="mt-0.5 inline-block text-[11px] font-medium text-blue-600 hover:underline"
                                                        >
                                                            Resume
                                                        </a>
                                                    )}
                                                </td>
                                                <td className="px-6 py-3.5 font-medium text-slate-800">
                                                    {a?.jobId?.title || '—'}
                                                </td>
                                                <td className="px-6 py-3.5">
                                                    <div className="font-semibold text-slate-900">
                                                        {a?.bookedSlot?.date || '—'}
                                                    </div>
                                                    <div className="text-slate-600">
                                                        {a?.bookedSlot?.slotLabel || '—'}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-3.5">
                                                    <span
                                                        className={`inline-block rounded-full px-2.5 py-0.5 font-semibold ${isInProgress
                                                                ? 'bg-amber-100 text-amber-800'
                                                                : 'bg-sky-100 text-sky-800'
                                                            }`}
                                                    >
                                                        {isInProgress ? 'Taking Exam' : 'Slot Booked'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-3.5 text-slate-500">
                                                    {formatDateTime(a?.createdAt)}
                                                </td>
                                                <td className="px-6 py-3.5 text-right whitespace-nowrap space-x-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(a)}
                                                        className="font-medium text-blue-600 hover:underline"
                                                    >
                                                        Edit / Reschedule
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteAttempt(a._id)}
                                                        className="font-medium text-red-600 hover:underline"
                                                    >
                                                        Cancel / Delete
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    }

                                    return (
                                        <tr key={a._id} className="hover:bg-slate-50">
                                            <td className="px-6 py-3.5">
                                                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                                                    <span>{a?.candidateName || '—'}</span>
                                                    {a?.isEmailVerified && (
                                                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                                            Verified
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-slate-500">
                                                    {a?.candidateEmail || '—'}
                                                </div>
                                                {a?.candidatePhone && (
                                                    <div className="text-slate-400">
                                                        {a.candidatePhone}
                                                    </div>
                                                )}
                                                {a?.resumeUrl && (
                                                    <a
                                                        href={`${getFileServerBaseUrl()}${a.resumeUrl}`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="mt-0.5 inline-block text-[11px] font-medium text-blue-600 hover:underline"
                                                    >
                                                        Resume
                                                    </a>
                                                )}
                                            </td>
                                            <td className="px-6 py-3.5 font-medium text-slate-800">
                                                {a?.jobId?.title || '—'}
                                            </td>
                                            <td className="px-6 py-3.5">
                                                <div className="font-medium text-slate-800">
                                                    {a?.bookedSlot?.date || '—'}
                                                </div>
                                                <div className="text-slate-500">
                                                    {a?.bookedSlot?.slotLabel || '—'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-3.5 font-mono font-semibold text-slate-900">
                                                {a?.score ?? 0} / {a?.totalQuestions ?? 25}
                                            </td>
                                            <td className="px-6 py-3.5">
                                                <span
                                                    className={`inline-block rounded-full px-2.5 py-0.5 font-semibold ${a?.passed
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : 'bg-rose-100 text-rose-800'
                                                        }`}
                                                >
                                                    {a?.passed ? 'Shortlisted' : 'Rejected'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-3.5 font-semibold text-slate-800">
                                                {a?.warningCount ?? 0}
                                            </td>
                                            <td className="px-6 py-3.5 text-slate-500">
                                                {formatDateTime(a?.submittedAt || a?.createdAt)}
                                            </td>
                                            <td className="px-6 py-3.5 text-right whitespace-nowrap space-x-2.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedAttempt(a)}
                                                    className="font-medium text-blue-600 hover:underline"
                                                >
                                                    Inspect
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleShortlist(a)}
                                                    className={`font-medium hover:underline ${a?.passed ? 'text-amber-700' : 'text-emerald-700'
                                                        }`}
                                                >
                                                    {a?.passed ? 'Reject' : 'Shortlist'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteAttempt(a._id)}
                                                    className="font-medium text-red-600 hover:underline"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Create Booked Slot Modal */}
            {createOpen && (
                <div
                    onClick={() => setCreateOpen(false)}
                    className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <h3 className="text-lg font-bold text-slate-900">
                            Book Slot for Candidate
                        </h3>
                        <form onSubmit={handleCreateRecord} className="mt-4 space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-700">
                                    Job Posting *
                                </label>
                                <select
                                    required
                                    value={createForm.jobId}
                                    onChange={(e) =>
                                        setCreateForm({ ...createForm, jobId: e.target.value })
                                    }
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                >
                                    {jobs.map((j) => (
                                        <option key={j._id} value={j._id}>
                                            {j.title} ({j.department})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Candidate Name *
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        value={createForm.candidateName}
                                        onChange={(e) =>
                                            setCreateForm({
                                                ...createForm,
                                                candidateName: e.target.value,
                                            })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Email *
                                    </label>
                                    <input
                                        required
                                        type="email"
                                        value={createForm.candidateEmail}
                                        onChange={(e) =>
                                            setCreateForm({
                                                ...createForm,
                                                candidateEmail: e.target.value,
                                            })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Phone
                                    </label>
                                    <input
                                        type="text"
                                        value={createForm.candidatePhone}
                                        onChange={(e) =>
                                            setCreateForm({
                                                ...createForm,
                                                candidatePhone: e.target.value,
                                            })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Slot Date *
                                    </label>
                                    <input
                                        required
                                        type="date"
                                        value={createForm.slotDate}
                                        onChange={(e) =>
                                            setCreateForm({ ...createForm, slotDate: e.target.value })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Time Slot *
                                    </label>
                                    <select
                                        value={createForm.slotLabel}
                                        onChange={(e) =>
                                            setCreateForm({ ...createForm, slotLabel: e.target.value })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    >
                                        {SLOT_OPTIONS.map((slot) => (
                                            <option key={slot} value={slot}>
                                                {slot}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setCreateOpen(false)}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={creating}
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                                >
                                    {creating ? 'Saving...' : 'Book Slot'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit / Reschedule Booked Slot Modal */}
            {editingAttempt && (
                <div
                    onClick={() => setEditingAttempt(null)}
                    className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <h3 className="text-lg font-bold text-slate-900">
                            Edit / Reschedule Booked Slot
                        </h3>
                        <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Candidate Name *
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        value={editForm.candidateName}
                                        onChange={(e) =>
                                            setEditForm({ ...editForm, candidateName: e.target.value })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Email *
                                    </label>
                                    <input
                                        required
                                        type="email"
                                        value={editForm.candidateEmail}
                                        onChange={(e) =>
                                            setEditForm({
                                                ...editForm,
                                                candidateEmail: e.target.value,
                                            })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Phone
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.candidatePhone}
                                        onChange={(e) =>
                                            setEditForm({
                                                ...editForm,
                                                candidatePhone: e.target.value,
                                            })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Slot Date *
                                    </label>
                                    <input
                                        required
                                        type="date"
                                        value={editForm.slotDate}
                                        onChange={(e) =>
                                            setEditForm({ ...editForm, slotDate: e.target.value })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Time Slot *
                                    </label>
                                    <select
                                        value={editForm.slotLabel}
                                        onChange={(e) =>
                                            setEditForm({ ...editForm, slotLabel: e.target.value })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    >
                                        {SLOT_OPTIONS.map((slot) => (
                                            <option key={slot} value={slot}>
                                                {slot}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setEditingAttempt(null)}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingEdit}
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                                >
                                    {savingEdit ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Exam Audit Modal (for Exam Candidates) */}
            {selectedAttempt && (
                <div
                    onClick={() => setSelectedAttempt(null)}
                    className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-5"
                    >
                        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                            <div>
                                <p className="text-xs font-semibold tracking-wider text-blue-600 uppercase">
                                    Candidate Exam Audit
                                </p>
                                <h3 className="mt-1 text-xl font-bold text-slate-900">
                                    {selectedAttempt.candidateName} ·{' '}
                                    {selectedAttempt.jobId?.title || 'Role'}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    {selectedAttempt.candidateEmail}
                                    {selectedAttempt.candidatePhone
                                        ? ` · ${selectedAttempt.candidatePhone}`
                                        : ''}
                                </p>
                                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                                    {selectedAttempt.isEmailVerified && (
                                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                                            Email Verified
                                        </span>
                                    )}

                                    {selectedAttempt.resumeUrl ? (
                                        <a
                                            href={`${getFileServerBaseUrl()}${selectedAttempt.resumeUrl}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="font-semibold text-blue-600 hover:underline"
                                        >
                                            Download / View Resume
                                        </a>
                                    ) : (
                                        <span className="text-slate-400">No resume uploaded</span>
                                    )}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedAttempt(null)}
                                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                                Close
                            </button>
                        </div>

                        <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
                            <div>
                                <p className="font-semibold text-slate-400 uppercase">
                                    Exam Slot
                                </p>
                                <p className="mt-0.5 font-semibold text-slate-800">
                                    {selectedAttempt.bookedSlot?.date || '—'} (
                                    {selectedAttempt.bookedSlot?.slotLabel || '—'})
                                </p>
                            </div>
                            <div>
                                <p className="font-semibold text-slate-400 uppercase">
                                    Score &amp; Cutoff
                                </p>
                                <p className="mt-0.5 font-semibold text-slate-800">
                                    {selectedAttempt.score ?? 0} /{' '}
                                    {selectedAttempt.totalQuestions ?? 25} (Cutoff:{' '}
                                    {selectedAttempt.passingScore ?? 18})
                                </p>
                            </div>
                            <div>
                                <p className="font-semibold text-slate-400 uppercase">
                                    Submission &amp; Warnings
                                </p>
                                <p className="mt-0.5 font-semibold text-slate-800">
                                    {selectedAttempt.submissionReason || selectedAttempt.status} ·
                                    Warnings: {selectedAttempt.warningCount ?? 0}
                                </p>
                            </div>
                        </div>

                        <div>
                            <h4 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                                Proctoring Violations ({selectedAttempt.violations?.length || 0})
                            </h4>
                            {Array.isArray(selectedAttempt.violations) &&
                                selectedAttempt.violations.length > 0 ? (
                                <ul className="mt-2 space-y-1.5 text-xs">
                                    {selectedAttempt.violations.map((v, i) => (
                                        <li
                                            key={i}
                                            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-950"
                                        >
                                            <strong>{v.type}</strong>: {v.message} (
                                            {formatDateTime(v.timestamp)})
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="mt-1.5 text-xs text-slate-500">
                                    No proctoring violations recorded.
                                </p>
                            )}
                        </div>

                        <div>
                            <h4 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                                Question Responses (
                                {selectedAttempt.reviewItems?.length ||
                                    selectedAttempt.questions?.length ||
                                    0}
                                )
                            </h4>
                            <div className="mt-2 space-y-3">
                                {(selectedAttempt.reviewItems?.length
                                    ? selectedAttempt.reviewItems
                                    : (selectedAttempt.questions || []).map((q, idx) => ({
                                        questionIndex: idx,
                                        questionText: q.questionText,
                                        options: q.options,
                                        selectedOption:
                                            selectedAttempt.answers?.[String(idx)] ??
                                            selectedAttempt.answers?.[idx] ??
                                            null,
                                        correctOption: q.correctOption,
                                        isCorrect:
                                            (selectedAttempt.answers?.[String(idx)] ??
                                                selectedAttempt.answers?.[idx]) === q.correctOption,
                                        topic: q.topic,
                                    }))
                                ).map((item, idx) => (
                                    <div
                                        key={idx}
                                        className={`rounded-xl border p-3.5 text-xs ${item.isCorrect
                                                ? 'border-emerald-200 bg-emerald-50/40'
                                                : 'border-slate-200 bg-white'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-bold text-slate-900">
                                                Q{idx + 1}. {item.questionText}
                                            </span>
                                            <span
                                                className={`shrink-0 rounded-full px-2 py-0.5 font-semibold ${item.isCorrect
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : 'bg-rose-100 text-rose-800'
                                                    }`}
                                            >
                                                {item.isCorrect ? 'Correct' : 'Incorrect'}
                                            </span>
                                        </div>
                                        <p className="mt-1.5 text-slate-600">
                                            Selected:{' '}
                                            <strong>{item.selectedOption || 'Not Answered'}</strong> ·
                                            Correct: <strong>{item.correctOption}</strong>
                                        </p>
                                        <div className="mt-1.5 grid gap-1 text-slate-600 sm:grid-cols-2">
                                            {(item.options || []).map((opt, optIdx) => (
                                                <div key={optIdx}>
                                                    <strong>{OPTION_LETTERS[optIdx]}:</strong> {opt}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}