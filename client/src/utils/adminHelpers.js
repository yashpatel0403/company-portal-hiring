export const STATUS_BADGES = {
    new: 'bg-blue-100 text-blue-800 border-blue-200',
    in_progress: 'bg-amber-100 text-amber-800 border-amber-200',
    quoted: 'bg-purple-100 text-purple-800 border-purple-200',
    closed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export const PORTFOLIO_CATEGORIES = [
    'Web Development',
    'Mobile Apps',
    'UI/UX Design',
    'Cloud & DevOps',
    'AI Solutions',
];

export const toSlug = (text = '') =>
    text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

export const parseTags = (text = '') =>
    text
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

export const getErrorMessage = (err, fallback = 'Something went wrong.') =>
    err?.response?.data?.message || err?.message || fallback;