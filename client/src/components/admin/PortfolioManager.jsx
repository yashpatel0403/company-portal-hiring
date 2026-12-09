import React, { useCallback, useEffect, useState } from 'react';
import api from '../../api/axios';
import {
    PORTFOLIO_CATEGORIES,
    getErrorMessage,
    parseTags,
} from '../../utils/adminHelpers';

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

export default function PortfolioManager({ onToast, onDataChange }) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_PORTFOLIO);

    const loadPortfolio = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get('/admin/portfolio');
            setItems(res.data?.data || []);
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [onToast]);

    useEffect(() => {
        loadPortfolio();
    }, [loadPortfolio]);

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
        setForm(EMPTY_PORTFOLIO);
        setModalOpen(true);
    };

    const openEdit = (item) => {
        setEditingId(item._id);
        setForm({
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
        setModalOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                title: form.title.trim(),
                category: form.category,
                clientName: form.clientName.trim(),
                problemStatement: form.problemStatement.trim(),
                solutionSummary: form.solutionSummary.trim(),
                techStack: parseTags(form.techStackText),
                coverImage: form.coverImage.trim(),
                liveUrl: form.liveUrl.trim(),
                isFeatured: Boolean(form.isFeatured),
            };

            if (editingId) {
                await api.put(`/admin/portfolio/${editingId}`, payload);
                onToast?.('success', 'Portfolio item updated.');
            } else {
                await api.post('/admin/portfolio', payload);
                onToast?.('success', 'Portfolio item created.');
            }

            setModalOpen(false);
            await Promise.all([loadPortfolio(), onDataChange?.()]);
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this portfolio item?')) return;
        try {
            await api.delete(`/admin/portfolio/${id}`);
            onToast?.('success', 'Portfolio item deleted.');
            await Promise.all([loadPortfolio(), onDataChange?.()]);
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        }
    };

    return (
        <>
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
                        onClick={openCreate}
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
                            {items.map((item) => (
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
                                            onClick={() => openEdit(item)}
                                            className="mr-3 font-medium text-blue-600 hover:underline"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(item._id)}
                                            className="font-medium text-red-600 hover:underline"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {!loading && items.length === 0 && (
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
                            {editingId ? 'Edit Portfolio Project' : 'Add Portfolio Project'}
                        </h3>
                        <form onSubmit={handleSave} className="mt-4 space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-700">
                                    Project Title *
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Category *
                                    </label>
                                    <select
                                        value={form.category}
                                        onChange={(e) => setForm({ ...form, category: e.target.value })}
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
                                        value={form.clientName}
                                        onChange={(e) =>
                                            setForm({ ...form, clientName: e.target.value })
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
                                    value={form.problemStatement}
                                    onChange={(e) =>
                                        setForm({ ...form, problemStatement: e.target.value })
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
                                    value={form.solutionSummary}
                                    onChange={(e) =>
                                        setForm({ ...form, solutionSummary: e.target.value })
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
                                    value={form.techStackText}
                                    onChange={(e) =>
                                        setForm({ ...form, techStackText: e.target.value })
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
                                        value={form.coverImage}
                                        onChange={(e) =>
                                            setForm({ ...form, coverImage: e.target.value })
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
                                        value={form.liveUrl}
                                        onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <label className="flex items-center gap-2 pt-1 text-sm text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={form.isFeatured}
                                    onChange={(e) =>
                                        setForm({ ...form, isFeatured: e.target.checked })
                                    }
                                />
                                Featured Case Study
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
                                    {editingId ? 'Update Project' : 'Create Project'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}