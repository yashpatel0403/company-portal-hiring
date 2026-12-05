import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, FolderKanban, ArrowRight } from 'lucide-react';
import api from '../../api/axios';

const CATEGORIES = [
    'All',
    'Web Development',
    'Mobile Apps',
    'UI/UX Design',
    'Cloud & DevOps',
    'AI Solutions',
];

const FALLBACK_PROJECTS = [
    {
        _id: 'p1',
        title: 'FinLedger Multi-Tenant Billing Portal',
        category: 'Web Development',
        clientName: 'FinLedger Systems',
        problemStatement:
            'Manual invoice reconciliation and delayed client reporting slowed monthly finance close across three regional offices.',
        solutionSummary:
            'Built a role-based web portal with automated ledger exports, audit trails, and real-time payment status tracking.',
        techStack: ['React', 'Node.js', 'Express', 'MongoDB'],
        liveUrl: 'https://example.com/finledger',
    },
    {
        _id: 'p2',
        title: 'CarePulse Field Nurse Companion',
        category: 'Mobile Apps',
        clientName: 'CarePulse Health',
        problemStatement:
            'Home-care coordinators lost visit notes when working inside low-connectivity buildings.',
        solutionSummary:
            'Shipped a mobile workflow with local draft caching, automatic background sync, and structured care checklists.',
        techStack: ['React Native', 'Expo', 'REST APIs', 'Tailwind'],
        liveUrl: 'https://example.com/carepulse',
    },
    {
        _id: 'p3',
        title: 'HireScreen Structured Assessment Engine',
        category: 'AI Solutions',
        clientName: 'NovaStack Talent Ops',
        problemStatement:
            'Early technical screening required manual question authoring, ad-hoc interview scheduling, and spreadsheet tracking.',
        solutionSummary:
            'Integrated role-tailored MCQ generation, 9:00 AM – 5:00 PM slot locking, 45-minute timers, and proctoring event logs.',
        techStack: ['React', 'Node.js', 'MongoDB', 'Gemini API'],
        liveUrl: 'https://example.com/hirescreen',
    },
    {
        _id: 'p4',
        title: 'CloudGrid Zero-Downtime Release Pipeline',
        category: 'Cloud & DevOps',
        clientName: 'CloudGrid Commerce',
        problemStatement:
            'Manual server deployments caused occasional downtime and configuration drift between staging and production.',
        solutionSummary:
            'Standardized environment templates, automated build checks, and health-monitored rollouts with fast rollback support.',
        techStack: ['Docker', 'CI/CD', 'Nginx', 'Monitoring'],
        liveUrl: '',
    },
];

export default function PortfolioPage() {
    const [projects, setProjects] = useState(FALLBACK_PROJECTS);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let active = true;
        setLoading(true);

        const params = selectedCategory !== 'All' ? { category: selectedCategory } : {};

        api
            .get('/portfolio', { params })
            .then((res) => {
                if (!active) return;
                const apiItems = res.data?.data;
                if (Array.isArray(apiItems) && apiItems.length > 0) {
                    setProjects(apiItems);
                } else if (selectedCategory === 'All') {
                    setProjects(FALLBACK_PROJECTS);
                } else {
                    const filteredFallback = FALLBACK_PROJECTS.filter(
                        (item) => item.category === selectedCategory
                    );
                    setProjects(filteredFallback);
                }
            })
            .catch(() => {
                if (!active) return;
                if (selectedCategory === 'All') {
                    setProjects(FALLBACK_PROJECTS);
                } else {
                    setProjects(
                        FALLBACK_PROJECTS.filter((item) => item.category === selectedCategory)
                    );
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [selectedCategory]);

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-10">
            <div className="max-w-3xl space-y-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                    <FolderKanban className="w-3.5 h-3.5" />
                    Portfolio &amp; Case Studies
                </span>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950">
                    Selected client builds &amp; outcomes
                </h1>
                <p className="text-slate-600 text-base leading-relaxed">
                    Filter by discipline to inspect real problem statements, technical solutions, stacks, and
                    live deployments.
                </p>
            </div>

            {/* Category Filter Bar */}
            <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((category) => (
                    <button
                        key={category}
                        type="button"
                        onClick={() => setSelectedCategory(category)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${selectedCategory === category
                                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                    >
                        {category}
                    </button>
                ))}
            </div>

            {/* Case Study Cards */}
            {loading ? (
                <div className="grid md:grid-cols-2 gap-6">
                    {[1, 2].map((n) => (
                        <div
                            key={n}
                            className="h-64 rounded-xl border border-slate-200 bg-white p-6 animate-pulse"
                        />
                    ))}
                </div>
            ) : projects.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
                    <p className="text-base font-bold text-slate-900">
                        No case studies in &ldquo;{selectedCategory}&rdquo; yet
                    </p>
                    <p className="text-sm text-slate-600">
                        Switch categories or reach out to discuss a custom project in this area.
                    </p>
                </div>
            ) : (
                <div className="grid md:grid-cols-2 gap-6">
                    {projects.map((project) => (
                        <article
                            key={project._id}
                            className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-5 hover:border-blue-300 transition-colors"
                        >
                            <div className="space-y-4">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="px-2.5 py-1 rounded-md bg-blue-50 text-[#2563EB] text-xs font-semibold border border-blue-100">
                                        {project.category}
                                    </span>
                                    {project.clientName && (
                                        <span className="text-xs text-slate-500 font-medium">
                                            {project.clientName}
                                        </span>
                                    )}
                                </div>

                                <h2 className="text-xl font-bold text-slate-950">{project.title}</h2>

                                <div className="space-y-2.5 text-sm">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                            Problem Statement
                                        </p>
                                        <p className="text-slate-600 leading-relaxed mt-0.5">
                                            {project.problemStatement}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                            Solution
                                        </p>
                                        <p className="text-slate-700 leading-relaxed mt-0.5">
                                            {project.solutionSummary}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4 pt-4 border-t border-slate-100">
                                <div className="flex flex-wrap gap-1.5">
                                    {(project.techStack || []).map((tech) => (
                                        <span
                                            key={tech}
                                            className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-mono-num font-medium"
                                        >
                                            {tech}
                                        </span>
                                    ))}
                                </div>

                                <div className="flex items-center justify-between gap-4">
                                    {project.liveUrl ? (
                                        <a
                                            href={project.liveUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
                                        >
                                            <span>Live Preview</span>
                                            <ExternalLink className="w-4 h-4" />
                                        </a>
                                    ) : (
                                        <span className="text-xs text-slate-400">Internal / Enterprise Deployment</span>
                                    )}

                                    <Link
                                        to={`/contact?service=${encodeURIComponent(project.category)}`}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-950"
                                    >
                                        <span>Similar build</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </Link>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}