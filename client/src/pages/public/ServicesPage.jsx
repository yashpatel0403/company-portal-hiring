import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';
import api from '../../api/axios';

export default function ServicesPage() {
    const [services, setServices] = useState([]);
    const [selectedTitle, setSelectedTitle] = useState('All');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        setLoading(true);

        api
            .get('/services')
            .then((res) => {
                if (!active) return;
                const items = Array.isArray(res.data?.data) ? res.data.data : [];
                setServices(items);
            })
            .catch(() => {
                if (active) setServices([]);
            })
            .finally(() => {
                if (active) setLoading(false);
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

            {!loading && services.length > 0 && (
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
            )}

            {loading ? (
                <div className="grid md:grid-cols-2 gap-6">
                    {[1, 2].map((n) => (
                        <div
                            key={n}
                            className="h-56 rounded-xl border border-slate-200 bg-white p-6 animate-pulse"
                        />
                    ))}
                </div>
            ) : visibleServices.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
                    <p className="text-base font-bold text-slate-900">No services published yet</p>
                    <p className="text-sm text-slate-600">
                        Services added in the Admin panel will appear here automatically.
                    </p>
                </div>
            ) : (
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
            )}
        </div>
    );
}