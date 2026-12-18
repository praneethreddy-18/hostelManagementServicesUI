import { API_BASE_URL } from '../config/api';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Home, LogOut, CheckCircle2, Clock, Download, Sparkles, ShieldAlert, Building2, Wrench, AlertTriangle, Plus, UtensilsCrossed, Coffee, Sun, Moon, Check, X } from 'lucide-react';
import Logo from '../components/Logo';
import { downloadReceiptPdf } from '../utils/receiptPdf';
import { useToast } from '../components/ui/ToastProvider';
import { useConfirm } from '../components/ui/ConfirmDialog';
import { InlineError } from '../components/ui/InlineError';
import { formatNetworkError, parseApiError } from '../utils/apiError';

export default function ResidentPortal() {
  const toast = useToast();
  const confirm = useConfirm();
  const [profile, setProfile] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'facilities' | 'terms' | 'complaints' | 'meals'>('overview');
  const [complaints, setComplaints] = useState<any[]>([]);
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [newComplaint, setNewComplaint] = useState({ title: '', description: '' });
  const [complaintErrors, setComplaintErrors] = useState<{ title?: string; description?: string }>({});
  const [submittingComplaint, setSubmittingComplaint] = useState(false);
  const [meals, setMeals] = useState<{ breakfast: boolean; lunch: boolean; dinner: boolean } | null>(null);
  const [updatingMeal, setUpdatingMeal] = useState(false);
  const [payModal, setPayModal] = useState<{ payment: any; months: 1 | 2 | 3; submitting: boolean } | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchMeals = async (candidateId: string, token: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/Meals/today/${candidateId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMeals({ breakfast: data.breakfast, lunch: data.lunch, dinner: data.dinner });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchComplaints = async (candidateId: string, token: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/Complaints/candidate/${candidateId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) setComplaints(await res.json());
    } catch(e) { console.error(e); }
  };

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      // Fetch Profile
      const resProfile = await fetch(`${API_BASE_URL}/api/Candidates/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!resProfile.ok) {
        throw new Error('Failed to fetch profile');
      }
      
      const profileData = await resProfile.json();
      setProfile(profileData);

      // Fetch Payments for this Candidate
      const resPayments = await fetch(`${API_BASE_URL}/api/Payments/candidate/${profileData.candidateId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (resPayments.ok) {
        const paymentsData = await resPayments.json();
        setPayments(paymentsData);
      }

      // Fetch Complaints
      await fetchComplaints(profileData.candidateId, token);

      // Fetch Meal Attendance
      await fetchMeals(profileData.candidateId, token);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleMeal = async (mealKey: 'breakfast' | 'lunch' | 'dinner', nextVal: boolean) => {
    if (!profile?.candidateId || !meals || meals[mealKey] === nextVal) return;
    const previous = { ...meals };
    const updated = { ...meals, [mealKey]: nextVal };
    setMeals(updated);
    setUpdatingMeal(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/Meals/attendance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          candidateId: profile.candidateId,
          breakfast: updated.breakfast,
          lunch: updated.lunch,
          dinner: updated.dinner
        })
      });
      if (!res.ok) {
        setMeals(previous);
        const parsed = await parseApiError(res, 'Could not update meal preference. Please try again.');
        toast.error(parsed.message, 'Update Failed');
      } else {
        const mealName = mealKey.charAt(0).toUpperCase() + mealKey.slice(1);
        toast.success(
          nextVal ? `${mealName} marked as Attending.` : `${mealName} marked as Skipping.`,
          'Mess Preference Saved'
        );
      }
    } catch (err: unknown) {
      setMeals(previous);
      toast.error(formatNetworkError(err, 'Unable to save meal preference right now.'), 'Network Error');
    } finally {
      setUpdatingMeal(false);
    }
  };

  const handleRaiseComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.candidateId) return;

    const errs: { title?: string; description?: string } = {};
    if (newComplaint.title.trim().length < 3) {
      errs.title = 'Please enter a short issue title (at least 3 characters).';
    }
    if (newComplaint.description.trim().length < 5) {
      errs.description = 'Please describe the issue so maintenance staff can resolve it.';
    }
    setComplaintErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmittingComplaint(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/Complaints`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          candidateId: profile.candidateId,
          title: newComplaint.title.trim(),
          description: newComplaint.description.trim()
        })
      });

      if (res.ok) {
        setShowComplaintModal(false);
        setNewComplaint({ title: '', description: '' });
        setComplaintErrors({});
        toast.success('Your maintenance ticket has been submitted to hostel staff.', 'Complaint Raised');
        await fetchComplaints(profile.candidateId, token!);
      } else {
        const parsed = await parseApiError(res, 'Unable to submit complaint.');
        toast.error(parsed.message, 'Submission Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to submit complaint right now.'), 'Network Error');
    } finally {
      setSubmittingComplaint(false);
    }
  };

  const handlePay = (payment: any) => {
    setPayModal({ payment, months: 1, submitting: false });
  };

  const computeAdvanceEndDate = (startDateStr: string, months: number) => {
    const start = new Date(startDateStr);
    const anchorDay = start.getUTCDate() || start.getDate();
    const targetMonthFirst = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, 1));
    const maxDays = new Date(Date.UTC(targetMonthFirst.getUTCFullYear(), targetMonthFirst.getUTCMonth() + 1, 0)).getUTCDate();
    return new Date(Date.UTC(targetMonthFirst.getUTCFullYear(), targetMonthFirst.getUTCMonth(), Math.min(anchorDay, maxDays)));
  };

  const submitResidentPayment = async () => {
    if (!payModal) return;
    const { payment, months } = payModal;
    setPayModal(prev => (prev ? { ...prev, submitting: true } : null));
    try {
      const res = await fetch(`${API_BASE_URL}/api/Payments/pay/${payment.paymentId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ months })
      });

      if (!res.ok) {
        const parsed = await parseApiError(res, 'Payment processing failed. Please try again.');
        toast.error(parsed.message, 'Payment Failed');
        setPayModal(prev => (prev ? { ...prev, submitting: false } : null));
        return;
      }

      setPayModal(null);
      await fetchData();
      toast.success(
        `Payment for ${months} ${months === 1 ? 'month' : 'months'} successful! Your official receipt is now available.`,
        'Payment Confirmed'
      );
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Network error while processing payment.'), 'Network Error');
      setPayModal(prev => (prev ? { ...prev, submitting: false } : null));
    }
  };

  const downloadReceipt = (payment: any) => {
    downloadReceiptPdf({
      ...payment,
      candidateName: profile?.fullName || 'Resident',
      candidatePhone: profile?.phoneNumber || '',
      roomNumber: profile?.roomNumber || '',
      bedNumber: profile?.bedNumber || '',
      hostelName: profile?.hostelName || 'Hostelio Living'
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('hostelId');
    navigate('/login');
  };

  const handleConfirmLogout = async () => {
    const ok = await confirm({
      title: 'Sign Out of Resident Portal?',
      description: 'Are you sure you want to log out of your resident account?',
      confirmText: 'Sign Out',
      cancelText: 'Stay Signed In',
      variant: 'warning'
    });
    if (ok) {
      toast.info('You have been signed out.', 'Signed Out');
      handleLogout();
    }
  };

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'var(--text-secondary)' }}>Loading your portal...</div>;
  }

  if (error || !profile) {
    return (
      <div style={{ padding: '60px', textAlign: 'center' }}>
        <h2 style={{ color: '#ef4444', marginBottom: 20 }}>Error Loading Profile</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 30 }}>{error}</p>
        <button className="btn btn-primary" onClick={handleLogout}>Back to Login</button>
      </div>
    );
  }

  const pendingPayments = payments.filter(p => p.status !== 'Paid');

  // Parse facilities and terms from profile (only show if entered by admin)
  const facilitiesList = profile.hostelFacilities
    ? profile.hostelFacilities.split(',').map((f: string) => f.trim()).filter(Boolean)
    : [];

  const termsList = profile.hostelTermsAndConditions
    ? profile.hostelTermsAndConditions.split('\n').map((t: string) => t.trim()).filter(Boolean)
    : [];

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip' }}>
      
      {/* Background elements */}
      <div style={{ position: 'fixed', top: '-10%', left: '-5%', width: 500, height: 500, background: 'var(--accent-primary)', filter: 'blur(200px)', opacity: 0.1, borderRadius: '50%', zIndex: -1 }} />
      <div style={{ position: 'fixed', bottom: '-10%', right: '-5%', width: 600, height: 600, background: 'var(--accent-secondary)', filter: 'blur(150px)', opacity: 0.1, borderRadius: '50%', zIndex: -1 }} />

      <div className="page-container" style={{ maxWidth: 1080, margin: '0 auto' }}>
        
        {/* Top App Bar */}
        <div className="portal-topbar">
          <Logo size={36} subtitle="Resident Portal" />
          <button className="btn btn-glass" onClick={handleConfirmLogout} style={{ padding: '8px 14px', fontSize: '0.85rem', borderRadius: 10 }}>
            <LogOut size={16} /> Logout
          </button>
        </div>

        {/* Welcome Header */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', background: 'rgba(99, 102, 241, 0.12)', border: '1px solid rgba(99, 102, 241, 0.25)', color: '#a5b4fc', borderRadius: 100, fontSize: '0.78rem', fontWeight: 600, marginBottom: 10 }}>
            <Building2 size={13} /> {profile.hostelName || 'Hostel Resident'}
          </div>
          <h1 style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.3rem)', marginBottom: 6 }}>Welcome back, <span className="text-gradient">{profile.fullName}</span></h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem' }}>
            Staying at <strong>{profile.hostelName}</strong> • Room {profile.roomNumber}, Bed {profile.bedNumber}
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="portal-tabs">
          <button
            onClick={() => setActiveTab('overview')}
            className={`${activeTab === 'overview' ? 'btn btn-primary' : 'btn btn-glass'} portal-tab-btn`}
          >
            <Home size={15} /> Stay &amp; Payments
          </button>
          <button
            onClick={() => setActiveTab('facilities')}
            className={`${activeTab === 'facilities' ? 'btn btn-primary' : 'btn btn-glass'} portal-tab-btn`}
          >
            <Sparkles size={15} /> Facilities
          </button>
          <button
            onClick={() => setActiveTab('terms')}
            className={`${activeTab === 'terms' ? 'btn btn-primary' : 'btn btn-glass'} portal-tab-btn`}
          >
            <ShieldAlert size={15} /> Rules &amp; Terms
          </button>
          <button
            onClick={() => setActiveTab('complaints')}
            className={`${activeTab === 'complaints' ? 'btn btn-primary' : 'btn btn-glass'} portal-tab-btn`}
          >
            <Wrench size={15} /> Maintenance
            {complaints.filter(c => c.status === 'Open').length > 0 && (
              <span style={{ background: '#ef4444', color: '#fff', fontSize: '0.7rem', padding: '1px 6px', borderRadius: 100, fontWeight: 700 }}>
                {complaints.filter(c => c.status === 'Open').length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('meals')}
            className={`${activeTab === 'meals' ? 'btn btn-primary' : 'btn btn-glass'} portal-tab-btn`}
          >
            <UtensilsCrossed size={15} /> Daily Mess / Meals
          </button>
        </div>

        {activeTab === 'overview' && (
          <>
            {/* Info Cards */}
            <div className="responsive-grid-md" style={{ gap: 20, marginBottom: 28 }}>
              
              <div className="glass-panel portal-panel">
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
                  {profile.photoUrl ? (
                    <img
                      src={profile.photoUrl}
                      alt={profile.fullName}
                      style={{ width: 50, height: 50, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--accent-primary)', flexShrink: 0 }}
                    />
                  ) : (
                    <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Home size={22} />
                    </div>
                  )}
                  <div>
                    <h3 style={{ fontSize: '1.08rem', marginBottom: 3 }}>Your Room &amp; KYC Details</h3>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>Status: {profile.status}</div>
                  </div>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: 11, fontSize: '0.92rem' }}>
                  <div className="portal-kv-row" style={{ paddingBottom: 11, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Hostel</span>
                    <span style={{ fontWeight: 600, textAlign: 'right' }}>{profile.hostelName}</span>
                  </div>
                  <div className="portal-kv-row" style={{ paddingBottom: 11, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Floor</span>
                    <span style={{ fontWeight: 600, textAlign: 'right' }}>{profile.floorName}</span>
                  </div>
                  <div className="portal-kv-row" style={{ paddingBottom: 11, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Room / Bed</span>
                    <span style={{ fontWeight: 600, textAlign: 'right' }}>Room {profile.roomNumber} • Bed {profile.bedNumber}</span>
                  </div>
                  {profile.aadharNumber && (
                    <div className="portal-kv-row" style={{ paddingBottom: 11, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Aadhar</span>
                      <span style={{ fontWeight: 600, textAlign: 'right' }}>XXXX-XXXX-{String(profile.aadharNumber).slice(-4)}</span>
                    </div>
                  )}
                  {(profile.aadharFrontImageUrl || profile.aadharBackImageUrl) && (
                    <div className="portal-kv-row" style={{ paddingBottom: 11, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Aadhar Docs</span>
                      <span style={{ fontWeight: 600, color: '#10b981', textAlign: 'right' }}>
                        {profile.aadharFrontImageUrl && profile.aadharBackImageUrl ? 'Front & Back Uploaded' : 'Partially Uploaded'}
                      </span>
                    </div>
                  )}
                  {profile.guardianName && (
                    <div className="portal-kv-row" style={{ paddingBottom: 2 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Guardian</span>
                      <span style={{ fontWeight: 600, textAlign: 'right' }}>{profile.guardianName} ({profile.guardianPhone})</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="glass-panel portal-panel" style={{ background: pendingPayments.length > 0 ? 'linear-gradient(135deg, rgba(245,158,11,0.05) 0%, rgba(15,23,42,0) 100%)' : 'linear-gradient(135deg, rgba(16,185,129,0.05) 0%, rgba(15,23,42,0) 100%)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: pendingPayments.length > 0 ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)', color: pendingPayments.length > 0 ? '#f59e0b' : '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CreditCard size={24} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: 4 }}>Payment Status</h3>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      {pendingPayments.length > 0 ? 'Action Required' : 'All clear!'}
                    </div>
                  </div>
                </div>
                
                {pendingPayments.length > 0 ? (
                  <div>
                    <div style={{ fontSize: '2.5rem', fontWeight: 700, marginBottom: 10, color: '#f59e0b' }}>
                      ${pendingPayments.reduce((sum, p) => sum + p.finalAmount, 0)}
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>You have {pendingPayments.length} pending payment(s). Please clear your dues on time to avoid late fees.</p>
                  </div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '1.5rem', fontWeight: 600, color: '#10b981', marginBottom: 10 }}>
                      <CheckCircle2 size={28} /> All Dues Cleared
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Thank you for making your payments on time! You have no pending dues.</p>
                  </div>
                )}
              </div>

            </div>

            {/* Today's Mess Attendance Quick Card */}
            <div className="glass-panel portal-panel" style={{ marginBottom: 28, border: '1px solid rgba(99,102,241,0.2)', background: 'linear-gradient(135deg, rgba(99,102,241,0.06) 0%, rgba(15,23,42,0.6) 100%)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <UtensilsCrossed size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>Today's Mess Attendance</h3>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      Mark whether you will be dining today to help kitchen staff avoid food wastage.
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveTab('meals')}
                  className="btn btn-glass"
                  style={{ padding: '6px 14px', fontSize: '0.85rem' }}
                >
                  View Full Schedule →
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                {[
                  { key: 'breakfast' as const, label: 'Breakfast', time: '07:30 - 09:30 AM', icon: <Coffee size={22} />, active: meals?.breakfast },
                  { key: 'lunch' as const, label: 'Lunch', time: '12:30 - 02:30 PM', icon: <Sun size={22} />, active: meals?.lunch },
                  { key: 'dinner' as const, label: 'Dinner', time: '07:30 - 10:00 PM', icon: <Moon size={22} />, active: meals?.dinner }
                ].map(item => (
                  <div key={item.key} style={{
                    background: item.active ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.06)',
                    border: `1px solid ${item.active ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.22)'}`,
                    borderRadius: 14,
                    padding: '16px 18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ color: item.active ? '#10b981' : '#f87171' }}>{item.icon}</span>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{item.label}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{item.time}</div>
                        </div>
                      </div>
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: item.active ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.16)',
                        color: item.active ? '#10b981' : '#f87171'
                      }}>
                        {item.active ? 'ATTENDING' : 'SKIPPING'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        disabled={updatingMeal || !meals}
                        onClick={() => toggleMeal(item.key, true)}
                        style={{
                          flex: 1,
                          border: item.active ? '1px solid rgba(16,185,129,0.5)' : '1px solid rgba(255,255,255,0.1)',
                          background: item.active ? '#10b981' : 'rgba(255,255,255,0.05)',
                          color: item.active ? '#fff' : 'var(--text-secondary)',
                          padding: '7px 10px',
                          borderRadius: 10,
                          fontWeight: 600,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5
                        }}
                      >
                        <Check size={13} /> Attending
                      </button>
                      <button
                        type="button"
                        disabled={updatingMeal || !meals}
                        onClick={() => toggleMeal(item.key, false)}
                        style={{
                          flex: 1,
                          border: !item.active && meals ? '1px solid rgba(239,68,68,0.5)' : '1px solid rgba(255,255,255,0.1)',
                          background: !item.active && meals ? '#ef4444' : 'rgba(255,255,255,0.05)',
                          color: !item.active && meals ? '#fff' : 'var(--text-secondary)',
                          padding: '7px 10px',
                          borderRadius: 10,
                          fontWeight: 600,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5
                        }}
                      >
                        <X size={13} /> Skip
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Payments History */}
            <div className="glass-panel portal-panel">
              <h3 style={{ fontSize: '1.3rem', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 10 }}>
                <Clock size={20} className="text-gradient" /> Payment History & Receipts
              </h3>
              
              <div className="table-responsive">
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
                  <tr>
                    <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Description</th>
                    <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Amount</th>
                    <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Billing Cycle</th>
                    <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Due Date</th>
                    <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Status</th>
                    <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>No payments found on your account.</td></tr>
                  ) : (
                    payments.map(p => {
                      const todayStart = new Date();
                      todayStart.setHours(0, 0, 0, 0);
                      const overdue = p.status !== 'Paid' && new Date(p.dueDate) < todayStart;
                      const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                      const cycleLabel = p.billingPeriodStart && p.billingPeriodEnd
                        ? `${fmt(p.billingPeriodStart)} → ${fmt(p.billingPeriodEnd)}`
                        : fmt(p.dueDate);
                      return (
                      <tr key={p.paymentId} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <td style={{ padding: '16px', fontWeight: 500 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 8, height: 8, borderRadius: '50%', background: p.status === 'Paid' ? '#10b981' : overdue ? '#ef4444' : '#f59e0b' }} />
                            <span>Hostel Rent</span>
                          </div>
                        </td>
                        <td style={{ padding: '16px', fontWeight: 600 }}>₹{p.finalAmount}</td>
                        <td style={{ padding: '16px' }}>
                          <span style={{
                            display: 'inline-block',
                            padding: '5px 10px',
                            borderRadius: 8,
                            background: 'rgba(99, 102, 241, 0.12)',
                            border: '1px solid rgba(99, 102, 241, 0.25)',
                            color: '#c7d2fe',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            whiteSpace: 'nowrap'
                          }}>
                            {cycleLabel}
                          </span>
                        </td>
                        <td style={{ padding: '16px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{fmt(p.dueDate)}</td>
                        <td style={{ padding: '16px' }}>
                          <span style={{
                            padding: '4px 10px',
                            borderRadius: 100,
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            background: p.status === 'Paid' ? 'rgba(16,185,129,0.1)' : overdue ? 'rgba(239,68,68,0.14)' : 'rgba(245,158,11,0.1)',
                            color: p.status === 'Paid' ? '#10b981' : overdue ? '#f87171' : '#f59e0b'
                          }}>
                            {overdue ? 'Overdue' : p.status}
                          </span>
                        </td>
                        <td style={{ padding: '16px' }}>
                          {p.status !== 'Paid' ? (
                            <button className="btn btn-primary" style={{ padding: '6px 14px', fontSize: '0.85rem' }} onClick={() => handlePay(p)}>
                              Pay Now
                            </button>
                          ) : (
                            <button className="btn-glass" style={{ padding: '6px 14px', fontSize: '0.85rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: 5 }} onClick={() => downloadReceipt(p)}>
                              <Download size={14} /> Receipt
                            </button>
                          )}
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
              </div>
            </div>
          </>
        )}

        {activeTab === 'facilities' && (
          <div className="glass-panel animate-fade-in portal-panel" style={{ borderRadius: 16 }}>
            <div className="toolbar-row" style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(16,185,129,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981' }}>
                  <Sparkles size={24} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Hostel Facilities & Amenities</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    Complimentary facilities and services provided by {profile.hostelName} management.
                  </p>
                </div>
              </div>
              <div style={{ padding: '6px 14px', borderRadius: 100, background: 'rgba(16,185,129,0.1)', color: '#10b981', fontSize: '0.8rem', fontWeight: 600 }}>
                Set by Hostel Admin
              </div>
            </div>

            {facilitiesList.length === 0 ? (
              <div style={{ padding: 48, textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px dashed rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}>
                <Sparkles size={32} style={{ margin: '0 auto 12px', color: '#10b981', opacity: 0.6 }} />
                <div style={{ fontSize: '1.05rem', fontWeight: 600, color: '#e2e8f0', marginBottom: 6 }}>No Facilities Configured Yet</div>
                <div style={{ fontSize: '0.85rem' }}>
                  The hostel administration has not entered the list of facilities for {profile.hostelName} yet.
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginTop: 24 }}>
                {facilitiesList.map((f: string, i: number) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ color: '#10b981' }}>
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{f}</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>Available to all residents</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'terms' && (
          <div className="glass-panel animate-fade-in portal-panel" style={{ borderRadius: 16 }}>
            <div className="toolbar-row" style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}>
                  <ShieldAlert size={24} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Hostel Terms, Conditions & House Rules</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    Official guidelines written and enforced by {profile.hostelName} management.
                  </p>
                </div>
              </div>
              <div style={{ padding: '6px 14px', borderRadius: 100, background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: '0.8rem', fontWeight: 600 }}>
                Official Admin Policy
              </div>
            </div>

            {termsList.length === 0 ? (
              <div style={{ padding: 48, textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px dashed rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}>
                <ShieldAlert size={32} style={{ margin: '0 auto 12px', color: '#ef4444', opacity: 0.6 }} />
                <div style={{ fontSize: '1.05rem', fontWeight: 600, color: '#e2e8f0', marginBottom: 6 }}>No House Rules or Terms Posted Yet</div>
                <div style={{ fontSize: '0.85rem' }}>
                  The hostel administration has not posted terms & conditions for {profile.hostelName} yet.
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {termsList.map((term: string, idx: number) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: 14, background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.04)' }}>
                    <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'rgba(99,102,241,0.2)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0, marginTop: 2 }}>
                      {idx + 1}
                    </div>
                    <div style={{ color: '#e2e8f0', fontSize: '0.95rem', lineHeight: 1.6 }}>
                      {term}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Complaints / Maintenance Tab */}
        {activeTab === 'complaints' && (
          <div className="glass-panel animate-fade-in portal-panel" style={{ borderRadius: 16 }}>
            <div className="toolbar-row" style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}>
                  <Wrench size={24} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Maintenance & Room Requests</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    Report issues regarding Wi-Fi, plumbing, electrical, cleaning, or room repairs.
                  </p>
                </div>
              </div>

              <button 
                className="btn btn-primary"
                onClick={() => setShowComplaintModal(true)}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px' }}
              >
                <Plus size={16} /> Raise Issue
              </button>
            </div>

            {complaints.length === 0 ? (
              <div style={{ padding: 48, textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px dashed rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}>
                <CheckCircle2 size={36} color="#10b981" style={{ margin: '0 auto 12px', opacity: 0.8 }} />
                <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#e2e8f0', marginBottom: 6 }}>All Good! No Open Complaints</div>
                <div style={{ fontSize: '0.85rem' }}>
                  Have an issue in your room or common area? Tap "Raise Issue" to alert management.
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {complaints.map((c: any) => (
                  <div key={c.id} style={{ padding: 20, background: 'rgba(255,255,255,0.03)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: 600, margin: 0 }}>{c.title}</h4>
                        <span style={{ 
                          fontSize: '0.72rem', 
                          padding: '3px 8px', 
                          borderRadius: 100, 
                          fontWeight: 700,
                          background: c.status === 'Resolved' || c.status === 'Closed' ? 'rgba(16,185,129,0.15)' : c.status === 'InProgress' ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                          color: c.status === 'Resolved' || c.status === 'Closed' ? '#10b981' : c.status === 'InProgress' ? '#f59e0b' : '#ef4444'
                        }}>
                          {c.status}
                        </span>
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0 0 8px 0', lineHeight: 1.5 }}>
                        {c.description}
                      </p>
                      <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)' }}>
                        Reported on {new Date(c.createdAt).toLocaleDateString()} at {new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Daily Mess & Food Tab */}
        {activeTab === 'meals' && (
          <div className="glass-panel portal-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 28 }}>
              <div>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 6px 0', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <UtensilsCrossed className="text-gradient" size={24} /> Daily Mess Attendance & Kitchen Planner
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0 }}>
                  Help your hostel kitchen prepare precise meal counts. Toggling off meals you skip saves tons of food waste every month!
                </p>
              </div>
              <div style={{ 
                padding: '8px 16px', 
                background: 'rgba(99,102,241,0.1)', 
                border: '1px solid rgba(99,102,241,0.2)', 
                borderRadius: 100, 
                fontSize: '0.85rem', 
                color: 'var(--accent-primary)',
                fontWeight: 600
              }}>
                Today: {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
            </div>

            <div className="responsive-grid-md" style={{ marginBottom: 30 }}>
              {[
                {
                  key: 'breakfast' as const,
                  title: 'Morning Breakfast',
                  time: '07:30 AM - 09:30 AM',
                  desc: 'Fresh hot breakfast served daily. Includes tea/coffee, eggs or vegetarian south/north Indian breakfast items.',
                  icon: <Coffee size={24} />,
                  iconBg: 'rgba(245,158,11,0.12)',
                  iconColor: '#f59e0b',
                  active: meals?.breakfast
                },
                {
                  key: 'lunch' as const,
                  title: 'Afternoon Lunch',
                  time: '12:30 PM - 02:30 PM',
                  desc: 'Full nutritional balanced meal with rice, rotis, seasonal curries, dal, curd, and salad.',
                  icon: <Sun size={24} />,
                  iconBg: 'rgba(59,130,246,0.12)',
                  iconColor: '#3b82f6',
                  active: meals?.lunch
                },
                {
                  key: 'dinner' as const,
                  title: 'Night Dinner',
                  time: '07:30 PM - 10:00 PM',
                  desc: 'Freshly cooked dinner with varied special menu items, sweet dish, and herbal milk/buttermilk.',
                  icon: <Moon size={24} />,
                  iconBg: 'rgba(139,92,246,0.12)',
                  iconColor: '#8b5cf6',
                  active: meals?.dinner
                }
              ].map(meal => (
                <div
                  key={meal.key}
                  style={{
                    background: meal.active
                      ? 'linear-gradient(135deg, rgba(16,185,129,0.09) 0%, rgba(15,23,42,0.45) 100%)'
                      : 'linear-gradient(135deg, rgba(239,68,68,0.06) 0%, rgba(15,23,42,0.45) 100%)',
                    border: `1px solid ${meal.active ? 'rgba(16,185,129,0.32)' : 'rgba(239,68,68,0.22)'}`,
                    borderRadius: 16,
                    padding: 24,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <div style={{ width: 44, height: 44, borderRadius: 12, background: meal.iconBg, color: meal.iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {meal.icon}
                      </div>
                      <span style={{
                        fontSize: '0.75rem',
                        padding: '4px 10px',
                        borderRadius: 100,
                        fontWeight: 700,
                        background: meal.active ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.16)',
                        color: meal.active ? '#10b981' : '#f87171'
                      }}>
                        {meal.active ? 'ATTENDING' : 'SKIPPING'}
                      </span>
                    </div>
                    <h4 style={{ fontSize: '1.2rem', fontWeight: 700, margin: '0 0 6px 0' }}>{meal.title}</h4>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 14 }}>
                      ⏰ Serving Time: <strong>{meal.time}</strong>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.5, margin: '0 0 20px 0' }}>
                      {meal.desc}
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      disabled={updatingMeal || !meals}
                      onClick={() => toggleMeal(meal.key, true)}
                      className={meal.active ? 'btn btn-primary' : 'btn btn-glass'}
                      style={{
                        flex: 1,
                        justifyContent: 'center',
                        gap: 6,
                        padding: '10px 12px',
                        fontSize: '0.86rem',
                        background: meal.active ? 'linear-gradient(135deg, #10b981, #059669)' : undefined,
                        boxShadow: meal.active ? '0 4px 14px rgba(16,185,129,0.35)' : undefined
                      }}
                    >
                      <Check size={16} /> Attending
                    </button>
                    <button
                      type="button"
                      disabled={updatingMeal || !meals}
                      onClick={() => toggleMeal(meal.key, false)}
                      className={!meal.active && meals ? 'btn btn-primary' : 'btn btn-glass'}
                      style={{
                        flex: 1,
                        justifyContent: 'center',
                        gap: 6,
                        padding: '10px 12px',
                        fontSize: '0.86rem',
                        background: !meal.active && meals ? 'linear-gradient(135deg, #ef4444, #dc2626)' : undefined,
                        boxShadow: !meal.active && meals ? '0 4px 14px rgba(239,68,68,0.35)' : undefined
                      }}
                    >
                      <X size={16} /> Skip Meal
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ 
              background: 'rgba(255,255,255,0.03)', 
              borderRadius: 12, 
              padding: '16px 20px', 
              border: '1px solid rgba(255,255,255,0.06)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              fontSize: '0.85rem',
              color: 'var(--text-secondary)'
            }}>
              <span style={{ fontSize: '1.2rem' }}>💡</span>
              <span>
                <strong>Smart Food Saver:</strong> By telling the kitchen when you're eating out or traveling, you directly help Hostelio reduce food wastage and maintain fresh cooking quality for your peers.
              </span>
            </div>
          </div>
        )}

      </div>

      {/* Raise Complaint Modal */}
      {showComplaintModal && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}>
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Raise Issue / Complaint</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Room {profile.roomNumber}, Bed {profile.bedNumber}</div>
                </div>
              </div>
              <button onClick={() => setShowComplaintModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            <form onSubmit={handleRaiseComplaint} noValidate>
              <div className="input-group" style={{ marginBottom: 16 }}>
                <label>Issue Title</label>
                <input 
                  type="text" 
                  className={`input-field ${complaintErrors.title ? 'input-invalid' : ''}`}
                  placeholder="e.g. Wi-Fi speed very low in room, Geyser water leaking" 
                  value={newComplaint.title} 
                  onChange={e => {
                    setNewComplaint({ ...newComplaint, title: e.target.value });
                    if (complaintErrors.title) setComplaintErrors(prev => ({ ...prev, title: undefined }));
                  }} 
                  required 
                />
                <InlineError message={complaintErrors.title} />
              </div>

              <div className="input-group" style={{ marginBottom: 24 }}>
                <label>Describe the problem</label>
                <textarea 
                  className={`input-field ${complaintErrors.description ? 'input-invalid' : ''}`}
                  rows={4} 
                  placeholder="Please provide details so our maintenance team can fix it quickly..." 
                  value={newComplaint.description} 
                  onChange={e => {
                    setNewComplaint({ ...newComplaint, description: e.target.value });
                    if (complaintErrors.description) setComplaintErrors(prev => ({ ...prev, description: undefined }));
                  }}
                  required 
                />
                <InlineError message={complaintErrors.description} />
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" className="btn btn-glass" style={{ flex: 1 }} onClick={() => setShowComplaintModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={submittingComplaint}>
                  {submittingComplaint ? 'Submitting...' : 'Submit Issue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {payModal && (
        <div className="modal-overlay" style={{ zIndex: 210 }}>
          <div className="glass-panel animate-fade-in modal-card-sm" style={{ maxWidth: 460 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Pay Hostel Rent</h3>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Choose 1 month or pay up to 3 months in advance</div>
              </div>
              <button
                type="button"
                onClick={() => setPayModal(null)}
                disabled={payModal.submitting}
                className="btn-glass"
                style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8 }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 18 }}>
              {([1, 2, 3] as const).map(m => {
                const active = payModal.months === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayModal(prev => (prev ? { ...prev, months: m } : null))}
                    style={{
                      padding: '12px 8px',
                      borderRadius: 12,
                      border: active ? '1.5px solid #818cf8' : '1px solid rgba(255,255,255,0.1)',
                      background: active ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255,255,255,0.03)',
                      color: active ? '#fff' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      textAlign: 'center'
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{m} {m === 1 ? 'Month' : 'Months'}</div>
                    <div style={{ fontSize: '0.78rem', color: active ? '#c7d2fe' : 'var(--text-secondary)', marginTop: 2 }}>
                      ₹{payModal.payment.finalAmount * m}
                    </div>
                  </button>
                );
              })}
            </div>

            <div style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', marginBottom: 20, fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, gap: 8, flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Covered Billing Cycle</span>
                <strong style={{ color: '#c7d2fe' }}>
                  {new Date(payModal.payment.billingPeriodStart || payModal.payment.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  {' → '}
                  {computeAdvanceEndDate(payModal.payment.billingPeriodStart || payModal.payment.dueDate, payModal.months).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Total Amount</span>
                <strong style={{ color: '#10b981', fontSize: '1.05rem' }}>₹{payModal.payment.finalAmount * payModal.months}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn btn-glass" style={{ flex: 1 }} onClick={() => setPayModal(null)} disabled={payModal.submitting}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={submitResidentPayment} disabled={payModal.submitting}>
                {payModal.submitting ? 'Processing...' : `Pay ₹${payModal.payment.finalAmount * payModal.months}`}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
