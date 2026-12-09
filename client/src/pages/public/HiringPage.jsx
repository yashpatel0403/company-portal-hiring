import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api from '../../api/axios';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const SESSION_STORAGE_KEY = 'novastack_screening_session_v1';
const DEFAULT_SLOTS = [
    '09:00 AM - 10:00 AM',
    '10:00 AM - 11:00 AM',
    '11:00 AM - 12:00 PM',
    '12:00 PM - 01:00 PM',
    '01:00 PM - 02:00 PM',
    '02:00 PM - 03:00 PM',
    '03:00 PM - 04:00 PM',
    '04:00 PM - 05:00 PM',
];

function getTodayDateString() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function formatCountdown(remainingMs) {
    const safeMs = Math.max(0, remainingMs);
    const totalSeconds = Math.floor(safeMs / 1000);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getFileServerBaseUrl() {
    const base = api.defaults?.baseURL || 'http://localhost:5000/api';
    return base.replace(/\/api\/?$/, '');
}

export default function HiringPage() {
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Step 1: Role details modal
    const [selectedJob, setSelectedJob] = useState(null);

    // Step 2: Candidate registration + OTP + Resume + 9 AM - 5 PM slot booking modal
    const [setupJob, setSetupJob] = useState(null);
    const [candidateName, setCandidateName] = useState('');
    const [candidateEmail, setCandidateEmail] = useState('');
    const [candidatePhone, setCandidatePhone] = useState('');
    const [resumeFile, setResumeFile] = useState(null);

    // Email OTP verification state
    const [otpInput, setOtpInput] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [otpVerified, setOtpVerified] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [verifyingOtp, setVerifyingOtp] = useState(false);
    const [otpNotice, setOtpNotice] = useState('');

    // Slot state
    const [slotDate, setSlotDate] = useState(getTodayDateString);
    const [slots, setSlots] = useState(
        DEFAULT_SLOTS.map((slotLabel) => ({ slotLabel, booked: false }))
    );
    const [selectedSlot, setSelectedSlot] = useState('09:00 AM - 10:00 AM');
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [startingExam, setStartingExam] = useState(false);
    const [setupError, setSetupError] = useState('');

    // Step 3: Active proctored assessment
    const [session, setSession] = useState(null);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [selectedAnswers, setSelectedAnswers] = useState({});
    const [visitedIndices, setVisitedIndices] = useState(() => new Set([0]));
    const [remainingMs, setRemainingMs] = useState(0);
    const [submittingExam, setSubmittingExam] = useState(false);
    const [examResult, setExamResult] = useState(null);
    const [examError, setExamError] = useState('');

    // Confirm completion modal
    const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);

    // Proctoring state
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [warningBanner, setWarningBanner] = useState('');
    const [warningCount, setWarningCount] = useState(0);
    const lastViolationAtRef = useRef(0);

    const fetchPublicJobs = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const res = await api.get('/jobs');
            const list = Array.isArray(res.data?.data) ? res.data.data : [];
            setJobs(
                list.filter((job) => (job.isActive !== undefined ? Boolean(job.isActive) : true))
            );
        } catch (err) {
            setError(
                err?.response?.data?.message || err?.message || 'Failed to load job openings.'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPublicJobs();
    }, [fetchPublicJobs]);

    // Restore active exam session on page refresh if still unexpired
    useEffect(() => {
        try {
            const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
            if (!raw) return;
            const saved = JSON.parse(raw);
            if (saved?.session && !saved?.examResult) {
                const expMs = new Date(saved.session.expiresAt).getTime();
                if (expMs > Date.now()) {
                    setSession(saved.session);
                    setCurrentIdx(Number(saved.currentIdx) || 0);
                    setSelectedAnswers(saved.selectedAnswers || {});
                    setVisitedIndices(
                        new Set(Array.isArray(saved.visitedIndices) ? saved.visitedIndices : [0])
                    );
                    setWarningCount(Number(saved.warningCount) || 0);
                    setRemainingMs(Math.max(0, expMs - Date.now()));
                } else {
                    sessionStorage.removeItem(SESSION_STORAGE_KEY);
                }
            }
        } catch {
            // Ignore storage errors
        }
    }, []);

    // Persist active exam answers & navigation state in sessionStorage
    useEffect(() => {
        if (!session) {
            sessionStorage.removeItem(SESSION_STORAGE_KEY);
            return;
        }
        try {
            sessionStorage.setItem(
                SESSION_STORAGE_KEY,
                JSON.stringify({
                    session,
                    currentIdx,
                    selectedAnswers,
                    visitedIndices: [...visitedIndices],
                    warningCount,
                    examResult,
                })
            );
        } catch {
            // Ignore quota errors
        }
    }, [session, currentIdx, selectedAnswers, visitedIndices, warningCount, examResult]);

    const loadSlotsForDate = useCallback(async (jobId, dateStr) => {
        if (!jobId || !dateStr) return;
        setLoadingSlots(true);
        try {
            const res = await api.get('/screening/slots', {
                params: { jobId, date: dateStr },
            });
            const fetchedSlots = Array.isArray(res.data?.slots) ? res.data.slots : [];
            if (fetchedSlots.length > 0) {
                setSlots(fetchedSlots);
                const firstAvailable = fetchedSlots.find((s) => !s.booked);
                if (firstAvailable) {
                    setSelectedSlot(firstAvailable.slotLabel);
                }
            }
        } catch {
            setSlots(DEFAULT_SLOTS.map((slotLabel) => ({ slotLabel, booked: false })));
        } finally {
            setLoadingSlots(false);
        }
    }, []);

    const handleOpenSetup = (job) => {
        setSelectedJob(null);
        setSetupJob(job);
        setSetupError('');
        setOtpInput('');
        setOtpSent(false);
        setOtpVerified(false);
        setOtpNotice('');
        setResumeFile(null);
        const today = getTodayDateString();
        setSlotDate(today);
        loadSlotsForDate(job._id, today);
    };

    const handleEmailChange = (val) => {
        setCandidateEmail(val);
        setOtpVerified(false);
        setOtpSent(false);
        setOtpNotice('');
    };

    const handleSendOtp = async () => {
        if (!candidateEmail.trim()) {
            setSetupError('Please enter your email address before sending OTP.');
            return;
        }
        setSendingOtp(true);
        setSetupError('');
        setOtpNotice('');
        try {
            const res = await api.post('/screening/send-otp', {
                email: candidateEmail.trim(),
                jobTitle: setupJob?.title || '',
            });
            setOtpSent(true);
            const devInfo = res.data?.devOtp ? ` (Dev OTP: ${res.data.devOtp})` : '';
            setOtpNotice(`${res.data?.message || 'OTP sent to your email.'}${devInfo}`);
        } catch (err) {
            setSetupError(
                err?.response?.data?.message || err?.message || 'Failed to send OTP.'
            );
        } finally {
            setSendingOtp(false);
        }
    };

    const handleVerifyOtp = async () => {
        if (!otpInput.trim()) {
            setSetupError('Please enter the 6-digit OTP.');
            return;
        }
        setVerifyingOtp(true);
        setSetupError('');
        try {
            const res = await api.post('/screening/verify-otp', {
                email: candidateEmail.trim(),
                otp: otpInput.trim(),
            });
            if (res.data?.verified) {
                setOtpVerified(true);
                setOtpNotice('Email verified.');
            }
        } catch (err) {
            setSetupError(
                err?.response?.data?.message || err?.message || 'Invalid OTP.'
            );
        } finally {
            setVerifyingOtp(false);
        }
    };

    const handleSlotDateChange = (nextDate) => {
        setSlotDate(nextDate);
        if (setupJob?._id) {
            loadSlotsForDate(setupJob._id, nextDate);
        }
    };

    const handleDownloadIcs = () => {
        if (!session?.calendar?.icsContent) return;
        const blob = new Blob([session.calendar.icsContent], {
            type: 'text/calendar;charset=utf-8',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = session.calendar.icsFilename || 'screening-slot.ics';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const requestExamFullscreen = async () => {
        try {
            if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
                await document.documentElement.requestFullscreen();
            }
        } catch {
            // Browser may block fullscreen if gesture context is lost
        }
    };

    const exitExamFullscreen = async () => {
        try {
            if (document.fullscreenElement && document.exitFullscreen) {
                await document.exitFullscreen();
            }
        } catch {
            // Ignore exit errors
        }
    };

    const handleStartScreening = async (e) => {
        e.preventDefault();
        if (!setupJob) return;

        if (!otpVerified) {
            setSetupError('Please verify your email address using OTP before starting.');
            return;
        }

        setStartingExam(true);
        setSetupError('');
        try {
            await requestExamFullscreen();

            const formData = new FormData();
            formData.append('jobId', setupJob._id);
            formData.append('candidateName', candidateName.trim());
            formData.append('candidateEmail', candidateEmail.trim());
            formData.append('candidatePhone', candidatePhone.trim());
            formData.append('slotDate', slotDate);
            formData.append('slotLabel', selectedSlot);
            if (resumeFile) {
                formData.append('resume', resumeFile);
            }

            const res = await api.post('/screening/start', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const data = res.data?.data;
            if (!data || !Array.isArray(data.questions) || data.questions.length === 0) {
                throw new Error('Could not generate screening questions for this role.');
            }

            const expiresTime = new Date(data.expiresAt).getTime();
            setSession(data);
            setCurrentIdx(0);
            setSelectedAnswers({});
            setVisitedIndices(new Set([0]));
            setRemainingMs(Math.max(0, expiresTime - Date.now()));
            setExamResult(null);
            setExamError('');
            setWarningBanner('');
            setWarningCount(0);
            setConfirmFinishOpen(false);
            setSetupJob(null);
            setIsFullscreen(Boolean(document.fullscreenElement));
        } catch (err) {
            setSetupError(
                err?.response?.data?.message ||
                err?.message ||
                'Failed to generate questions and start screening.'
            );
        } finally {
            setStartingExam(false);
        }
    };

    const handleSubmitExam = useCallback(
        async (reason = 'manual') => {
            if (!session || submittingExam || examResult) return;
            setConfirmFinishOpen(false);
            setSubmittingExam(true);
            setExamError('');

            try {
                const res = await api.post(`/screening/${session.attemptId}/submit`, {
                    answers: selectedAnswers,
                    reason,
                });
                setExamResult(res.data?.data || null);
                sessionStorage.removeItem(SESSION_STORAGE_KEY);
                await exitExamFullscreen();
            } catch (err) {
                setExamError(
                    err?.response?.data?.message ||
                    err?.message ||
                    'Failed to submit screening answers.'
                );
            } finally {
                setSubmittingExam(false);
            }
        },
        [session, submittingExam, examResult, selectedAnswers]
    );

    const recordViolation = useCallback(
        async (type, message) => {
            if (!session || examResult || submittingExam) return;

            const now = Date.now();
            if (now - lastViolationAtRef.current < 1500) return;
            lastViolationAtRef.current = now;

            try {
                const res = await api.post(`/screening/${session.attemptId}/violation`, {
                    type,
                    message,
                });
                const info = res.data?.data || {};
                const nextWarnings = Number(info.warningCount ?? warningCount + 1);
                const maxWarnings = Number(info.maxWarnings ?? 2);

                setWarningCount(nextWarnings);
                setWarningBanner(
                    `Warning ${nextWarnings}/${maxWarnings}: ${message} (3rd violation auto-submits the exam.)`
                );

                if (info.shouldAutoSubmit || nextWarnings > maxWarnings) {
                    handleSubmitExam('proctoring_limit');
                }
            } catch {
                setWarningBanner(`Proctoring alert: ${message}`);
            }
        },
        [session, examResult, submittingExam, warningCount, handleSubmitExam]
    );

    // Timer synced to backend expiresAt
    useEffect(() => {
        if (!session || examResult) return;

        const expiresAtMs = new Date(session.expiresAt).getTime();
        const tick = () => {
            const diff = expiresAtMs - Date.now();
            setRemainingMs(Math.max(0, diff));
            if (diff <= 0) {
                handleSubmitExam('timer_expired');
            }
        };

        tick();
        const intervalId = setInterval(tick, 1000);
        return () => clearInterval(intervalId);
    }, [session, examResult, handleSubmitExam]);

    // Proctoring listeners active only during live exam
    useEffect(() => {
        if (!session || examResult) return;

        const handleFullscreenChange = () => {
            const activeFs = Boolean(document.fullscreenElement);
            setIsFullscreen(activeFs);
            if (!activeFs) {
                recordViolation(
                    'fullscreen_exit',
                    'Full-screen mode was exited. Please return to full-screen immediately.'
                );
            }
        };

        const handleVisibilityChange = () => {
            if (document.hidden) {
                recordViolation(
                    'tab_switch',
                    'Tab switch or window minimization detected during the assessment.'
                );
            }
        };

        const handleWindowBlur = () => {
            recordViolation(
                'window_blur',
                'Browser window lost focus. Stay on the assessment screen.'
            );
        };

        const handleResizeSplitScreen = () => {
            if (document.fullscreenElement) return;
            const widthRatio = window.innerWidth / (window.screen?.availWidth || window.innerWidth);
            const heightRatio =
                window.innerHeight / (window.screen?.availHeight || window.innerHeight);
            if (widthRatio < 0.78 || heightRatio < 0.72) {
                recordViolation(
                    'split_screen',
                    'Split-screen or resized browser window detected. Restore full screen.'
                );
            }
        };

        const blockClipboardOrContext = (e) => {
            e.preventDefault();
            recordViolation(
                'shortcut_blocked',
                'Copy, paste, cut, or right-click is disabled during the assessment.'
            );
        };

        const blockShortcutKeys = (e) => {
            const key = String(e.key || '').toLowerCase();
            const ctrlOrMeta = e.ctrlKey || e.metaKey;
            const isDevTools =
                key === 'f12' ||
                (ctrlOrMeta && e.shiftKey && ['i', 'j', 'c'].includes(key)) ||
                (ctrlOrMeta && key === 'u');
            const isClipboardCombo = ctrlOrMeta && ['c', 'v', 'x', 'a'].includes(key);

            if (isDevTools || isClipboardCombo) {
                e.preventDefault();
                recordViolation(
                    'shortcut_blocked',
                    'Restricted keyboard shortcut detected during the assessment.'
                );
            }
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('blur', handleWindowBlur);
        window.addEventListener('resize', handleResizeSplitScreen);
        document.addEventListener('copy', blockClipboardOrContext);
        document.addEventListener('cut', blockClipboardOrContext);
        document.addEventListener('paste', blockClipboardOrContext);
        document.addEventListener('contextmenu', blockClipboardOrContext);
        window.addEventListener('keydown', blockShortcutKeys);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('blur', handleWindowBlur);
            window.removeEventListener('resize', handleResizeSplitScreen);
            document.removeEventListener('copy', blockClipboardOrContext);
            document.removeEventListener('cut', blockClipboardOrContext);
            document.removeEventListener('paste', blockClipboardOrContext);
            document.removeEventListener('contextmenu', blockClipboardOrContext);
            window.removeEventListener('keydown', blockShortcutKeys);
        };
    }, [session, examResult, recordViolation]);

    const syncAnswersToBackend = useCallback(
        async (nextAnswers) => {
            if (!session?.attemptId || examResult) return;
            try {
                await api.post(`/screening/${session.attemptId}/progress`, {
                    answers: nextAnswers,
                });
            } catch {
                // Local sessionStorage still keeps answers safe
            }
        },
        [session, examResult]
    );

    const goToQuestion = (nextIndex) => {
        if (!session) return;
        const bounded = Math.min(Math.max(nextIndex, 0), session.questions.length - 1);
        setCurrentIdx(bounded);
        setVisitedIndices((prev) => {
            const copy = new Set(prev);
            copy.add(bounded);
            return copy;
        });
    };

    const handleSelectOption = (questionIndex, optionLetter) => {
        if (examResult) return;
        setSelectedAnswers((prev) => {
            const updated = { ...prev, [questionIndex]: optionLetter };
            syncAnswersToBackend(updated);
            return updated;
        });
    };

    const handleClearOption = (questionIndex) => {
        if (examResult) return;
        setSelectedAnswers((prev) => {
            const updated = { ...prev };
            delete updated[questionIndex];
            syncAnswersToBackend(updated);
            return updated;
        });
    };

    const handleExitExam = () => {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        setSession(null);
        setExamResult(null);
        setExamError('');
        setWarningBanner('');
        setWarningCount(0);
        setConfirmFinishOpen(false);
        setCurrentIdx(0);
        setSelectedAnswers({});
        setVisitedIndices(new Set([0]));
    };

    const answeredCount = useMemo(
        () => Object.keys(selectedAnswers).length,
        [selectedAnswers]
    );

    const renderCalendarButtons = () => {
        if (!session?.calendar) return null;
        return (
            <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                    type="button"
                    onClick={handleDownloadIcs}
                    className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
                >
                    Download .ics
                </button>
                {session.calendar.googleCalendarUrl && (
                    <a
                        href={session.calendar.googleCalendarUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 font-medium text-blue-700 hover:bg-blue-100"
                    >
                        Google Calendar
                    </a>
                )}
                {session.calendar.outlookCalendarUrl && (
                    <a
                        href={session.calendar.outlookCalendarUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700 hover:bg-indigo-100"
                    >
                        Outlook
                    </a>
                )}
            </div>
        );
    };

    // --- ACTIVE PROCTORED SCREENING VIEW ---
    if (session) {
        const questions = session.questions || [];
        const currentQuestion = questions[currentIdx];
        const isLastQuestion = currentIdx === questions.length - 1;

        if (examResult) {
            return (
                <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs space-y-5">
                        <span
                            className={`inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase ${examResult.passed
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                                }`}
                        >
                            {examResult.passed ? 'Shortlisted for Next Round' : 'Screening Completed'}
                        </span>

                        <h1 className="text-3xl font-bold text-slate-950">
                            Your Score: {examResult.score} / {examResult.totalQuestions}
                        </h1>

                        <p className="text-sm text-slate-600">{examResult.message}</p>

                        <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700 space-y-1">
                            <p>
                                Candidate: <strong>{session.candidateName}</strong> ({session.candidateEmail})
                            </p>
                            <p>
                                Role: <strong>{session.jobTitle}</strong> · Cutoff:{' '}
                                <strong>{examResult.passingScore}</strong> / {examResult.totalQuestions}
                            </p>
                            <p>
                                Proctoring Warnings Logged: <strong>{examResult.warningCount ?? 0}</strong>
                            </p>
                            {session.resumeUrl && (
                                <p>
                                    Resume:{' '}
                                    <a
                                        href={`${getFileServerBaseUrl()}${session.resumeUrl}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="font-semibold text-blue-600 hover:underline"
                                    >
                                        View Uploaded Resume
                                    </a>
                                </p>
                            )}
                        </div>

                        <div className="flex justify-center">{renderCalendarButtons()}</div>

                        <button
                            type="button"
                            onClick={handleExitExam}
                            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                        >
                            Back to Hiring Page
                        </button>
                    </div>
                </section>
            );
        }

        return (
            <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 select-none">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-xs">
                    <div>
                        <p className="text-xs font-semibold tracking-wider text-blue-600 uppercase">
                            Proctored Assessment · {session.candidateName} · {session.bookedSlot?.slotLabel}
                        </p>
                        <h1 className="text-xl font-bold text-slate-950">{session.jobTitle}</h1>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                        {renderCalendarButtons()}

                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                            Warnings: {warningCount} / {session.maxWarnings ?? 2}
                        </span>

                        <div className="text-right">
                            <p className="text-[11px] font-semibold text-slate-400 uppercase">
                                Time Remaining
                            </p>
                            <p className="font-mono text-lg font-bold text-slate-950">
                                {formatCountdown(remainingMs)}
                            </p>
                        </div>
                    </div>
                </div>

                {(!isFullscreen || warningBanner) && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                        <div>
                            <strong>Proctoring Notice:</strong>{' '}
                            {warningBanner ||
                                'Full-screen mode is required for this assessment. Please stay in full-screen.'}
                        </div>
                        {!isFullscreen && (
                            <button
                                type="button"
                                onClick={requestExamFullscreen}
                                className="rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                            >
                                Enter Full Screen
                            </button>
                        )}
                    </div>
                )}

                {examError && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                        {examError}
                    </div>
                )}

                <div className="mt-6 grid gap-6 lg:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2 flex flex-col justify-between">
                        <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                                <div className="flex items-center gap-2">
                                    <span className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-bold text-white">
                                        Question {currentIdx + 1} of {questions.length}
                                    </span>
                                    {currentQuestion?.topic && (
                                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                                            {currentQuestion.topic}
                                        </span>
                                    )}
                                </div>

                                {selectedAnswers[currentIdx] && (
                                    <button
                                        type="button"
                                        onClick={() => handleClearOption(currentIdx)}
                                        className="text-xs font-medium text-slate-500 hover:text-slate-800"
                                    >
                                        Clear choice
                                    </button>
                                )}
                            </div>

                            <h2 className="mt-5 text-lg font-semibold leading-relaxed text-slate-900">
                                {currentQuestion?.questionText}
                            </h2>

                            <div className="mt-5 space-y-3">
                                {(currentQuestion?.options || []).map((optText, optIdx) => {
                                    const letter = OPTION_LETTERS[optIdx];
                                    const isPicked = selectedAnswers[currentIdx] === letter;
                                    return (
                                        <button
                                            key={letter}
                                            type="button"
                                            onClick={() => handleSelectOption(currentIdx, letter)}
                                            className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition ${isPicked
                                                ? 'border-blue-600 bg-blue-50 font-medium text-blue-950'
                                                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                                                }`}
                                        >
                                            <span
                                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${isPicked
                                                    ? 'bg-blue-600 text-white'
                                                    : 'bg-slate-100 text-slate-700'
                                                    }`}
                                            >
                                                {letter}
                                            </span>
                                            <span className="pt-0.5">{optText}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-4">
                            <button
                                type="button"
                                disabled={currentIdx === 0}
                                onClick={() => goToQuestion(currentIdx - 1)}
                                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                            >
                                ← Previous
                            </button>

                            {isLastQuestion ? (
                                <button
                                    type="button"
                                    disabled={submittingExam}
                                    onClick={() => setConfirmFinishOpen(true)}
                                    className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                                >
                                    Finish
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => goToQuestion(currentIdx + 1)}
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                                >
                                    Next →
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs h-fit">
                        <h3 className="text-sm font-bold text-slate-900">Question Palette</h3>
                        <p className="mt-1 text-xs text-slate-500">
                            Answered: <strong>{answeredCount}</strong> / {questions.length}
                        </p>

                        <div className="mt-4 grid grid-cols-5 gap-2">
                            {questions.map((_, idx) => {
                                const isAnswered = Boolean(selectedAnswers[idx]);
                                const isVisited = visitedIndices.has(idx);
                                const isCurrent = currentIdx === idx;

                                let paletteStyle = 'border-slate-200 bg-slate-50 text-slate-700';
                                if (isAnswered) {
                                    paletteStyle =
                                        'border-emerald-300 bg-emerald-100 text-emerald-900 font-semibold';
                                } else if (isVisited) {
                                    paletteStyle = 'border-rose-300 bg-rose-100 text-rose-900 font-medium';
                                }

                                return (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => goToQuestion(idx)}
                                        className={`h-9 rounded-lg border text-xs transition ${paletteStyle} ${isCurrent ? 'ring-2 ring-blue-600 ring-offset-1' : ''
                                            }`}
                                    >
                                        {idx + 1}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                            <div className="flex items-center gap-2">
                                <span className="h-3.5 w-3.5 rounded border border-emerald-300 bg-emerald-100" />
                                <span>Answered</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="h-3.5 w-3.5 rounded border border-rose-300 bg-rose-100" />
                                <span>Visited / Unanswered</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="h-3.5 w-3.5 rounded border border-slate-200 bg-slate-50" />
                                <span>Not Visited</span>
                            </div>
                        </div>
                    </div>
                </div>

                {confirmFinishOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                        <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
                            <h3 className="text-xl font-bold text-slate-950">
                                Complete Assessment?
                            </h3>
                            <p className="text-sm text-slate-600">
                                You have answered <strong>{answeredCount}</strong> out of{' '}
                                <strong>{questions.length}</strong> questions ({questions.length - answeredCount}{' '}
                                unanswered). Once submitted, your answers cannot be changed.
                            </p>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    disabled={submittingExam}
                                    onClick={() => setConfirmFinishOpen(false)}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Review Answers
                                </button>
                                <button
                                    type="button"
                                    disabled={submittingExam}
                                    onClick={() => handleSubmitExam('manual')}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                                >
                                    {submittingExam ? 'Submitting...' : 'Confirm & Submit'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </section>
        );
    }

    // --- PUBLIC JOB OPENINGS LIST ---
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
                            Open positions, 1-hour interview slots (9:00 AM – 5:00 PM), and proctored MCQ screening.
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
                                    {selectedJob.department || 'Engineering'} ·{' '}
                                    {selectedJob.locationType || 'Remote / Hybrid'}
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
                                onClick={() => handleOpenSetup(selectedJob)}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                            >
                                Start Screening Setup
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Candidate Setup + OTP + Resume + 9:00 AM - 5:00 PM Slot Booking Modal */}
            {setupJob && (
                <div
                    onClick={() => !startingExam && setSetupJob(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <p className="text-xs font-semibold tracking-wider text-blue-600 uppercase">
                            Slot Booking &amp; Screening Setup
                        </p>
                        <h3 className="mt-1 text-xl font-bold text-slate-900">{setupJob.title}</h3>
                        <p className="mt-1 text-xs text-slate-500">
                            Verify email via OTP, upload resume (PDF/DOC/DOCX), and select a 1-hour slot (9:00 AM – 5:00 PM). Max 2 proctoring warnings (3rd violation auto-submits).
                        </p>

                        {setupError && (
                            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                                {setupError}
                            </div>
                        )}

                        {otpNotice && (
                            <div
                                className={`mt-3 rounded-lg border px-3 py-2 text-xs ${otpVerified
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                                    : 'border-blue-200 bg-blue-50 text-blue-900'
                                    }`}
                            >
                                {otpNotice}
                            </div>
                        )}

                        <form onSubmit={handleStartScreening} className="mt-4 space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-700">Full Name *</label>
                                <input
                                    required
                                    type="text"
                                    value={candidateName}
                                    onChange={(e) => setCandidateName(e.target.value)}
                                    placeholder="Enter your full name"
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">
                                    Email Address * {otpVerified && <span className="text-emerald-700 font-semibold">(Verified)</span>}
                                </label>
                                <div className="mt-1 flex gap-2">
                                    <input
                                        required
                                        type="email"
                                        value={candidateEmail}
                                        onChange={(e) => handleEmailChange(e.target.value)}
                                        placeholder="you@example.com"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                    <button
                                        type="button"
                                        disabled={sendingOtp || !candidateEmail.trim()}
                                        onClick={handleSendOtp}
                                        className="shrink-0 rounded-lg border border-blue-600 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                                    >
                                        {sendingOtp ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP'}
                                    </button>
                                </div>
                            </div>

                            {otpSent && !otpVerified && (
                                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                                    <label className="block text-xs font-medium text-slate-700">
                                        Enter 6-Digit OTP *
                                    </label>
                                    <div className="mt-1.5 flex gap-2">
                                        <input
                                            type="text"
                                            maxLength={6}
                                            value={otpInput}
                                            onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                                            placeholder="123456"
                                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tracking-widest"
                                        />
                                        <button
                                            type="button"
                                            disabled={verifyingOtp || otpInput.length < 4}
                                            onClick={handleVerifyOtp}
                                            className="shrink-0 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                        >
                                            {verifyingOtp ? 'Verifying...' : 'Verify OTP'}
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="grid sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Phone Number
                                    </label>
                                    <input
                                        type="tel"
                                        value={candidatePhone}
                                        onChange={(e) => setCandidatePhone(e.target.value)}
                                        placeholder="+91 98765 43210"
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Resume / CV (PDF, DOC, DOCX)
                                    </label>
                                    <input
                                        type="file"
                                        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                        onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs file:mr-2 file:rounded file:border-0 file:bg-slate-100 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                                    />
                                    {resumeFile && (
                                        <p className="mt-1 truncate text-[11px] text-slate-600">
                                            Selected: <strong>{resumeFile.name}</strong>
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        Interview Date *
                                    </label>
                                    <input
                                        required
                                        type="date"
                                        min={getTodayDateString()}
                                        value={slotDate}
                                        onChange={(e) => handleSlotDateChange(e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        1-Hour Slot (9 AM – 5 PM) *
                                    </label>
                                    <select
                                        disabled={loadingSlots}
                                        value={selectedSlot}
                                        onChange={(e) => setSelectedSlot(e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                                    >
                                        {slots.map((s) => (
                                            <option key={s.slotLabel} value={s.slotLabel} disabled={s.booked}>
                                                {s.slotLabel} {s.booked ? '(Booked)' : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    disabled={startingExam}
                                    onClick={() => setSetupJob(null)}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={startingExam}
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                                >
                                    {startingExam ? 'Generating Questions...' : 'Book Slot & Begin'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}