import { API_BASE_URL } from '../config/api';
import { useState } from 'react';
import { Mail, KeyRound, ArrowRight, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { useToast } from '../components/ui/ToastProvider';
import { InlineError } from '../components/ui/InlineError';
import { formatNetworkError, parseApiError } from '../utils/apiError';

export default function Login() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devCodeHint, setDevCodeHint] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; otp?: string }>({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldErrors({ email: 'Please enter a valid email address.' });
      return;
    }
    setFieldErrors({});
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/Otp/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.message || 'Unable to send OTP.');
      }

      setOtpSent(true);
      setDevCodeHint(data?.code ? `Dev OTP: ${data.code}` : '');
      toast.success('If your email is registered, a 6-digit OTP has been sent to your Gmail.', 'OTP Sent');
    } catch (err: unknown) {
      const msg = formatNetworkError(err, 'Unable to send OTP right now.');
      setError(msg);
      toast.error(msg, 'OTP Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(otp.trim())) {
      setFieldErrors({ otp: 'Please enter the 6-digit OTP sent to your email.' });
      return;
    }
    setFieldErrors({});
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/Otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code: otp.trim() })
      });

      if (!response.ok) {
        const parsed = await parseApiError(response, 'Invalid or expired OTP.');
        throw new Error(parsed.message);
      }

      const data = await response.json();
      localStorage.setItem('token', data.accessToken);
      localStorage.setItem('userRole', data.role);
      if (data.hostelId) {
        localStorage.setItem('hostelId', data.hostelId);
      } else {
        localStorage.removeItem('hostelId');
      }

      toast.success('Signed in successfully.', 'Welcome back');

      if (data.role === 'Admin' || data.role === 'Staff' || data.role === 'SuperAdmin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/resident/portal');
      }
    } catch (err: unknown) {
      const msg = formatNetworkError(err, 'Unable to verify OTP right now.');
      setError(msg);
      toast.error(msg, 'Verification Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page" style={{ position: 'relative' }}>
      <div style={{ position: 'fixed', top: '-10%', left: '-5%', width: 500, height: 500, background: 'var(--accent-primary)', filter: 'blur(200px)', opacity: 0.15, borderRadius: '50%', zIndex: -1 }} />
      <div style={{ position: 'fixed', bottom: '-10%', right: '-5%', width: 600, height: 600, background: 'var(--accent-secondary)', filter: 'blur(150px)', opacity: 0.15, borderRadius: '50%', zIndex: -1 }} />

      <div className="glass-panel animate-fade-in auth-card">
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
            <Logo size={52} />
          </div>
          <h2 style={{ fontSize: '2rem', marginBottom: 8 }}>Sign In with Email OTP</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            {otpSent
              ? `Enter the 6-digit OTP sent to ${email}`
              : 'Enter your registered email for Admin or Resident access'}
          </p>
        </div>

        {error && (
          <div style={{ padding: 14, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: 12, marginBottom: 20, border: '1px solid rgba(239, 68, 68, 0.2)', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}

        {devCodeHint && (
          <div style={{ padding: 10, background: 'rgba(16, 185, 129, 0.12)', color: '#10b981', borderRadius: 10, marginBottom: 18, fontSize: '0.85rem', textAlign: 'center', fontWeight: 600 }}>
            {devCodeHint}
          </div>
        )}

        {!otpSent ? (
          <form onSubmit={handleSendOtp} noValidate>
            <div className="input-group">
              <label>Email Address</label>
              <div style={{ position: 'relative' }}>
                <div style={{ position: 'absolute', top: 14, left: 16, color: 'var(--text-secondary)' }}><Mail size={20} /></div>
                <input
                  type="email"
                  className={`input-field ${fieldErrors.email ? 'input-invalid' : ''}`}
                  placeholder="you@gmail.com"
                  style={{ paddingLeft: 48 }}
                  value={email}
                  onChange={e => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors({});
                  }}
                  required
                />
              </div>
              <InlineError message={fieldErrors.email} />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '14px', fontSize: '1.02rem', marginTop: 8, gap: 8 }}
              disabled={loading}
            >
              {loading ? 'Sending OTP...' : 'Send 6-Digit OTP'} <ArrowRight size={18} />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} noValidate>
            <div className="input-group">
              <label>6-Digit Email OTP</label>
              <div style={{ position: 'relative' }}>
                <div style={{ position: 'absolute', top: 14, left: 16, color: 'var(--text-secondary)' }}><KeyRound size={20} /></div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className={`input-field ${fieldErrors.otp ? 'input-invalid' : ''}`}
                  placeholder="Enter 6-digit code"
                  style={{ paddingLeft: 48, letterSpacing: '0.25em', fontWeight: 700 }}
                  value={otp}
                  onChange={e => {
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (fieldErrors.otp) setFieldErrors({});
                  }}
                  required
                />
              </div>
              <InlineError message={fieldErrors.otp} />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '14px', fontSize: '1.02rem', marginTop: 8 }}
              disabled={loading}
            >
              {loading ? 'Verifying...' : 'Verify & Sign In'}
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-glass"
                style={{ fontSize: '0.82rem', padding: '7px 12px' }}
                onClick={() => {
                  setOtpSent(false);
                  setOtp('');
                  setDevCodeHint('');
                  setError('');
                }}
              >
                Change Email
              </button>
              <button
                type="button"
                className="btn btn-glass"
                style={{ fontSize: '0.82rem', padding: '7px 12px', gap: 6 }}
                disabled={loading}
                onClick={() => handleSendOtp()}
              >
                <RefreshCw size={13} /> Resend OTP
              </button>
            </div>
          </form>
        )}

        <div style={{ textAlign: 'center', marginTop: 28, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Need an Admin account? <a href="/register" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>Register Hostel Admin</a>
        </div>
      </div>
    </div>
  );
}
