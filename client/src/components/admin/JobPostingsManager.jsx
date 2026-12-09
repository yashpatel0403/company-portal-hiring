import React, { useCallback, useEffect, useState } from 'react';
import api from '../../api/axios';
import { getErrorMessage, parseTags } from '../../utils/adminHelpers';

const EMPTY_JOB = {
    title: '',
    department: 'Engineering',
    experienceLevel: '1–3 Years',
    locationType: 'Remote / Hybrid',
    description: '',
    requiredSkillsText: '',
    eligibilityCriteria: '',
    totalQuestions: 25,
    durationMinutes: 45,
    passingScore: 18,
    isActive: true,
};

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export default function JobPostingsManager({ onToast, onJobsChange }) {
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_JOB);

    // Day 7: MCQ Question Bank & Gemini AI Generator state
    const [mcqJob, setMcqJob] = useState(null);
    const [mcqList, setMcqList] = useState([]);
    const [mcqLoading, setMcqLoading] = useState(false);
    const [generatingMcqs, setGeneratingMcqs] = useState(false);

    const loadJobs = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get('/admin/jobs');
            const list = res.data?.data || [];
            setJobs(list);
            onJobsChange?.(list);
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [onToast, onJobsChange]);

    useEffect(() => {
        loadJobs();
    }, [loadJobs]);

    useEffect(() => {
        if (!modalOpen && !mcqJob) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setModalOpen(false);
                setMcqJob(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [modalOpen, mcqJob]);

    const openCreate = () => {
        setEditingId(null);
        setForm(EMPTY_JOB);
        setModalOpen(true);
    };

    const openEdit = (job) => {
        setEditingId(job._id);
        setForm({
            title: job.title || '',
            department: job.department || 'Engineering',
            experienceLevel: job.experienceLevel || '1–3 Years',
            locationType: job.locationType || 'Remote / Hybrid',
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
        setModalOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            const totalQuestions = Math.max(1, Number(form.totalQuestions) || 25);
            const durationMinutes = Math.max(1, Number(form.durationMinutes) || 45);
            const passingScore = Math.min(
                totalQuestions,
                Math.max(1, Number(form.passingScore) || 18)
            );

            const payload = {
                title: form.title.trim(),
                department: form.department.trim(),
                experienceLevel: form.experienceLevel.trim(),
                locationType: form.locationType.trim() || 'Remote / Hybrid',
                description: form.description.trim(),
                requiredSkills: parseTags(form.requiredSkillsText),
                eligibilityCriteria: form.eligibilityCriteria.trim(),
                totalQuestions,
                durationMinutes,
                passingScore,
                isActive: Boolean(form.isActive),
            };

            if (editingId) {
                await api.put(`/admin/jobs/${editingId}`, payload);
                onToast?.('success', 'Job posting updated.');
            } else {
                await api.post('/admin/jobs', payload);
                onToast?.('success', 'Job posting created.');
            }

            setModalOpen(false);
            await loadJobs();
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        }
    };

    const handleToggleActive = async (id) => {
        try {
            await api.patch(`/admin/jobs/${id}/toggle`);
            onToast?.('success', 'Job status updated.');
            await loadJobs();
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this job posting permanently?')) return;
        try {
            await api.delete(`/admin/jobs/${id}`);
            onToast?.('success', 'Job posting deleted.');
            await loadJobs();
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        }
    };

    // --- Day 7: MCQ Handlers ---
    const openJobMcqDrawer = async (job) => {
        setMcqJob(job);
        setMcqList([]);
        setMcqLoading(true);
        try {
            const res = await api.get(`/admin/jobs/${job._id}/mcqs`);
            setMcqList(res.data?.data || []);
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        } finally {
            setMcqLoading(false);
        }
    };

    const handleGenerateMcqs = async (replaceExisting = false) => {
        if (!mcqJob) return;
        const count = Number(mcqJob.totalQuestions) || 25;
        if (
            replaceExisting &&
            !window.confirm(
                `Replace all existing AI-generated MCQs for this role with a fresh set of ${count}?`
            )
        ) {
            return;
        }

        setGeneratingMcqs(true);
        try {
            const res = await api.post(`/admin/jobs/${mcqJob._id}/mcqs/generate`, {
                count,
                replaceExisting,
            });
            setMcqList(res.data?.data || []);
            onToast?.('success', res.data?.message || `Generated ${count} MCQs.`);
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        } finally {
            setGeneratingMcqs(false);
        }
    };

    const handleDeleteMcq = async (mcqId) => {
        if (!window.confirm('Delete this question from the bank?')) return;
        try {
            await api.delete(`/admin/mcqs/${mcqId}`);
            setMcqList((prev) => prev.filter((q) => q._id !== mcqId));
            onToast?.('success', 'Question deleted.');
        } catch (err) {
            onToast?.('error', getErrorMessage(err));
        }
    };

    return (
        <>
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900">Job Postings</h2>
                        <p className="text-sm text-slate-500">
                            Create open roles, configure MCQ count and exam duration, manage AI question banks, and toggle visibility.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openCreate}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                        + New Job Posting
                    </button>
                </div>

                {loading && jobs.length === 0 ? (
                    <p className="px-6 py-8 text-center text-sm text-slate-500">
                        Loading job postings...
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 uppercase">
                                <tr>
                                    <th className="px-6 py-3">Role</th>
                                    <th className="px-6 py-3">Department &amp; Mode</th>
                                    <th className="px-6 py-3">Skills</th>
                                    <th className="px-6 py-3">Exam &amp; Cutoff</th>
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
                                            <div>{job.totalQuestions || 25} MCQs · {job.durationMinutes || 45}m</div>
                                            <div className="text-xs text-slate-500">
                                                Cutoff: {job.passingScore} / {job.totalQuestions || 25}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <button
                                                type="button"
                                                onClick={() => handleToggleActive(job._id)}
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
                                                onClick={() => openJobMcqDrawer(job)}
                                                className="mr-3 font-medium text-indigo-600 hover:underline"
                                            >
                                                MCQs ({job.totalQuestions || 25})
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => openEdit(job)}
                                                className="mr-3 font-medium text-blue-600 hover:underline"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(job._id)}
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

            {/* CREATE / EDIT JOB MODAL */}
            {modalOpen && (
                <div
                    onClick={() => setModalOpen(false)}
                    className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <h3 className="text-lg font-bold text-slate-900">
                            {editingId ? 'Edit Job Posting' : 'Create Job Posting'}
                        </h3>

                        <form onSubmit={handleSave} className="mt-4 space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Role Title *
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        placeholder="Full-Stack MERN Engineer"
                                        value={form.title}
                                        onChange={(e) => setForm({ ...form, title: e.target.value })}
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
                                        value={form.department}
                                        onChange={(e) =>
                                            setForm({ ...form, department: e.target.value })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Experience Level *
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        placeholder="1–3 Years"
                                        value={form.experienceLevel}
                                        onChange={(e) =>
                                            setForm({ ...form, experienceLevel: e.target.value })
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
                                        value={form.locationType}
                                        onChange={(e) =>
                                            setForm({ ...form, locationType: e.target.value })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Total MCQs *
                                    </label>
                                    <input
                                        required
                                        type="number"
                                        min={1}
                                        max={100}
                                        value={form.totalQuestions}
                                        onChange={(e) =>
                                            setForm({ ...form, totalQuestions: e.target.value })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Exam Duration (Minutes) *
                                    </label>
                                    <input
                                        required
                                        type="number"
                                        min={1}
                                        max={240}
                                        value={form.durationMinutes}
                                        onChange={(e) =>
                                            setForm({ ...form, durationMinutes: e.target.value })
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Passing Score (out of {form.totalQuestions || 25}) *
                                    </label>
                                    <input
                                        required
                                        type="number"
                                        min={1}
                                        max={form.totalQuestions || 25}
                                        value={form.passingScore}
                                        onChange={(e) =>
                                            setForm({ ...form, passingScore: e.target.value })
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
                                    value={form.requiredSkillsText}
                                    onChange={(e) =>
                                        setForm({ ...form, requiredSkillsText: e.target.value })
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
                                    value={form.eligibilityCriteria}
                                    onChange={(e) =>
                                        setForm({ ...form, eligibilityCriteria: e.target.value })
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
                                    value={form.description}
                                    onChange={(e) =>
                                        setForm({ ...form, description: e.target.value })
                                    }
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>

                            <label className="flex items-center gap-2 text-sm text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={form.isActive}
                                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                                />
                                Publish immediately as Active (visible on public Hiring board)
                            </label>

                            <div className="flex justify-end gap-2 pt-3">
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
                                    {editingId ? 'Save Changes' : 'Publish Job Posting'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* DAY 7: GEMINI AI MCQ QUESTION BANK MODAL */}
            {mcqJob && (
                <div
                    onClick={() => setMcqJob(null)}
                    className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-xl"
                    >
                        {/* Header */}
                        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
                            <div>
                                <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
                                    Gemini AI Screening Bank
                                </p>
                                <h3 className="text-lg font-bold text-slate-900">
                                    {mcqJob.title} · {mcqList.length} Questions Saved (Target: {mcqJob.totalQuestions || 25})
                                </h3>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    disabled={generatingMcqs}
                                    onClick={() => handleGenerateMcqs(false)}
                                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                                >
                                    {generatingMcqs
                                        ? 'Generating with Gemini...'
                                        : `+ Generate ${mcqJob.totalQuestions || 25} MCQs`}
                                </button>

                                {mcqList.length > 0 && (
                                    <button
                                        type="button"
                                        disabled={generatingMcqs}
                                        onClick={() => handleGenerateMcqs(true)}
                                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
                                    >
                                        Replace AI Set
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setMcqJob(null)}
                                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Close
                                </button>
                            </div>
                        </div>

                        {/* Body */}
                        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                            {mcqLoading ? (
                                <p className="py-12 text-center text-sm text-slate-500">
                                    Loading question bank...
                                </p>
                            ) : generatingMcqs && mcqList.length === 0 ? (
                                <p className="py-12 text-center text-sm text-indigo-600">
                                    Generating {mcqJob.totalQuestions || 25} role-specific MCQs with Gemini AI. This usually takes 5–10 seconds...
                                </p>
                            ) : mcqList.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
                                    <p className="text-sm font-medium text-slate-700">
                                        No screening questions in this job&apos;s bank yet.
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Click &ldquo;+ Generate {mcqJob.totalQuestions || 25} MCQs&rdquo; to create medium-difficulty questions tailored to{' '}
                                        {mcqJob.title}.
                                    </p>
                                </div>
                            ) : (
                                mcqList.map((q, index) => (
                                    <div
                                        key={q._id}
                                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-800">
                                                    Q{index + 1}
                                                </span>
                                                <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                                                    {q.topic || 'General'}
                                                </span>
                                                <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                                                    Answer: {q.correctOption}
                                                </span>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => handleDeleteMcq(q._id)}
                                                className="text-xs font-medium text-red-600 hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </div>

                                        <p className="mt-2.5 text-sm font-medium text-slate-900">
                                            {q.questionText}
                                        </p>

                                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                            {(q.options || []).map((opt, optIdx) => {
                                                const letter = OPTION_LABELS[optIdx];
                                                const isCorrect = q.correctOption === letter;
                                                return (
                                                    <div
                                                        key={optIdx}
                                                        className={`rounded-lg border px-3 py-2 text-xs ${isCorrect
                                                                ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-900'
                                                                : 'border-slate-200 bg-white text-slate-700'
                                                            }`}
                                                    >
                                                        <span className="mr-1.5 font-bold">{letter}.</span>
                                                        {opt}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}