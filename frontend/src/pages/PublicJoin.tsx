import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Mail,
  KeyRound,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  User,
  Upload,
  X,
  FileText
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';
import Logo from '../components/Logo';
import { useToast } from '../components/ui/ToastProvider';
import { InlineError } from '../components/ui/InlineError';
import { formatNetworkError, parseApiError } from '../utils/apiError';

const compressImageToDataUrl = (file: File, maxDim = 256): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

export default function PublicJoin() {
  const { hostelId } = useParams<{ hostelId: string }>();
  const toast = useToast();

  const [hostel, setHostel] = useState<any | null>(null);
  const [loadingHostel, setLoadingHostel] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devCodeHint, setDevCodeHint] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    phoneNumber: '',
    photoUrl: '',
    aadharNumber: '',
    aadharFrontImageUrl: '',
    aadharBackImageUrl: '',
    gender: '',
    dateOfBirth: '',
    occupation: '',
    permanentAddress: '',
    guardianName: '',
    guardianPhone: '',
    fatherName: '',
    fatherMobile: '',
    motherName: '',
    motherMobile: '',
    preferredMoveInDate: new Date().toISOString().split('T')[0],
    termsAccepted: false
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [scrolledToEnd, setScrolledToEnd] = useState(false);
  const termsScrollRef = useRef<HTMLDivElement | null>(null);

  const checkTermsScrollEnd = () => {
    const el = termsScrollRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 12) {
      setScrolledToEnd(true);
    }
  };

  useEffect(() => {
    if (!showTermsModal) return;
    setScrolledToEnd(false);
    const timer = window.setTimeout(() => {
      checkTermsScrollEnd();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [showTermsModal]);

  useEffect(() => {
    if (!hostelId) return;
    fetch(`${API_BASE_URL}/api/Onboarding/public/${hostelId}`)
      .then(res => (res.ok ? res.json() : null))
      .then(data => setHostel(data))
      .catch(() => setHostel(null))
      .finally(() => setLoadingHostel(false));
  }, [hostelId]);

  const handleSendOtp = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrors(prev => ({ ...prev, email: 'Please enter a valid email address.' }));
      return;
    }
    setErrors(prev => ({ ...prev, email: '' }));
    setSendingOtp(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/Otp/send-registration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || 'Unable to send OTP.');
      setOtpSent(true);
      setDevCodeHint(data?.code ? `Dev OTP: ${data.code}` : '');
      toast.success('Verification OTP sent to your email.', 'OTP Sent');
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to send OTP.'), 'OTP Failed');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otp.trim())) {
      setErrors(prev => ({ ...prev, otp: 'Enter the 6-digit OTP.' }));
      return;
    }
    setErrors(prev => ({ ...prev, otp: '' }));
    setSendingOtp(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/Otp/verify-registration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code: otp.trim() })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.verificationToken) throw new Error(data?.message || 'Invalid or expired OTP.');
      setVerificationToken(data.verificationToken);
      toast.success('Email verified! Complete the form below.', 'Verified');
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Invalid or expired OTP.'), 'Verification Failed');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'photoUrl' | 'aadharFrontImageUrl' | 'aadharBackImageUrl',
    maxDim: number
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, maxDim);
      setForm(prev => ({ ...prev, [field]: dataUrl }));
      setErrors(prev => ({ ...prev, [field]: '' }));
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to read image file.'), 'Upload Failed');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!verificationToken) next.email = 'Please verify your email with OTP first.';
    if (!form.photoUrl.trim()) next.photoUrl = 'Resident photo is required.';
    if (form.fullName.trim().length < 2) next.fullName = 'Full name is required.';
    if (form.phoneNumber.replace(/\D/g, '').length < 7) next.phoneNumber = 'Valid phone number is required.';
    if (!/^\d{12}$/.test(form.aadharNumber.replace(/\D/g, ''))) next.aadharNumber = 'Aadhar must be 12 digits.';
    if (!form.gender) next.gender = 'Please select gender.';
    if (!form.dateOfBirth) next.dateOfBirth = 'Date of birth is required.';
    if (form.occupation.trim().length < 2) next.occupation = 'Occupation is required.';
    if (form.permanentAddress.trim().length < 5) next.permanentAddress = 'Permanent address is required.';
    if (form.guardianName.trim().length < 2) next.guardianName = 'Guardian name is required.';
    if (form.guardianPhone.replace(/\D/g, '').length < 7) next.guardianPhone = 'Valid guardian phone is required.';
    if (form.fatherName.trim().length < 2) next.fatherName = 'Father name is required.';
    if (form.fatherMobile.replace(/\D/g, '').length < 7) next.fatherMobile = 'Valid father mobile number is required.';
    if (form.motherName.trim().length < 2) next.motherName = 'Mother name is required.';
    if (form.motherMobile.replace(/\D/g, '').length < 7) next.motherMobile = 'Valid mother mobile number is required.';
    if (!form.termsAccepted) next.termsAccepted = 'You must accept the hostel Terms & Conditions.';

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/Onboarding/public/${hostelId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          email: email.trim(),
          emailVerificationToken: verificationToken,
          aadharNumber: form.aadharNumber.replace(/\D/g, '')
        })
      });
      if (!res.ok) {
        const parsed = await parseApiError(res, 'Failed to submit onboarding request.');
        throw new Error(parsed.message);
      }
      setSubmitted(true);
      toast.success('Application submitted for admin approval!', 'Submitted');
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to submit application.'), 'Submission Failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingHostel) {
    return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text-secondary)' }}>Loading hostel details...</div>;
  }

  if (!hostel) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <div className="glass-panel" style={{ padding: 32, maxWidth: 440, textAlign: 'center' }}>
          <h2>Hostel Not Found</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>This QR code link is invalid or the hostel is no longer active.</p>
          <Link to="/" className="btn btn-primary">Go Home</Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <div className="glass-panel animate-fade-in" style={{ padding: 36, maxWidth: 500, textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(16,185,129,0.14)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
            <CheckCircle2 size={34} />
          </div>
          <h2 style={{ marginBottom: 10 }}>Request Submitted!</h2>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 24 }}>
            Your registration for <strong>{hostel.name}</strong> has been sent to the hostel admin.
            Once the admin approves your request and assigns a bed, you&apos;ll receive an email and can sign in via Email OTP to pay your fees.
          </p>
          <Link to="/login" className="btn btn-primary">Go to OTP Sign-In</Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', padding: '32px 16px 60px', maxWidth: 820, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <Logo size={40} subtitle="Resident QR Onboarding" />
        <Link to="/login" className="btn btn-glass" style={{ fontSize: '0.85rem' }}>Already Approved? Sign In</Link>
      </div>

      {/* Hostel Banner */}
      <div className="glass-panel" style={{ padding: 24, marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 10 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <Building2 size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.5rem', margin: 0 }}>{hostel.name}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <MapPin size={14} /> {hostel.address}, {hostel.city}, {hostel.state}
            </div>
          </div>
        </div>
        {hostel.facilities && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', color: '#10b981', marginRight: 6 }}>
              <Sparkles size={13} /> Facilities:
            </span>
            {hostel.facilities.split(',').map((f: string, idx: number) => (
              <span key={idx} style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', padding: '2px 8px', borderRadius: 6, fontSize: '0.75rem' }}>
                {f.trim()}
              </span>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="glass-panel public-join-card" style={{ padding: 28 }} noValidate>
        <h2 style={{ fontSize: '1.3rem', marginBottom: 18 }}>1. Verify Your Email (OTP)</h2>

        {devCodeHint && (
          <div style={{ padding: 10, background: 'rgba(16, 185, 129, 0.12)', color: '#10b981', borderRadius: 10, marginBottom: 14, fontSize: '0.85rem', fontWeight: 600 }}>
            {devCodeHint}
          </div>
        )}

        <div className="input-group">
          <label>Email Address</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
              <div style={{ position: 'absolute', top: 14, left: 14, color: 'var(--text-secondary)' }}><Mail size={18} /></div>
              <input
                type="email"
                className={`input-field ${errors.email ? 'input-invalid' : ''}`}
                style={{ paddingLeft: 44 }}
                placeholder="you@gmail.com"
                value={email}
                disabled={Boolean(verificationToken)}
                onChange={e => {
                  setEmail(e.target.value);
                  setOtpSent(false);
                  setVerificationToken('');
                }}
              />
            </div>
            {!verificationToken && (
              <button type="button" className="btn btn-glass" disabled={sendingOtp} onClick={handleSendOtp}>
                {otpSent ? 'Resend OTP' : 'Send OTP'}
              </button>
            )}
          </div>
          <InlineError message={errors.email} />
        </div>

        {otpSent && !verificationToken && (
          <div className="input-group">
            <label>Enter 6-Digit Email OTP</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: 180 }}>
                <div style={{ position: 'absolute', top: 14, left: 14, color: 'var(--text-secondary)' }}><KeyRound size={18} /></div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className={`input-field ${errors.otp ? 'input-invalid' : ''}`}
                  style={{ paddingLeft: 44, letterSpacing: '0.2em', fontWeight: 700 }}
                  placeholder="6-digit code"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </div>
              <button type="button" className="btn btn-primary" disabled={sendingOtp} onClick={handleVerifyOtp}>
                Verify
              </button>
            </div>
            <InlineError message={errors.otp} />
          </div>
        )}

        {verificationToken && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 10, background: 'rgba(16,185,129,0.12)', color: '#10b981', fontSize: '0.86rem', fontWeight: 600, marginBottom: 20 }}>
            <CheckCircle2 size={16} /> Email Verified
          </div>
        )}

        <h2 style={{ fontSize: '1.3rem', margin: '22px 0 16px' }}>2. Resident & KYC Details</h2>

        {/* Photo Upload */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: errors.photoUrl ? '1px solid rgba(239,68,68,0.5)' : '1px solid rgba(255,255,255,0.06)' }}>
            {form.photoUrl ? (
              <img src={form.photoUrl} alt="Preview" style={{ width: 58, height: 58, borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: 58, height: 58, borderRadius: '50%', background: 'rgba(99,102,241,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a5b4fc' }}>
                <User size={22} />
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>Resident Photo <span style={{ color: '#ef4444' }}>*</span></div>
              <label htmlFor="public-photo-upload" className="btn btn-glass" style={{ cursor: 'pointer', gap: 6, width: 'fit-content' }}>
                <Upload size={14} /> {form.photoUrl ? 'Change Photo' : 'Upload Photo'}
              </label>
            </div>
            <input id="public-photo-upload" type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleImage(e, 'photoUrl', 256)} />
          </div>
          <InlineError message={errors.photoUrl} />
        </div>

        <div className="form-grid-2">
          <div className="input-group">
            <label>Full Name</label>
            <input className={`input-field ${errors.fullName ? 'input-invalid' : ''}`} value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} />
            <InlineError message={errors.fullName} />
          </div>
          <div className="input-group">
            <label>Phone Number</label>
            <input className={`input-field ${errors.phoneNumber ? 'input-invalid' : ''}`} value={form.phoneNumber} onChange={e => setForm({ ...form, phoneNumber: e.target.value })} />
            <InlineError message={errors.phoneNumber} />
          </div>
          <div className="input-group">
            <label>Aadhar Number (12 digits)</label>
            <input className={`input-field ${errors.aadharNumber ? 'input-invalid' : ''}`} maxLength={12} value={form.aadharNumber} onChange={e => setForm({ ...form, aadharNumber: e.target.value.replace(/\D/g, '') })} />
            <InlineError message={errors.aadharNumber} />
          </div>
          <div className="input-group">
            <label>Gender</label>
            <select className={`input-field ${errors.gender ? 'input-invalid' : ''}`} value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
              <option value="">Select gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
            <InlineError message={errors.gender} />
          </div>
          <div className="input-group">
            <label>Date of Birth</label>
            <input type="date" className={`input-field ${errors.dateOfBirth ? 'input-invalid' : ''}`} value={form.dateOfBirth} onChange={e => setForm({ ...form, dateOfBirth: e.target.value })} />
            <InlineError message={errors.dateOfBirth} />
          </div>
          <div className="input-group">
            <label>Occupation / College</label>
            <input className={`input-field ${errors.occupation ? 'input-invalid' : ''}`} value={form.occupation} onChange={e => setForm({ ...form, occupation: e.target.value })} />
            <InlineError message={errors.occupation} />
          </div>
          <div className="input-group">
            <label>Guardian Name</label>
            <input className={`input-field ${errors.guardianName ? 'input-invalid' : ''}`} value={form.guardianName} onChange={e => setForm({ ...form, guardianName: e.target.value })} />
            <InlineError message={errors.guardianName} />
          </div>
          <div className="input-group">
            <label>Guardian Phone</label>
            <input className={`input-field ${errors.guardianPhone ? 'input-invalid' : ''}`} value={form.guardianPhone} onChange={e => setForm({ ...form, guardianPhone: e.target.value })} />
            <InlineError message={errors.guardianPhone} />
          </div>
          <div className="input-group">
            <label>Father Name</label>
            <input className={`input-field ${errors.fatherName ? 'input-invalid' : ''}`} value={form.fatherName} onChange={e => setForm({ ...form, fatherName: e.target.value })} />
            <InlineError message={errors.fatherName} />
          </div>
          <div className="input-group">
            <label>Father Mobile Number</label>
            <input className={`input-field ${errors.fatherMobile ? 'input-invalid' : ''}`} value={form.fatherMobile} onChange={e => setForm({ ...form, fatherMobile: e.target.value })} />
            <InlineError message={errors.fatherMobile} />
          </div>
          <div className="input-group">
            <label>Mother Name</label>
            <input className={`input-field ${errors.motherName ? 'input-invalid' : ''}`} value={form.motherName} onChange={e => setForm({ ...form, motherName: e.target.value })} />
            <InlineError message={errors.motherName} />
          </div>
          <div className="input-group">
            <label>Mother Mobile Number</label>
            <input className={`input-field ${errors.motherMobile ? 'input-invalid' : ''}`} value={form.motherMobile} onChange={e => setForm({ ...form, motherMobile: e.target.value })} />
            <InlineError message={errors.motherMobile} />
          </div>
          <div className="input-group">
            <label>Preferred Move-in Date</label>
            <input type="date" className="input-field" value={form.preferredMoveInDate} onChange={e => setForm({ ...form, preferredMoveInDate: e.target.value })} />
          </div>
        </div>

        <div className="input-group">
          <label>Permanent Address</label>
          <textarea className={`input-field ${errors.permanentAddress ? 'input-invalid' : ''}`} rows={2} value={form.permanentAddress} onChange={e => setForm({ ...form, permanentAddress: e.target.value })} />
          <InlineError message={errors.permanentAddress} />
        </div>

        <div className="form-grid-2" style={{ marginBottom: 18 }}>
          <div>
            <label htmlFor="pub-aadhar-front" className="btn btn-glass" style={{ width: '100%', justifyContent: 'center', cursor: 'pointer', gap: 6 }}>
              <Upload size={14} /> {form.aadharFrontImageUrl ? 'Aadhar Front Uploaded' : 'Upload Aadhar Front'}
            </label>
            <input id="pub-aadhar-front" type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleImage(e, 'aadharFrontImageUrl', 640)} />
          </div>
          <div>
            <label htmlFor="pub-aadhar-back" className="btn btn-glass" style={{ width: '100%', justifyContent: 'center', cursor: 'pointer', gap: 6 }}>
              <Upload size={14} /> {form.aadharBackImageUrl ? 'Aadhar Back Uploaded' : 'Upload Aadhar Back'}
            </label>
            <input id="pub-aadhar-back" type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleImage(e, 'aadharBackImageUrl', 640)} />
          </div>
        </div>

        {/* Terms & Conditions */}
        <div style={{ padding: 16, borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: errors.termsAccepted ? '1px solid rgba(239,68,68,0.5)' : '1px solid rgba(255,255,255,0.08)', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--accent-secondary)' }}>
              <ShieldAlert size={16} /> Hostel Terms &amp; Conditions
            </div>
            {form.termsAccepted ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.78rem', fontWeight: 700, color: '#10b981', background: 'rgba(16,185,129,0.12)', padding: '4px 10px', borderRadius: 999 }}>
                <CheckCircle2 size={13} /> Read &amp; Accepted
              </span>
            ) : (
              <span style={{ fontSize: '0.76rem', color: '#fbbf24', fontWeight: 600 }}>
                Required — read till end
              </span>
            )}
          </div>

          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.5 }}>
            You must open and read the complete Hostel Terms &amp; Conditions till the end before submitting your registration.
          </p>

          <button
            type="button"
            className={form.termsAccepted ? 'btn btn-glass' : 'btn btn-primary'}
            style={{ width: '100%', justifyContent: 'center', gap: 8 }}
            onClick={() => setShowTermsModal(true)}
          >
            <FileText size={16} />
            {form.termsAccepted ? 'Review Terms & Conditions' : 'Read & Accept Terms & Conditions'}
          </button>
          <InlineError message={errors.termsAccepted} />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 14, fontSize: '1rem' }} disabled={submitting}>
          {submitting ? 'Submitting Request...' : 'Submit Onboarding Request'}
        </button>
      </form>

      {/* Terms & Conditions Scroll-to-End Popup Modal */}
      {showTermsModal && (
        <div className="modal-overlay" style={{ zIndex: 230 }}>
          <div className="glass-panel animate-fade-in modal-card" style={{ maxWidth: 560, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(236,72,153,0.14)', color: 'var(--accent-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShieldAlert size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem' }}>Hostel Terms &amp; Conditions</h3>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{hostel.name}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="btn-glass"
                style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8 }}
                aria-label="Close terms popup"
              >
                <X size={16} />
              </button>
            </div>

            <div
              ref={termsScrollRef}
              onScroll={checkTermsScrollEnd}
              style={{
                maxHeight: '50vh',
                overflowY: 'auto',
                padding: '16px',
                borderRadius: 12,
                background: 'rgba(11, 17, 32, 0.72)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#e2e8f0',
                fontSize: '0.88rem',
                lineHeight: 1.65,
                whiteSpace: 'pre-line',
                marginBottom: 14,
                WebkitOverflowScrolling: 'touch'
              }}
            >
              {hostel.termsAndConditions?.trim() || 'Standard hostel rules, monthly rent due dates, visitor timings, and security deposit policies apply.'}
            </div>

            {!scrolledToEnd && (
              <div style={{ fontSize: '0.78rem', color: '#fbbf24', marginBottom: 12, textAlign: 'center', fontWeight: 600 }}>
                Please scroll down to the end of the Terms &amp; Conditions to accept.
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn btn-glass"
                style={{ flex: 1 }}
                onClick={() => setShowTermsModal(false)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={!scrolledToEnd}
                onClick={() => {
                  setForm(prev => ({ ...prev, termsAccepted: true }));
                  setErrors(prev => ({ ...prev, termsAccepted: '' }));
                  setShowTermsModal(false);
                }}
              >
                <CheckCircle2 size={16} /> I Agree &amp; Accept
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
