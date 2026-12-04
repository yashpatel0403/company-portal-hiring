import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';
import api from '../../api/axios';

const DEFAULT_SERVICES = [
    {
        _id: 'web',
        title: 'Web Development',
        summary: 'Full-stack web applications, customer portals, and admin consoles.',
        description:
            'Architecting responsive frontends and resilient REST/GraphQL backends with clean authentication, role permissions, and database indexing.',
        techStack: ['React', 'Next.js', 'Node.js', 'Express', 'MongoDB'],
    },
    {
        _id: 'mobile',
        title: 'Mobile Apps',
        summary: 'Cross-platform mobile apps built for smooth performance and reliability.',
        description:
            'Delivering native-feel mobile experiences with offline sync, push notifications, biometric/OTP flows, and store-ready builds.',
        techStack: ['React Native', 'Expo', 'TypeScript', 'REST APIs'],
    },
    {
        _id: 'uiux',
        title: 'UI/UX Design',
        summary: 'Design systems, wireframes, interactive prototypes, and accessible interfaces.',
        description:
            'Translating complex workflows into clear user journeys, component libraries, and distraction-free focus workspaces.',
        techStack: ['Figma', 'Design Tokens', 'Tailwind CSS', 'WCAG AA'],
    },
    {
        _id: 'cloud',
        title: 'Cloud & DevOps',
        summary: 'Automated CI/CD pipelines, containerized deployments, and monitoring.',
        description:
            'Hardening production environments with zero-downtime releases, automated backups, environment isolation, and uptime alerting.',
        techStack: ['Docker', 'GitHub Actions', 'AWS / Render', 'Nginx'],
    },
    {
        _id: 'ai',
        title: 'AI Solutions',
        summary: 'LLM integrations, automated content/assessment pipelines, and smart search.',
        description:
            'Embedding structured AI generation, validation guardrails, and automated reporting directly into business operations.',
        techStack: ['Gemini API', 'Structured JSON', 'Prompt Guardrails', 'Webhooks'],
    },
];

export default function ServicesPage() {
    const [services, setServices] = useState(DEFAULT_SERVICES);
    const [selectedTitle, setSelectedTitle] = useState('All');

    useEffect(() => {
        let active = true;
        api
            .get('/services')
            .then((res) => {
                if (active && Array.isArray(res.data?.data) && res.data.data.length > 0) {
                    setServices(res.data.data);
                }
            })
            .catch(() => {
                // Fallback services active until DB is seeded
            });
        return () => {
            active = false;
        };
    }, []);

    const filterOptions = ['All', ...services.map((s) => s.title)];
    const visibleServices =
        selectedTitle === 'All'
            ? services
            : services.filter((item) => item.title === selectedTitle);

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-10">
            <div className="max-w-3xl space-y-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                    <Layers className="w-3.5 h-3.5" />
                    Services &amp; Tech Stack
                </span>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950">
                    Capabilities built for production workloads
                </h1>
                <p className="text-slate-600 text-base leading-relaxed">
                    Explore how we design, build, ship, and automate software across web, mobile, UI/UX,
                    cloud infrastructure, and AI.
                </p>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap gap-2">
                {filterOptions.map((option) => (
                    <button
                        key={option}
                        type="button"
                        onClick={() => setSelectedTitle(option)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${selectedTitle === option
                                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                    >
                        {option}
                    </button>
                ))}
            </div>

            {/* Services Grid */}
            <div className="grid md:grid-cols-2 gap-6">
                {visibleServices.map((service) => (
                    <article
                        key={service._id}
                        className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-5"
                    >
                        <div className="space-y-2.5">
                            <h2 className="text-xl font-bold text-slate-950">{service.title}</h2>
                            <p className="text-sm font-medium text-slate-800">{service.summary}</p>
                            <p className="text-sm text-slate-600 leading-relaxed">{service.description}</p>
                        </div>

                        <div className="space-y-4 pt-4 border-t border-slate-100">
                            <div className="flex flex-wrap gap-1.5">
                                {(service.techStack || []).map((badge) => (
                                    <span
                                        key={badge}
                                        className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-mono-num font-medium"
                                    >
                                        {badge}
                                    </span>
                                ))}
                            </div>

                            <Link
                                to={`/contact?service=${encodeURIComponent(service.title)}`}
                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
                            >
                                <span>Request estimate for {service.title}</span>
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
}