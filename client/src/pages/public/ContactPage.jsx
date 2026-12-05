import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send, CheckCircle2, AlertCircle, Mail, Phone, MapPin } from 'lucide-react';
import api from '../../api/axios';

const SERVICE_OPTIONS = [
    'Web Development',
    'Mobile Apps',
    'UI/UX Design',
    'Cloud & DevOps',
    'AI Solutions',
    'Custom Software',
];

const BUDGET_OPTIONS = [
    '',
    '$5,000 – $15,000',
    '$15,000 – $35,000',
    '$35,000 – $75,000',
    '$75,000+',
];

const INITIAL_FORM = {
    fullName: '',
    email: '',
    phone: '',
    company: '',
    serviceInterest: 'Web Development',
    estimatedBudget: '',
    projectDetails: '',
};

export default function ContactPage() {
    const [searchParams] = useSearchParams();
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }

    useEffect(() => {
        const queryService = searchParams.get('service');
        if (queryService) {
            setFormData((prev) => ({
                ...prev,
                serviceInterest: SERVICE_OPTIONS.includes(queryService)
                    ? queryService
                    : 'Custom Software',
            }));
        }
    }, [searchParams]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFeedback(null);
        setSubmitting(true);

        try {
            const res = await api.post('/inquiries', formData);
            setFeedback({
                type: 'success',
                text: res.data?.message || 'Inquiry submitted successfully!',
            });
            setFormData((prev) => ({
                ...INITIAL_FORM,
                serviceInterest: prev.serviceInterest,
            }));
        } catch (err) {
            setFeedback({
                type: 'error',
                text:
                    err.response?.data?.message ||
                    'Could not submit your inquiry right now. Please check your inputs and try again.',
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
            <div className="grid lg:grid-cols-12 gap-10 items-start">
                {/* Left Info Column */}
                <div className="lg:col-span-5 space-y-6">
                    <div className="space-y-3">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                            Contact &amp; Get a Quote
                        </span>
                        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950">
                            Tell us about your project
                        </h1>
                        <p className="text-slate-600 text-base leading-relaxed">
                            Share your goals, timeline, and stack preferences. Every inquiry is stored directly in
                            our system so our engineering leads can review and respond with a tailored plan.
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 text-sm">
                        <div className="flex items-start gap-3">
                            <Mail className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                            <div>
                                <p className="font-semibold text-slate-900">Project Inquiries</p>
                                <p className="text-slate-600 font-mono-num">hello@novastack.io</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <Phone className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                            <div>
                                <p className="font-semibold text-slate-900">Response Window</p>
                                <p className="text-slate-600">Within 1 business day (Mon–Fri)</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <MapPin className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                            <div>
                                <p className="font-semibold text-slate-900">Delivery Model</p>
                                <p className="text-slate-600">Remote-first engineering pods across timezones</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Form Column */}
                <div className="lg:col-span-7">
                    <form
                        onSubmit={handleSubmit}
                        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 shadow-xs"
                    >
                        {feedback && (
                            <div
                                role="status"
                                className={`p-4 rounded-xl border text-sm flex items-start gap-2.5 ${feedback.type === 'success'
                                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                        : 'bg-rose-50 border-rose-200 text-rose-800'
                                    }`}
                            >
                                {feedback.type === 'success' ? (
                                    <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                                ) : (
                                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                                )}
                                <span>{feedback.text}</span>
                            </div>
                        )}

                        <div className="grid sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="fullName" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    Full Name *
                                </label>
                                <input
                                    id="fullName"
                                    name="fullName"
                                    type="text"
                                    required
                                    value={formData.fullName}
                                    onChange={handleChange}
                                    placeholder="Aarav Mehta"
                                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
                                />
                            </div>

                            <div>
                                <label htmlFor="email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    Work Email *
                                </label>
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    required
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="aarav@company.com"
                                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
                                />
                            </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    Phone Number *
                                </label>
                                <input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    required
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="+91 98765 43210"
                                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 font-mono-num focus:outline-none focus:border-[#2563EB]"
                                />
                            </div>

                            <div>
                                <label htmlFor="company" className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    Company / Organization
                                </label>
                                <input
                                    id="company"
                                    name="company"
                                    type="text"
                                    value={formData.company}
                                    onChange={handleChange}
                                    placeholder="Optional"
                                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
                                />
                            </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4">
                            <div>
                                <label
                                    htmlFor="serviceInterest"
                                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                                >
                                    Service Needed *
                                </label>
                                <select
                                    id="serviceInterest"
                                    name="serviceInterest"
                                    value={formData.serviceInterest}
                                    onChange={handleChange}
                                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#2563EB]"
                                >
                                    {SERVICE_OPTIONS.map((service) => (
                                        <option key={service} value={service}>
                                            {service}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="estimatedBudget"
                                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                                >
                                    Estimated Budget
                                </label>
                                <select
                                    id="estimatedBudget"
                                    name="estimatedBudget"
                                    value={formData.estimatedBudget}
                                    onChange={handleChange}
                                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#2563EB]"
                                >
                                    {BUDGET_OPTIONS.map((budget) => (
                                        <option key={budget || 'none'} value={budget}>
                                            {budget || 'Select budget range (optional)'}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="projectDetails"
                                className="block text-xs font-semibold text-slate-700 mb-1.5"
                            >
                                Project Scope &amp; Goals *
                            </label>
                            <textarea
                                id="projectDetails"
                                name="projectDetails"
                                rows={4}
                                required
                                value={formData.projectDetails}
                                onChange={handleChange}
                                placeholder="Describe what you want to build, key features, target launch window, or questions..."
                                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
                        >
                            <Send className="w-4 h-4" />
                            <span>{submitting ? 'Submitting...' : 'Submit Inquiry'}</span>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}