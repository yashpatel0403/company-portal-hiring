import { Link } from 'react-router-dom';
import { Compass, Users, ShieldCheck, GitBranch, ArrowRight } from 'lucide-react';

const LEADERSHIP = [
    {
        name: 'Siddharth Verma',
        role: 'Founder & Principal Architect',
        focus: 'Distributed systems, MERN platform architecture, and technical standards.',
    },
    {
        name: 'Meera Kulkarni',
        role: 'Head of Product & Design',
        focus: 'User research, design systems, and high-clarity operational workflows.',
    },
    {
        name: 'Kabir Malhotra',
        role: 'Director of Engineering & Delivery',
        focus: 'Release reliability, automated testing, and structured hiring operations.',
    },
];

const METHODOLOGY = [
    {
        step: '01',
        title: 'Scope & Architecture',
        detail: 'Clarify goals, data models, edge cases, and milestones before writing production code.',
    },
    {
        step: '02',
        title: 'Iterative Sprint Delivery',
        detail: 'Ship working increments in short cycles with clear demos and testable APIs.',
    },
    {
        step: '03',
        title: 'Quality & Security Checks',
        detail: 'Validate inputs, enforce role access, test edge cases, and monitor performance.',
    },
    {
        step: '04',
        title: 'Launch & Continuous Care',
        detail: 'Deploy cleanly, document handoffs, and support ongoing feature iterations.',
    },
];

export default function AboutPage() {
    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-16">
            {/* Mission & Culture */}
            <section className="grid lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                        <Compass className="w-3.5 h-3.5" />
                        About NovaStack
                    </span>
                    <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950">
                        Mission-driven engineering with zero fluff
                    </h1>
                    <p className="text-slate-600 text-base leading-relaxed">
                        Our mission is to help businesses launch dependable web, mobile, and AI-enabled
                        software while giving technical candidates a fair, transparent, and well-structured
                        hiring experience.
                    </p>
                </div>

                <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-3">
                    <div className="flex items-center gap-2 text-slate-900 font-bold">
                        <ShieldCheck className="w-5 h-5 text-[#2563EB]" />
                        <h2>Work Culture</h2>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                        We value ownership, written clarity, respectful code reviews, and focused deep work
                        over noisy status meetings. Every engineer and designer is accountable for both code
                        quality and user impact.
                    </p>
                </div>
            </section>

            {/* Development Methodology */}
            <section className="space-y-6">
                <div className="flex items-center gap-2">
                    <GitBranch className="w-5 h-5 text-[#2563EB]" />
                    <h2 className="text-2xl font-bold text-slate-950">Development Methodology</h2>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {METHODOLOGY.map((item) => (
                        <div key={item.step} className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                            <span className="text-xs font-mono-num font-bold text-[#2563EB]">STEP {item.step}</span>
                            <h3 className="text-base font-bold text-slate-950">{item.title}</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Leadership Team */}
            <section className="space-y-6">
                <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#2563EB]" />
                    <h2 className="text-2xl font-bold text-slate-950">Leadership Team</h2>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                    {LEADERSHIP.map((leader) => (
                        <article key={leader.name} className="rounded-xl border border-slate-200 bg-white p-6 space-y-2">
                            <h3 className="text-lg font-bold text-slate-950">{leader.name}</h3>
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                                {leader.role}
                            </p>
                            <p className="text-sm text-slate-600 leading-relaxed pt-1">{leader.focus}</p>
                        </article>
                    ))}
                </div>
            </section>

            {/* Bottom CTA */}
            <div className="rounded-2xl border border-slate-200 bg-white p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-bold text-slate-950">Building a product or looking for your next role?</h2>
                    <p className="text-sm text-slate-600 mt-1">
                        Start a project conversation or check out our open positions and screening schedule.
                    </p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <Link
                        to="/contact"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700"
                    >
                        <span>Get a Quote</span>
                        <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                        to="/hiring"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-100 text-slate-800 text-sm font-semibold hover:bg-slate-200"
                    >
                        <span>View Openings</span>
                    </Link>
                </div>
            </div>
        </div>
    );
}