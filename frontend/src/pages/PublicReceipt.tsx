import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { Download, CheckCircle2, ShieldCheck, Building2, User, Calendar, Hash } from 'lucide-react';
import Logo from '../components/Logo';
import { downloadReceiptPdf } from '../utils/receiptPdf';

export default function PublicReceipt() {
  const { paymentId } = useParams();
  const [searchParams] = useSearchParams();
  const receiptToken = searchParams.get('token');
  const [receipt, setReceipt] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!paymentId) return;

    const token = localStorage.getItem('token');
    const endpoint = receiptToken
      ? `${API_BASE_URL}/api/Payments/public-receipt/${paymentId}?token=${encodeURIComponent(receiptToken)}`
      : token
      ? `${API_BASE_URL}/api/Payments/receipt/${paymentId}`
      : `${API_BASE_URL}/api/Payments/public-receipt/${paymentId}`;

    fetch(endpoint, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined
    })
      .then(res => {
        if (!res.ok) throw new Error('Receipt not found or sign-in required to view.');
        return res.json();
      })
      .then(data => {
        setReceipt(data);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [paymentId, receiptToken]);

  const handleDownloadPdf = () => {
    if (!receipt) return;
    downloadReceiptPdf({
      paymentId: receipt.paymentId,
      candidateName: receipt.fullName,
      roomNumber: receipt.roomNumber,
      bedNumber: receipt.bedNumber,
      hostelName: receipt.hostelName,
      amount: receipt.amount,
      finalAmount: receipt.finalAmount,
      paidDate: receipt.paidDate,
      dueDate: receipt.paidDate || new Date().toISOString()
    });
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-color)' }}>
        <div style={{ textAlign: 'center' }}>
          <Logo size={42} />
          <p style={{ marginTop: 20, color: 'var(--text-secondary)' }}>Retrieving your verified payment receipt...</p>
        </div>
      </div>
    );
  }

  if (error || !receipt) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-color)', padding: 24 }}>
        <div className="glass-panel" style={{ maxWidth: 480, textAlign: 'center', padding: 40 }}>
          <h2 style={{ color: '#ef4444', marginBottom: 12 }}>Receipt Not Found</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>{error || 'Unable to load payment receipt.'}</p>
          <Link to="/login" className="btn btn-primary">Sign In to View Receipt</Link>
        </div>
      </div>
    );
  }

  const receiptNo = receipt.receiptNumber || `REC-${(receipt.paymentId || '').substring(0, 8).toUpperCase()}`;
  const paidDateFormatted = receipt.paidDate
    ? new Date(receipt.paidDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Verified';
  const stayPeriodLabel = receipt.billingPeriodStart && receipt.billingPeriodEnd
    ? `${new Date(receipt.billingPeriodStart).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} to ${new Date(receipt.billingPeriodEnd).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`
    : null;
  const hostelName = receipt.hostelName || 'Hostel Residence';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-color)', padding: '48px 20px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ position: 'fixed', top: '-10%', left: '-5%', width: 500, height: 500, background: 'var(--accent-primary)', filter: 'blur(200px)', opacity: 0.15, borderRadius: '50%', zIndex: 0 }} />
      <div style={{ position: 'fixed', bottom: '-10%', right: '-5%', width: 600, height: 600, background: 'var(--accent-secondary)', filter: 'blur(150px)', opacity: 0.15, borderRadius: '50%', zIndex: 0 }} />

      <div
        className="glass-panel animate-fade-in receipt-card"
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: 680,
          width: '100%',
          padding: 32,
          borderTop: '4px solid var(--accent-primary)'
        }}
      >
        {/* Top Header: Highlighted Hostel Name + Hostelio Side Brand */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', paddingBottom: 20, borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: 24 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <Building2 size={22} color="var(--accent-primary)" />
              <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>
                {hostelName}
              </h1>
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Official Payment Receipt &bull; #{receiptNo}
            </div>
          </div>

          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
            <div style={{ padding: '4px 10px', borderRadius: 8, background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(99,102,241,0.28)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.06em', color: '#a5b4fc' }}>
              POWERED BY HOSTELIO
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', background: 'rgba(16,185,129,0.12)', color: '#10b981', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600 }}>
              <CheckCircle2 size={14} /> Paid &amp; Verified
            </div>
          </div>
        </div>

        {/* Amount Hero + Round PAID Seal Stamp */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 20,
            flexWrap: 'wrap',
            background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(16,185,129,0.08))',
            padding: '24px 26px',
            borderRadius: 16,
            border: '1px solid rgba(255,255,255,0.08)',
            marginBottom: 24
          }}
        >
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
              Total Amount Paid
            </div>
            <div style={{ fontSize: '2.5rem', fontWeight: 800, color: '#fff', margin: '4px 0' }}>
              ₹{Number(receipt.finalAmount).toFixed(2)}
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              <Calendar size={14} /> Paid on {paidDateFormatted}
            </div>
            {stayPeriodLabel && (
              <div style={{ fontSize: '0.84rem', color: '#c7d2fe', fontWeight: 600, marginTop: 4 }}>
                Stay Period: {stayPeriodLabel}
              </div>
            )}
          </div>

          {/* Round PAID Seal Stamp */}
          <div
            aria-label="Paid official round seal"
            style={{
              width: 108,
              height: 108,
              borderRadius: '50%',
              border: '3px solid #10b981',
              padding: 4,
              transform: 'rotate(-14deg)',
              boxShadow: '0 0 24px rgba(16,185,129,0.2)',
              flexShrink: 0
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                border: '1.5px dashed rgba(16,185,129,0.75)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#10b981',
                textAlign: 'center',
                lineHeight: 1.1
              }}
            >
              <span style={{ fontSize: '0.56rem', fontWeight: 700, letterSpacing: '0.08em' }}>VERIFIED</span>
              <span style={{ fontSize: '1.3rem', fontWeight: 900, letterSpacing: '0.08em', margin: '2px 0' }}>PAID</span>
              <span style={{ fontSize: '0.55rem', fontWeight: 600 }}>{paidDateFormatted}</span>
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="responsive-grid-sm" style={{ gap: 14, marginBottom: 24 }}>
          <div style={{ background: 'rgba(255,255,255,0.025)', padding: 16, borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', fontSize: '0.78rem', marginBottom: 6 }}>
              <User size={14} /> Issued To (Resident)
            </div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#fff' }}>{receipt.fullName}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 3 }}>
              Room {receipt.roomNumber || 'N/A'} &bull; Bed {receipt.bedNumber || 'N/A'}
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.025)', padding: 16, borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', fontSize: '0.78rem', marginBottom: 6 }}>
              <Hash size={14} /> Receipt &amp; Hostel
            </div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#a5b4fc' }}>{hostelName}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 3 }}>
              Ref: #{receiptNo}
            </div>
          </div>
        </div>

        {/* Certification Note */}
        <div style={{ padding: '12px 16px', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 12, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          <ShieldCheck size={20} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
          <span>Certified electronic payment receipt issued by <strong style={{ color: '#fff' }}>{hostelName}</strong> via Hostelio.</span>
        </div>

        <button
          onClick={handleDownloadPdf}
          className="btn btn-primary"
          style={{ width: '100%', padding: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: '0.95rem' }}
        >
          <Download size={18} /> Download Certified PDF Receipt (with PAID Seal)
        </button>
      </div>
    </div>
  );
}
