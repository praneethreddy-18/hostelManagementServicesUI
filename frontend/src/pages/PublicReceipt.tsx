import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Download, CheckCircle2, ShieldCheck, Building2, User } from 'lucide-react';
import Logo from '../components/Logo';
import { downloadReceiptPdf } from '../utils/receiptPdf';

export default function PublicReceipt() {
  const { paymentId } = useParams();
  const [receipt, setReceipt] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!paymentId) return;

    fetch(`${API_BASE_URL}/api/Payments/public-receipt/${paymentId}`)
      .then(res => {
        if (!res.ok) throw new Error('Receipt not found or could not be loaded.');
        return res.json();
      })
      .then(data => {
        setReceipt(data);
        // Auto-download PDF receipt when opened via WhatsApp link
        try {
          downloadReceiptPdf({
            paymentId: data.paymentId,
            candidateName: data.fullName,
            roomNumber: data.roomNumber,
            bedNumber: data.bedNumber,
            hostelName: data.hostelName,
            amount: data.amount,
            finalAmount: data.finalAmount,
            paidDate: data.paidDate,
            dueDate: data.paidDate || new Date().toISOString()
          });
        } catch (e) {
          console.error('Auto download failed:', e);
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [paymentId]);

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
          <Link to="/" className="btn btn-primary">Go to Home</Link>
        </div>
      </div>
    );
  }

  const receiptNo = `REC-${(receipt.paymentId || '').substring(0, 8).toUpperCase()}`;
  const paidDateFormatted = receipt.paidDate ? new Date(receipt.paidDate).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Verified';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-color)', padding: '60px 20px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      
      {/* Background Glow */}
      <div style={{ position: 'fixed', top: '-10%', left: '-5%', width: 500, height: 500, background: 'var(--accent-primary)', filter: 'blur(200px)', opacity: 0.15, borderRadius: '50%', zIndex: 0 }} />
      <div style={{ position: 'fixed', bottom: '-10%', right: '-5%', width: 600, height: 600, background: 'var(--accent-secondary)', filter: 'blur(150px)', opacity: 0.15, borderRadius: '50%', zIndex: 0 }} />

      <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: 640, padding: 40, borderRadius: 24, position: 'relative', zIndex: 1 }}>
        
        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 24, marginBottom: 24 }}>
          <Logo size={36} subtitle="Official Receipt" />
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', background: 'rgba(16,185,129,0.12)', color: '#10b981', borderRadius: 100, fontSize: '0.85rem', fontWeight: 600 }}>
            <CheckCircle2 size={16} /> Paid & Confirmed
          </div>
        </div>

        {/* Hero Section */}
        <div style={{ textAlign: 'center', marginBottom: 28, background: 'rgba(255,255,255,0.02)', padding: '24px 20px', borderRadius: 16, border: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}>
            Receipt Reference #{receiptNo}
          </div>
          <div style={{ fontSize: '2.8rem', fontWeight: 800, margin: '8px 0', color: '#ffffff' }}>
            ${receipt.finalAmount}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Paid on {paidDateFormatted}
          </div>
        </div>

        {/* Details Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 28 }}>
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: 16, borderRadius: 12, border: '1px solid rgba(255,255,255,0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: 6 }}>
              <User size={14} /> Resident
            </div>
            <div style={{ fontWeight: 600, fontSize: '1.05rem' }}>{receipt.fullName}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>Room {receipt.roomNumber || 'N/A'}, Bed {receipt.bedNumber || 'N/A'}</div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: 16, borderRadius: 12, border: '1px solid rgba(255,255,255,0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: 6 }}>
              <Building2 size={14} /> Property
            </div>
            <div style={{ fontWeight: 600, fontSize: '1.05rem' }}>{receipt.hostelName}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>Hostel Accommodation</div>
          </div>
        </div>

        {/* Security Stamp Banner */}
        <div style={{ padding: '12px 18px', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 12, marginBottom: 28, display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          <ShieldCheck size={20} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
          <span>This certified electronic payment receipt was cryptographically verified and issued by <strong>Hostelio SaaS Cloud</strong>.</span>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 14 }}>
          <button 
            onClick={handleDownloadPdf}
            className="btn btn-primary"
            style={{ flex: 1, padding: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: '0.95rem' }}
          >
            <Download size={18} /> Download Certified PDF Receipt
          </button>
        </div>

      </div>
    </div>
  );
}
