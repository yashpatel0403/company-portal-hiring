import React, { useCallback, useEffect, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function HiringPage() {
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedJob, setSelectedJob] = useState(null);

    const fetchPublicJobs = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const endpoints = ['/jobs', '/hiring/jobs'];
            let loaded = null;
            let lastMessage = 'Unable to load open positions.';

            for (const endpoint of endpoints) {
                const res = await fetch(`${API_BASE}${endpoint}`);
                const data = await res.json().catch(() => ({}));
                if (res.ok) {
                    const list = Array.isArray(data)
                        ? data
                        : Array.isArray(data.data)
                            ? data.data
                            : Array.isArray(data.jobs)
                                ? data.jobs
                                : [];
                    loaded = list.filter((job) =>
                        job.isActive !== undefined ? Boolean(job.isActive) : true
                    );
                    break;
                }
                lastMessage = data.message || `Request failed (${res.status})`;
            }

            if (!loaded) {
                throw new Error(lastMessage);
            }

            setJobs(loaded);
        } catch (err) {
            setError(err.message || 'Failed to load job openings.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPublicJobs();
    }, [fetchPublicJobs]);

    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setSelectedJob(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    return (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                        <span className="text-xs font-semibold tracking-wider text-blue-600 uppercase">
                            Public Portal · Careers
                        </span>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-950">
                            Hiring &amp; Assessments
                        </h1>
                        <p className="max-w-2xl text-sm text-slate-600">
                            Open positions, 1-hour interview slots (9:00 AM – 5:00 PM), and 25-MCQ screening.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={fetchPublicJobs}
                        className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                        Refresh Openings
                    </button>
                </div>

                {loading && (
                    <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
                        Loading open positions...
                    </div>
                )}

                {!loading && error && (
                    <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
                        <p className="font-semibold">Could not load job openings</p>
                        <p className="mt-1">{error}</p>
                    </div>
                )}

                {!loading && !error && jobs.length === 0 && (
                    <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
                        <p className="text-sm font-medium text-slate-800">
                            No active job openings right now.
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Check back soon or verify that your backend <code>/api/jobs</code> route returns active jobs.
                        </p>
                    </div>
                )}

                {!loading && !error && jobs.length > 0 && (
                    <div className="mt-8 grid gap-5 md:grid-cols-2">
                        {jobs.map((job) => {
                            const skills = Array.isArray(job.requiredSkills) ? job.requiredSkills : [];
                            return (
                                <article
                                    key={job._id || job.id || job.title}
                                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-blue-300"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                                    Open Role
                                                </span>
                                                <h2 className="mt-2 text-xl font-bold text-slate-900">
                                                    {job.title}
                                                </h2>
                                                <p className="mt-0.5 text-xs text-slate-500">
                                                    {job.department || 'Engineering'} · {job.locationType || 'Remote / Hybrid'}
                                                </p>
                                            </div>
                                            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                                                {job.experienceLevel || 'Open Level'}
                                            </span>
                                        </div>

                                        {job.description && (
                                            <p className="mt-4 line-clamp-3 text-sm text-slate-600">
                                                {job.description}
                                            </p>
                                        )}

                                        {skills.length > 0 && (
                                            <div className="mt-4 flex flex-wrap gap-1.5">
                                                {skills.map((skill, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700"
                                                    >
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                                        <div className="text-xs text-slate-500">
                                            Screening:{' '}
                                            <strong className="text-slate-800">
                                                {job.totalQuestions || 25} MCQs
                                            </strong>{' '}
                                            · {job.durationMinutes || 45}m · Cutoff{' '}
                                            <strong className="text-slate-800">
                                                {job.passingScore ?? 18}/{job.totalQuestions || 25}
                                            </strong>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => setSelectedJob(job)}
                                            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                                        >
                                            View &amp; Apply
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Role Details Modal */}
            {selectedJob && (
                <div
                    onClick={() => setSelectedJob(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <span className="text-xs font-semibold tracking-wider text-blue-600 uppercase">
                                    {selectedJob.department || 'Engineering'} · {selectedJob.locationType || 'Remote / Hybrid'}
                                </span>
                                <h3 className="mt-1 text-2xl font-bold text-slate-900">
                                    {selectedJob.title}
                                </h3>
                                <p className="mt-1 text-xs text-slate-500">
                                    Experience: {selectedJob.experienceLevel || 'Not specified'} · Screening:{' '}
                                    {selectedJob.totalQuestions || 25} MCQs ({selectedJob.durationMinutes || 45} mins, cutoff{' '}
                                    {selectedJob.passingScore ?? 18})
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedJob(null)}
                                className="rounded-lg px-2.5 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100"
                            >
                                ✕
                            </button>
                        </div>

                        {selectedJob.eligibilityCriteria && (
                            <div className="mt-5">
                                <h4 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Eligibility Criteria
                                </h4>
                                <p className="mt-1.5 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                                    {selectedJob.eligibilityCriteria}
                                </p>
                            </div>
                        )}

                        <div className="mt-5">
                            <h4 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                Role Description
                            </h4>
                            <p className="mt-1.5 text-sm whitespace-pre-line text-slate-700">
                                {selectedJob.description || 'No additional description provided.'}
                            </p>
                        </div>

                        {Array.isArray(selectedJob.requiredSkills) && selectedJob.requiredSkills.length > 0 && (
                            <div className="mt-5">
                                <h4 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Required Skills
                                </h4>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                    {selectedJob.requiredSkills.map((skill, idx) => (
                                        <span
                                            key={idx}
                                            className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700"
                                        >
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                            <button
                                type="button"
                                onClick={() => setSelectedJob(null)}
                                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedJob(null)}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                            >
                                Start 25-MCQ Screening
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}