import { API_BASE_URL } from '../config/api';
import { useState } from 'react';
import { User, Mail, Phone, Scan, ChevronRight, KeyRound, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ui/ToastProvider';
import { InlineError } from '../components/ui/InlineError';
import { formatNetworkError, parseApiError } from '../utils/apiError';

export default function Register() {
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devCodeHint, setDevCodeHint] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    phoneNumber?: string;
    email?: string;
    otp?: string;
  }>({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const validateStep1 = () => {
    const next: { fullName?: string; phoneNumber?: string } = {};
    if (fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters.';
    }
    if (phoneNumber.replace(/\D/g, '').length < 7) {
      next.phoneNumber = 'Please enter a valid phone number.';
    }
    setFieldErrors(prev => ({ ...prev, ...next }));
    return Object.keys(next).length === 0;
  };

  const handleSendRegistrationOtp = async () => {
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldErrors(prev => ({ ...prev, email: 'Please enter a valid email address.' }));
      return;
    }
    setFieldErrors(prev => ({ ...prev, email: undefined }));
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/Otp/send-registration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || 'Unable to send verification OTP.');
      }
      setOtpSent(true);
      setVerificationToken('');
      setDevCodeHint(data?.code ? `Dev OTP: ${data.code}` : '');
      toast.success('Verification OTP sent to your email.', 'OTP Sent');
    } catch (err: unknown) {
      const msg = formatNetworkError(err, 'Unable to send verification OTP.');
      setError(msg);
      toast.error(msg, 'OTP Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRegistrationOtp = async () => {
    setError('');
    if (!/^\d{6}$/.test(otp.trim())) {
      setFieldErrors(prev => ({ ...prev, otp: 'Enter the 6-digit OTP.' }));
      return;
    }
    setFieldErrors(prev => ({ ...prev, otp: undefined }));
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/Otp/verify-registration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code: otp.trim() })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.verificationToken) {
        throw new Error(data?.message || 'Invalid or expired OTP.');
      }
      setVerificationToken(data.verificationToken);
      toast.success('Email verified! You can now create your Admin account.', 'Email Verified');
    } catch (err: unknown) {
      const msg = formatNetworkError(err, 'Unable to verify OTP.');
      setError(msg);
      toast.error(msg, 'Verification Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (step === 1) {
      if (validateStep1()) setStep(2);
      return;
    }

    if (!verificationToken) {
      setError('Please verify your email address with OTP before creating your account.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/Auth/register-admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phoneNumber: phoneNumber.trim(),
          emailVerificationToken: verificationToken
        })
      });

      if (!response.ok) {
        const parsed = await parseApiError(response, 'Failed to register admin account.');
        throw new Error(parsed.message);
      }

      toast.success('Admin account created! Sign in using Email + OTP.', 'Registration Complete');
      navigate('/login');
    } catch (err: unknown) {
      const msg = formatNetworkError(err, 'Unable to complete registration.');
      setError(msg);
      toast.error(msg, 'Registration Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page" style={{ position: 'relative' }}>
      <div style={{ position: 'fixed', top: '-10%', right: '-5%', width: 600, height: 600, background: 'var(--accent-primary)', filter: 'blur(200px)', opacity: 0.15, borderRadius: '50%', zIndex: -1 }} />
      <div style={{ position: 'fixed', bottom: '-10%', left: '-5%', width: 500, height: 500, background: 'var(--accent-secondary)', filter: 'blur(150px)', opacity: 0.15, borderRadius: '50%', zIndex: -1 }} />

      <div className="glass-panel animate-fade-in auth-split-card">
        <div className="auth-split-pane" style={{ background: 'rgba(255,255,255,0.02)', borderRight: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-primary)', borderRadius: 100, marginBottom: 30, fontWeight: 600 }}>
              <Scan size={18} />
              <span>Admin Onboarding</span>
            </div>
            <h2 style={{ fontSize: '2.5rem', marginBottom: 20 }}>Welcome to <br />Hostel<span className="text-gradient">io</span></h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', lineHeight: 1.7 }}>
              Verify your email with a one-time OTP, create your Admin account, and generate your hostel&apos;s onboarding QR code.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 20, marginTop: 40 }}>
            <div style={{ flex: 1, height: 4, background: step >= 1 ? 'var(--gradient-primary)' : 'rgba(255,255,255,0.1)', borderRadius: 4 }} />
            <div style={{ flex: 1, height: 4, background: step >= 2 ? 'var(--gradient-primary)' : 'rgba(255,255,255,0.1)', borderRadius: 4 }} />
          </div>
        </div>

        <div className="auth-split-pane">
          <h3 style={{ fontSize: '1.5rem', marginBottom: 24 }}>{step === 1 ? 'Personal Information' : 'Verify Your Email'}</h3>

          {error && (
            <div style={{ padding: 14, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: 12, marginBottom: 20, border: '1px solid rgba(239, 68, 68, 0.2)', fontSize: '0.9rem' }}>
              {error}
            </div>
          )}

          {devCodeHint && (
            <div style={{ padding: 10, background: 'rgba(16, 185, 129, 0.12)', color: '#10b981', borderRadius: 10, marginBottom: 16, fontSize: '0.85rem', fontWeight: 600 }}>
              {devCodeHint}
            </div>
          )}

          <form onSubmit={handleRegister} noValidate>
            {step === 1 ? (
              <div className="animate-fade-in">
                <div className="input-group">
                  <label>Full Name</label>
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', top: 14, left: 16, color: 'var(--text-secondary)' }}><User size={20} /></div>
                    <input
                      type="text"
                      className={`input-field ${fieldErrors.fullName ? 'input-invalid' : ''}`}
                      placeholder="John Doe"
                      style={{ paddingLeft: 48 }}
                      value={fullName}
                      onChange={e => {
                        setFullName(e.target.value);
                        if (fieldErrors.fullName) setFieldErrors(prev => ({ ...prev, fullName: undefined }));
                      }}
                      required
                    />
                  </div>
                  <InlineError message={fieldErrors.fullName} />
                </div>

                <div className="input-group">
                  <label>Phone Number</label>
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', top: 14, left: 16, color: 'var(--text-secondary)' }}><Phone size={20} /></div>
                    <input
                      type="tel"
                      className={`input-field ${fieldErrors.phoneNumber ? 'input-invalid' : ''}`}
                      placeholder="+91 9876543210"
                      style={{ paddingLeft: 48 }}
                      value={phoneNumber}
                      onChange={e => {
                        setPhoneNumber(e.target.value);
                        if (fieldErrors.phoneNumber) setFieldErrors(prev => ({ ...prev, phoneNumber: undefined }));
                      }}
                      required
                    />
                  </div>
                  <InlineError message={fieldErrors.phoneNumber} />
                </div>
              </div>
            ) : (
              <div className="animate-fade-in">
                <div className="input-group">
                  <label>Email Address</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                      <div style={{ position: 'absolute', top: 14, left: 16, color: 'var(--text-secondary)' }}><Mail size={20} /></div>
                      <input
                        type="email"
                        className={`input-field ${fieldErrors.email ? 'input-invalid' : ''}`}
                        placeholder="admin@gmail.com"
                        style={{ paddingLeft: 48 }}
                        value={email}
                        disabled={Boolean(verificationToken)}
                        onChange={e => {
                          setEmail(e.target.value);
                          setOtpSent(false);
                          setVerificationToken('');
                          if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: undefined }));
                        }}
                        required
                      />
                    </div>
                    {!verificationToken && (
                      <button
                        type="button"
                        className="btn btn-glass"
                        disabled={loading}
                        onClick={handleSendRegistrationOtp}
                        style={{ whiteSpace: 'nowrap' }}
                      >
                        {otpSent ? 'Resend OTP' : 'Send OTP'}
                      </button>
                    )}
                  </div>
                  <InlineError message={fieldErrors.email} />
                </div>

                {otpSent && !verificationToken && (
                  <div className="input-group">
                    <label>Enter 6-Digit Email OTP</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <div style={{ position: 'relative', flex: 1 }}>
                        <div style={{ position: 'absolute', top: 14, left: 16, color: 'var(--text-secondary)' }}><KeyRound size={20} /></div>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          className={`input-field ${fieldErrors.otp ? 'input-invalid' : ''}`}
                          placeholder="6-digit OTP"
                          style={{ paddingLeft: 48, letterSpacing: '0.2em', fontWeight: 700 }}
                          value={otp}
                          onChange={e => {
                            setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                            if (fieldErrors.otp) setFieldErrors(prev => ({ ...prev, otp: undefined }));
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={loading}
                        onClick={handleVerifyRegistrationOtp}
                      >
                        Verify OTP
                      </button>
                    </div>
                    <InlineError message={fieldErrors.otp} />
                  </div>
                )}

                {verificationToken && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 14px', borderRadius: 10, background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.28)', color: '#10b981', fontWeight: 600, fontSize: '0.9rem' }}>
                    <CheckCircle2 size={18} /> Email verified! Click &quot;Create Admin&quot; below to finish.
                  </div>
                )}
              </div>
            )}

            <div style={{ marginTop: 32, display: 'flex', justifyContent: step === 2 ? 'space-between' : 'flex-end' }}>
              {step === 2 && (
                <button type="button" className="btn btn-glass" onClick={() => setStep(1)}>Back</button>
              )}
              <button type="submit" className="btn btn-primary" disabled={loading || (step === 2 && !verificationToken)}>
                {step === 1 ? 'Continue' : (loading ? 'Registering...' : 'Create Admin')}
                {step === 1 && <ChevronRight size={20} />}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
