import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../../api/axios';

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();

  const [step, setStep] = useState('credentials'); // 'credentials' | 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/admin';

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);

    try {
      const res = await api.post('/auth/login', { email, password });

      if (res.data?.otpRequired) {
        setStep('otp');
        setInfoMessage(
          res.data?.message || `6-digit OTP sent to ${res.data?.email || email}.`
        );
      } else if (res.data?.token) {
        localStorage.setItem('token', res.data.token);
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/auth/verify-otp', {
        email,
        otp: otp.trim(),
      });

      if (res.data?.token) {
        localStorage.setItem('token', res.data.token);
        navigate(redirectTo, { replace: true });
      } else {
        setError('Verification succeeded but no session token was returned.');
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      setInfoMessage(res.data?.message || 'A new 6-digit OTP has been sent.');
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not resend OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-brand">
          <span className="auth-brand-badge" aria-hidden="true">N</span>
          <span className="auth-brand-text">NovaStack<span>.</span></span>
        </Link>

        <span className="auth-eyebrow">Admin Console</span>
        <h1 className="auth-title">
          {step === 'credentials' ? 'Sign in to Workspace' : 'Verify Email OTP'}
        </h1>
        <p className="auth-subtitle">
          {step === 'credentials'
            ? 'Enter your admin credentials to receive a one-time email verification code.'
            : `Enter the 6-digit code sent to ${email}.`}
        </p>

        {infoMessage && (
          <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-800">
            {infoMessage}
          </div>
        )}
        {error && <div className="auth-error">{error}</div>}

        {step === 'credentials' ? (
          <form onSubmit={handleCredentialsSubmit} className="auth-form">
            <div className="auth-field">
              <label htmlFor="admin-email" className="auth-label">Admin Email</label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patelyashd0407@gmail.com"
                required
                className="auth-input"
              />
            </div>

            <div className="auth-field">
              <label htmlFor="admin-password" className="auth-label">Password</label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="auth-input"
              />
            </div>

            <button type="submit" disabled={loading} className="auth-submit">
              {loading ? 'Sending OTP...' : 'Continue & Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} className="auth-form">
            <div className="auth-field">
              <label htmlFor="admin-otp" className="auth-label">6-Digit OTP</label>
              <input
                id="admin-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                required
                className="auth-input tracking-widest font-mono"
              />
            </div>

            <button type="submit" disabled={loading || otp.length !== 6} className="auth-submit">
              {loading ? 'Verifying OTP...' : 'Verify & Sign In'}
            </button>

            <div className="flex items-center justify-between text-xs mt-3">
              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setOtp('');
                  setError('');
                  setInfoMessage('');
                }}
                className="text-slate-600 hover:text-slate-900 underline"
              >
                ← Change email / password
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleResendOtp}
                className="text-blue-600 hover:text-blue-800 font-medium underline"
              >
                Resend OTP
              </button>
            </div>
          </form>
        )}

        <div className="auth-footer">
          <Link to="/" className="auth-back-link">← Back to Public Portal</Link>
        </div>
      </div>
    </div>
  );
}