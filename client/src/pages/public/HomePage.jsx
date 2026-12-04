import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Quote, Sparkles } from 'lucide-react';
import api from '../../api/axios';

const METRICS = [
    { label: 'Projects Delivered', value: '140+' },
    { label: 'Client Satisfaction', value: '98.6%' },
    { label: 'Average Uptime SLA', value: '99.95%' },
    { label: 'Active Engineering Pods', value: '12' },
];

const FALLBACK_SERVICES = [
    {
        _id: 's1',
        title: 'Web Development',
        summary: 'Scalable SaaS platforms, portals, and high-throughput REST/GraphQL APIs.',
        techStack: ['React', 'Node.js', 'MongoDB', 'TypeScript'],
    },
    {
        _id: 's2',
        title: 'Mobile Apps',
        summary: 'Smooth iOS and Android applications engineered for offline resilience.',
        techStack: ['React Native', 'Expo', 'REST APIs', 'Push Alerts'],
    },
    {
        _id: 's3',
        title: 'AI Solutions',
        summary: 'Applied AI workflows, structured assessments, and smart automation.',
        techStack: ['Gemini API', 'Prompt Pipelines', 'Analytics', 'Webhooks'],
    },
];

const TESTIMONIALS = [
    {
        quote:
            'NovaStack rebuilt our customer portal and internal operations dashboard ahead of schedule with zero production regressions.',
        author: 'Rohan Deshmukh',
        role: 'VP of Engineering, FinLedger Systems',
    },
    {
        quote:
            'Their team combines sharp product engineering with disciplined delivery—our mobile conversion jumped noticeably after launch.',
        author: 'Ananya Nair',
        role: 'Product Lead, CarePulse Health',
    },
];

export default function HomePage() {
    const [featuredServices, setFeaturedServices] = useState(FALLBACK_SERVICES);

    useEffect(() => {
        let active = true;
        api
            .get('/services?featured=true')
            .then((res) => {
                if (active && Array.isArray(res.data?.data) && res.data.data.length > 0) {
                    setFeaturedServices(res.data.data.slice(0, 3));
                }
            })
            .catch(() => {
                // Keep fallback cards until backend seed data is populated
            });
        return () => {
            active = false;
        };
    }, []);

    return (
        <div>
            {/* Hero Banner */}
            <section className="pt-16 pb-14 border-b border-slate-200/80 bg-white">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
                    <div className="lg:col-span-7 space-y-6">
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[#2563EB] border border-blue-100">
                            <Sparkles className="w-3.5 h-3.5" />
                            Web, Mobile, Cloud &amp; AI Engineering
                        </span>
                        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-950 leading-[1.12]">
                            Custom software engineered for speed, clarity, and scale.
                        </h1>
                        <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                            We partner with growth-stage companies and enterprises to ship resilient web
                            applications, mobile products, and automated workflows backed by structured technical
                            talent screening.
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            <Link
                                to="/contact"
                                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] text-white font-semibold text-sm hover:bg-blue-700 transition-colors"
                            >
                                <span>Start a Project</span>
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                            <Link
                                to="/hiring"
                                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-slate-100 text-slate-800 font-semibold text-sm hover:bg-slate-200 transition-colors"
                            >
                                <span>Explore Careers</span>
                            </Link>
                        </div>
                    </div>

                    <div className="lg:col-span-5">
                        <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 space-y-5 shadow-xs">
                            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                        Delivery Snapshot
                                    </p>
                                    <p className="text-base font-bold text-slate-900 mt-0.5">
                                        Full-Lifecycle Product Pods
                                    </p>
                                </div>
                                <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-mono-num font-semibold border border-emerald-200">
                                    ACTIVE
                                </span>
                            </div>

                            <ul className="space-y-3 text-sm text-slate-700">
                                <li className="flex items-start gap-2.5">
                                    <CheckCircle2 className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                                    <span>Weekly sprint demos, transparent milestones, and clean Git workflows.</span>
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <CheckCircle2 className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                                    <span>Automated slot booking (9:00 AM – 5:00 PM) and proctored MCQ assessments.</span>
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <CheckCircle2 className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                                    <span>Production-ready MERN architectures with role-based admin controls.</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                {/* Key Metrics */}
                <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-12">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {METRICS.map((metric) => (
                            <div
                                key={metric.label}
                                className="rounded-xl border border-slate-200 bg-white p-5"
                            >
                                <p className="text-2xl sm:text-3xl font-bold text-slate-950 font-mono-num">
                                    {metric.value}
                                </p>
                                <p className="text-xs sm:text-sm text-slate-500 mt-1">{metric.label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Featured Services */}
            <section className="py-16">
                <div className="max-w-6xl mx-auto px-4 sm:px-6">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                                Featured Capabilities
                            </p>
                            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 mt-1">
                                Core engineering services
                            </h2>
                        </div>
                        <Link
                            to="/services"
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
                        >
                            <span>View all services</span>
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6">
                        {featuredServices.map((service) => (
                            <article
                                key={service._id}
                                className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between hover:border-blue-300 transition-colors"
                            >
                                <div>
                                    <h3 className="text-lg font-bold text-slate-950">{service.title}</h3>
                                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{service.summary}</p>
                                </div>
                                <div className="flex flex-wrap gap-1.5 mt-5 pt-4 border-t border-slate-100">
                                    {(service.techStack || []).slice(0, 4).map((tech) => (
                                        <span
                                            key={tech}
                                            className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-mono-num font-medium"
                                        >
                                            {tech}
                                        </span>
                                    ))}
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* Client Testimonials */}
            <section className="py-14 bg-white border-t border-slate-200">
                <div className="max-w-6xl mx-auto px-4 sm:px-6">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                        Client Trust
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 mt-1 mb-8">
                        What our partners say
                    </h2>

                    <div className="grid md:grid-cols-2 gap-6">
                        {TESTIMONIALS.map((item) => (
                            <blockquote
                                key={item.author}
                                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 flex flex-col justify-between"
                            >
                                <div>
                                    <Quote className="w-5 h-5 text-[#2563EB] mb-3" />
                                    <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                                        &ldquo;{item.quote}&rdquo;
                                    </p>
                                </div>
                                <footer className="mt-5 pt-4 border-t border-slate-200/80">
                                    <p className="text-sm font-bold text-slate-900">{item.author}</p>
                                    <p className="text-xs text-slate-500">{item.role}</p>
                                </footer>
                            </blockquote>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
}