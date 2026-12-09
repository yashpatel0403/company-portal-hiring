import React, { useCallback, useEffect, useState } from 'react';
import api from '../../api/axios';
import { getErrorMessage, parseTags, toSlug } from '../../utils/adminHelpers';

const EMPTY_SERVICE = {
    title: '',
    slug: '',
    summary: '',
    description: '',
    techStackText: '',
    order: 0,
    isFeatured: true,
};

export default function ServicesManager({ onToast, onDataChange }) {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_SERVICE);

    const loadServices = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get('/admin/services');
            setServices(res.data?.data || []);
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [onToast]);

    useEffect(() => {
        loadServices();
    }, [loadServices]);

    useEffect(() => {
        if (!modalOpen) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setModalOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [modalOpen]);

    const openCreate = () => {
        setEditingId(null);
        setForm(EMPTY_SERVICE);
        setModalOpen(true);
    };

    const openEdit = (service) => {
        setEditingId(service._id);
        setForm({
            title: service.title || '',
            slug: service.slug || '',
            summary: service.summary || '',
            description: service.description || '',
            techStackText: Array.isArray(service.techStack)
                ? service.techStack.join(', ')
                : '',
            order: service.order ?? 0,
            isFeatured:
                service.isFeatured !== undefined ? Boolean(service.isFeatured) : true,
        });
        setModalOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            const computedSlug = toSlug(form.slug || form.title);
            if (!computedSlug) {
                throw new Error('Please provide a valid service title or slug.');
            }

            const payload = {
                title: form.title.trim(),
                slug: computedSlug,
                summary: form.summary.trim(),
                description: form.description.trim(),
                techStack: parseTags(form.techStackText),
                order: Number(form.order) || 0,
                isFeatured: Boolean(form.isFeatured),
            };

            if (editingId) {
                await api.put(`/admin/services/${editingId}`, payload);
                onToast?.('success', 'Service updated.');
            } else {
                await api.post('/admin/services', payload);
                onToast?.('success', 'Service created.');
            }

            setModalOpen(false);
            await Promise.all([loadServices(), onDataChange?.()]);
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this service?')) return;
        try {
            await api.delete(`/admin/services/${id}`);
            onToast?.('success', 'Service deleted.');
            await Promise.all([loadServices(), onDataChange?.()]);
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        }
    };

    return (
        <>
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
                        onClick={openCreate}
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
                                            onClick={() => openEdit(srv)}
                                            className="mr-3 font-medium text-blue-600 hover:underline"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(srv._id)}
                                            className="font-medium text-red-600 hover:underline"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {!loading && services.length === 0 && (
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

            {modalOpen && (
                <div
                    onClick={() => setModalOpen(false)}
                    className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <h3 className="text-lg font-bold text-slate-900">
                            {editingId ? 'Edit Service' : 'Add New Service'}
                        </h3>
                        <form onSubmit={handleSave} className="mt-4 space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-700">
                                    Title *
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={form.title}
                                    onChange={(e) => {
                                        const nextTitle = e.target.value;
                                        setForm((prev) => ({
                                            ...prev,
                                            title: nextTitle,
                                            slug: editingId ? prev.slug : toSlug(nextTitle),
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
                                        value={form.slug}
                                        onChange={(e) => setForm({ ...form, slug: e.target.value })}
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Display Order
                                    </label>
                                    <input
                                        type="number"
                                        value={form.order}
                                        onChange={(e) => setForm({ ...form, order: e.target.value })}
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
                                    value={form.summary}
                                    onChange={(e) => setForm({ ...form, summary: e.target.value })}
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
                                    value={form.techStackText}
                                    onChange={(e) =>
                                        setForm({ ...form, techStackText: e.target.value })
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
                                    value={form.description}
                                    onChange={(e) =>
                                        setForm({ ...form, description: e.target.value })
                                    }
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>

                            <label className="flex items-center gap-2 pt-1 text-sm text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={form.isFeatured}
                                    onChange={(e) =>
                                        setForm({ ...form, isFeatured: e.target.checked })
                                    }
                                />
                                Featured on Home
                            </label>

                            <div className="flex justify-end gap-2 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                >
                                    {editingId ? 'Update Service' : 'Create Service'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}