import React, { useCallback, useEffect, useState } from 'react';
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

const EMPTY_CREATE_FORM = {
    jobId: '',
    candidateName: '',
    candidateEmail: '',
    candidatePhone: '',
    slotDate: new Date().toISOString().slice(0, 10),
    slotLabel: SLOT_OPTIONS[0],
    status: 'in_progress',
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

export default function CandidateRecordsManager({ onToast, onCountChange }) {
    const [attempts, setAttempts] = useState([]);
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedAttempt, setSelectedAttempt] = useState(null);

    // Create record modal state
    const [createOpen, setCreateOpen] = useState(false);
    const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
    const [creating, setCreating] = useState(false);

    // Edit record modal state
    const [editingAttempt, setEditingAttempt] = useState(null);
    const [editForm, setEditForm] = useState({
        candidateName: '',
        candidateEmail: '',
        candidatePhone: '',
        slotDate: '',
        slotLabel: SLOT_OPTIONS[0],
        status: 'in_progress',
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
                    status: statusFilter,
                    search: searchQuery.trim(),
                },
            });
            const list = Array.isArray(res.data?.data) ? res.data.data : [];
            setAttempts(list);
            if (statusFilter === 'all' && !searchQuery.trim()) {
                onCountChange?.(list.length);
            }
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [statusFilter, searchQuery, onCountChange, onToast]);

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
            const res = await api.post('/screening/attempts', createForm);
            const created = res.data?.data;
            if (created) {
                setAttempts((prev) => [created, ...prev]);
                onCountChange?.((prev) => prev + 1);
            }
            setCreateOpen(false);
            setCreateForm({
                ...EMPTY_CREATE_FORM,
                jobId: jobs[0]?._id || '',
            });
            onToast?.('success', res.data?.message || 'Candidate record created.');
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        } finally {
            setCreating(false);
        }
    };

    const openEditModal = (attempt) => {
        setEditingAttempt(attempt);
        setEditForm({
            candidateName: attempt.candidateName || '',
            candidateEmail: attempt.candidateEmail || '',
            candidatePhone: attempt.candidatePhone || '',
            slotDate: attempt.bookedSlot?.date || '',
            slotLabel: attempt.bookedSlot?.slotLabel || SLOT_OPTIONS[0],
            status: attempt.status || 'in_progress',
            passed: Boolean(attempt.passed),
        });
    };

    const handleSaveEdit = async (e) => {
        e.preventDefault();
        if (!editingAttempt) return;
        setSavingEdit(true);
        try {
            const res = await api.patch(
                `/screening/attempts/${editingAttempt._id}`,
                editForm
            );
            const updated = res.data?.data;
            if (updated) {
                setAttempts((prev) =>
                    prev.map((item) => (item._id === updated._id ? updated : item))
                );
                if (selectedAttempt?._id === updated._id) {
                    setSelectedAttempt(updated);
                }
            }
            setEditingAttempt(null);
            onToast?.('success', res.data?.message || 'Candidate record updated.');
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        } finally {
            setSavingEdit(false);
        }
    };

    const handleToggleShortlist = async (attempt) => {
        try {
            const nextPassed = !Boolean(attempt.passed);
            const res = await api.patch(`/screening/attempts/${attempt._id}`, {
                passed: nextPassed,
                status: 'submitted',
            });
            const updated = res.data?.data;
            if (updated) {
                setAttempts((prev) =>
                    prev.map((item) => (item._id === attempt._id ? updated : item))
                );
                if (selectedAttempt?._id === attempt._id) {
                    setSelectedAttempt(updated);
                }
            }
            onToast?.(
                'success',
                nextPassed
                    ? 'Candidate marked as Shortlisted.'
                    : 'Candidate marked as Rejected.'
            );
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        }
    };

    const handleDeleteAttempt = async (attemptId) => {
        if (!window.confirm('Delete this candidate record permanently?')) return;
        try {
            await api.delete(`/screening/attempts/${attemptId}`);
            setAttempts((prev) => prev.filter((item) => item._id !== attemptId));
            if (selectedAttempt?._id === attemptId) {
                setSelectedAttempt(null);
            }
            onCountChange?.((prev) => Math.max(0, prev - 1));
            onToast?.('success', 'Candidate record deleted.');
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        }
    };

    const handleExportCsv = () => {
        const headers = [
            'Candidate Name',
            'Email',
            'Email Verified',
            'Phone',
            'Resume URL',
            'Applied Role',
            'Slot Date',
            'Time Slot',
            'Status',
            'Outcome',
            'Score',
            'Total Questions',
            'Cutoff',
            'Warnings',
            'Submission Reason',
            'Started At',
            'Submitted At',
        ];

        const rows = attempts.map((a) => {
            const outcome =
                a.status !== 'submitted'
                    ? 'In Progress'
                    : a.passed
                        ? 'Shortlisted'
                        : 'Rejected';

            return [
                a.candidateName,
                a.candidateEmail,
                a.isEmailVerified ? 'Yes' : 'No',
                a.candidatePhone || '',
                a.resumeUrl ? `${getFileServerBaseUrl()}${a.resumeUrl}` : '',
                a.jobId?.title || 'Role',
                a.bookedSlot?.date || '',
                a.bookedSlot?.slotLabel || '',
                a.status,
                outcome,
                a.score ?? 0,
                a.totalQuestions ?? 25,
                a.passingScore ?? 18,
                a.warningCount ?? 0,
                a.submissionReason || '',
                a.startedAt ? new Date(a.startedAt).toISOString() : '',
                a.submittedAt ? new Date(a.submittedAt).toISOString() : '',
            ]
                .map(escapeCsvCell)
                .join(',');
        });

        const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `candidate-interview-records-${statusFilter}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <>
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900">
                            Candidate Applications &amp; Exam Records
                        </h2>
                        <p className="text-sm text-slate-500">
                            Manage candidate slots, review resumes and proctoring logs, shortlist/reject candidates, or export CSV.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                loadJobs();
                                setCreateOpen(true);
                            }}
                            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                            + Add Candidate
                        </button>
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
                    <div className="flex flex-wrap gap-2">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'shortlisted', label: 'Shortlisted' },
                            { id: 'rejected', label: 'Rejected' },
                            { id: 'in_progress', label: 'In Progress' },
                        ].map((tab) => (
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
                        Loading candidate records...
                    </p>
                ) : attempts.length === 0 ? (
                    <p className="px-6 py-8 text-center text-sm text-slate-500">
                        No candidate interview records found.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 uppercase">
                                <tr>
                                    <th className="px-6 py-3">Candidate</th>
                                    <th className="px-6 py-3">Role</th>
                                    <th className="px-6 py-3">Slot</th>
                                    <th className="px-6 py-3">Score</th>
                                    <th className="px-6 py-3">Outcome</th>
                                    <th className="px-6 py-3">Warnings</th>
                                    <th className="px-6 py-3">Date</th>
                                    <th className="px-6 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                                {attempts.map((a) => {
                                    const isSubmitted = a.status === 'submitted';
                                    const badgeClass = !isSubmitted
                                        ? 'bg-sky-100 text-sky-800'
                                        : a.passed
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-rose-100 text-rose-800';
                                    const badgeText = !isSubmitted
                                        ? 'In Progress'
                                        : a.passed
                                            ? 'Shortlisted'
                                            : 'Rejected';

                                    return (
                                        <tr key={a._id} className="hover:bg-slate-50">
                                            <td className="px-6 py-3.5">
                                                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                                                    <span>{a.candidateName}</span>
                                                    {a.isEmailVerified && (
                                                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                                            Verified
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-slate-500">{a.candidateEmail}</div>
                                                {a.candidatePhone && (
                                                    <div className="text-slate-400">{a.candidatePhone}</div>
                                                )}
                                                {a.resumeUrl && (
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
                                                {a.jobId?.title || '—'}
                                            </td>
                                            <td className="px-6 py-3.5">
                                                <div className="font-medium text-slate-800">
                                                    {a.bookedSlot?.date || '—'}
                                                </div>
                                                <div className="text-slate-500">
                                                    {a.bookedSlot?.slotLabel || '—'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-3.5 font-mono font-semibold text-slate-900">
                                                {isSubmitted
                                                    ? `${a.score ?? 0} / ${a.totalQuestions ?? 25}`
                                                    : `— / ${a.totalQuestions ?? 25}`}
                                            </td>
                                            <td className="px-6 py-3.5">
                                                <span
                                                    className={`inline-block rounded-full px-2.5 py-0.5 font-semibold ${badgeClass}`}
                                                >
                                                    {badgeText}
                                                </span>
                                            </td>
                                            <td className="px-6 py-3.5 font-semibold text-slate-800">
                                                {a.warningCount ?? 0}
                                            </td>
                                            <td className="px-6 py-3.5 text-slate-500">
                                                {formatDateTime(a.submittedAt || a.startedAt)}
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
                                                    onClick={() => openEditModal(a)}
                                                    className="font-medium text-slate-700 hover:underline"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleShortlist(a)}
                                                    className={`font-medium hover:underline ${isSubmitted && a.passed
                                                            ? 'text-amber-700'
                                                            : 'text-emerald-700'
                                                        }`}
                                                >
                                                    {isSubmitted && a.passed ? 'Reject' : 'Shortlist'}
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

            {/* Create Candidate Record Modal */}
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
                            Add Candidate Record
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

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Status
                                    </label>
                                    <select
                                        value={createForm.status}
                                        onChange={(e) =>
                                            setCreateForm({ ...createForm, status: e.target.value })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    >
                                        <option value="in_progress">In Progress</option>
                                        <option value="submitted">Submitted</option>
                                    </select>
                                </div>
                                <div className="flex items-end pb-2">
                                    <label className="flex items-center gap-2 text-sm text-slate-700">
                                        <input
                                            type="checkbox"
                                            checked={createForm.passed}
                                            onChange={(e) =>
                                                setCreateForm({
                                                    ...createForm,
                                                    passed: e.target.checked,
                                                    status: e.target.checked ? 'submitted' : createForm.status,
                                                })
                                            }
                                        />
                                        Mark as Shortlisted
                                    </label>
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
                                    {creating ? 'Saving...' : 'Create Record'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Candidate Record Modal */}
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
                            Edit Candidate Record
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

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Status
                                    </label>
                                    <select
                                        value={editForm.status}
                                        onChange={(e) =>
                                            setEditForm({ ...editForm, status: e.target.value })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    >
                                        <option value="in_progress">In Progress</option>
                                        <option value="submitted">Submitted</option>
                                    </select>
                                </div>
                                <div className="flex items-end pb-2">
                                    <label className="flex items-center gap-2 text-sm text-slate-700">
                                        <input
                                            type="checkbox"
                                            checked={editForm.passed}
                                            onChange={(e) =>
                                                setEditForm({
                                                    ...editForm,
                                                    passed: e.target.checked,
                                                    status: e.target.checked ? 'submitted' : editForm.status,
                                                })
                                            }
                                        />
                                        Shortlisted
                                    </label>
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

            {/* Candidate Detail & Answer Audit Modal */}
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
                                    Candidate Interview Audit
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
                                    {selectedAttempt.isEmailVerified ? (
                                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                                            Email Verified
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">
                                            OTP Unverified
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
                                <p className="font-semibold text-slate-400 uppercase">Booked Slot</p>
                                <p className="mt-0.5 font-semibold text-slate-800">
                                    {selectedAttempt.bookedSlot?.date} (
                                    {selectedAttempt.bookedSlot?.slotLabel})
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