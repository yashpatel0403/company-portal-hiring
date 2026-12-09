import React, { useCallback, useEffect, useState } from 'react';
import api from '../../api/axios';
import { STATUS_BADGES, getErrorMessage } from '../../utils/adminHelpers';

export default function InquiriesManager({
    onToast,
    onDataChange,
    initialSelectedId = null,
    onClearInitialSelected,
}) {
    const [inquiries, setInquiries] = useState([]);
    const [loading, setLoading] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedInquiry, setSelectedInquiry] = useState(null);
    const [inquiryStatus, setInquiryStatus] = useState('new');
    const [adminNotes, setAdminNotes] = useState('');
    const [saving, setSaving] = useState(false);

    const selectInquiry = useCallback((inq) => {
        setSelectedInquiry(inq);
        setInquiryStatus(inq?.status || 'new');
        setAdminNotes(inq?.adminNotes || '');
    }, []);

    const loadInquiries = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (statusFilter !== 'all') params.set('status', statusFilter);
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const qs = params.toString() ? `?${params.toString()}` : '';
            const res = await api.get(`/admin/inquiries${qs}`);
            const list = res.data?.data || [];
            setInquiries(list);

            if (initialSelectedId) {
                const match = list.find((item) => item._id === initialSelectedId);
                if (match) {
                    selectInquiry(match);
                }
                onClearInitialSelected?.();
            }
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [
        statusFilter,
        searchQuery,
        initialSelectedId,
        onClearInitialSelected,
        selectInquiry,
        onToast,
    ]);

    useEffect(() => {
        loadInquiries();
    }, [loadInquiries]);

    const handleSave = async (e) => {
        e.preventDefault();
        if (!selectedInquiry) return;
        setSaving(true);
        try {
            const res = await api.patch(`/admin/inquiries/${selectedInquiry._id}`, {
                status: inquiryStatus,
                adminNotes,
            });
            onToast?.('success', 'Inquiry updated.');
            if (res.data?.data) {
                selectInquiry(res.data.data);
            }
            await Promise.all([loadInquiries(), onDataChange?.()]);
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this client inquiry?')) return;
        try {
            await api.delete(`/admin/inquiries/${id}`);
            onToast?.('success', 'Inquiry deleted.');
            if (selectedInquiry?._id === id) {
                setSelectedInquiry(null);
            }
            await Promise.all([loadInquiries(), onDataChange?.()]);
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        }
    };

    return (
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
                    {loading && inquiries.length === 0 ? (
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
                                    onClick={() => selectInquiry(inq)}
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
                    <form onSubmit={handleSave} className="space-y-4">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <h3 className="text-lg font-semibold text-slate-900">
                                    {selectedInquiry.fullName}
                                </h3>
                                <p className="text-xs text-slate-500">{selectedInquiry.email}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleDelete(selectedInquiry._id)}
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
                            disabled={saving}
                            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                            {saving ? 'Saving...' : 'Save Status & Notes'}
                        </button>
                    </form>
                ) : (
                    <p className="py-12 text-center text-sm text-slate-500">
                        Select an inquiry on the left to inspect details, update status, and save admin notes.
                    </p>
                )}
            </div>
        </div>
    );
}