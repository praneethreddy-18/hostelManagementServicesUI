import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { DollarSign, Download, MessageSquare, Send, X, CheckCircle2, Clock, Copy, Check, FileText, Search, Filter } from 'lucide-react';
import { downloadReceiptPdf, generateReceiptPdf } from '../utils/receiptPdf';
import { useToast } from '../components/ui/ToastProvider';
import { useConfirm } from '../components/ui/ConfirmDialog';
import { formatNetworkError, parseApiError } from '../utils/apiError';
import ResidentDetailModal, { ResidentAvatar } from '../components/ResidentDetailModal';

export default function Billing() {
  const toast = useToast();
  const confirm = useConfirm();
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [hostelStats, setHostelStats] = useState<any>(null);
  const [activeHostel, setActiveHostel] = useState<any>(null);
  const [generatingDues, setGeneratingDues] = useState(false);
  const [copied, setCopied] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Paid' | 'Pending' | 'Overdue'>('All');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [payModal, setPayModal] = useState<{ payment: any; months: 1 | 2 | 3; submitting: boolean } | null>(null);

  // WhatsApp Message Composer Modal State
  const [waModal, setWaModal] = useState<{
    isOpen: boolean;
    candidateName: string;
    candidatePhone: string;
    messageType: 'pending' | 'received' | 'summary';
    customMessage: string;
    paymentData?: any;
    pdfFileName?: string;
  }>({
    isOpen: false,
    candidateName: '',
    candidatePhone: '',
    messageType: 'pending',
    customMessage: '',
    paymentData: null,
    pdfFileName: ''
  });

  const fetchData = async () => {
    try {
      // 1. Fetch hostels
      const resHostel = await fetch(`${API_BASE_URL}/api/Hostels`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      if (resHostel.ok) {
        const hostels = await resHostel.json();
        if (hostels.length > 0) {
          const firstHostelId = hostels[0].id;
          setActiveHostel(hostels[0]);

          // 2. Fetch stats for Billing header
          const resStats = await fetch(`${API_BASE_URL}/api/Dashboard/stats/hostel/${firstHostelId}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
          if (resStats.ok) setHostelStats(await resStats.json());

          // 3. Fetch all candidates to get their payments
          const resCands = await fetch(`${API_BASE_URL}/api/Candidates/hostel/${firstHostelId}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
          if (resCands.ok) {
            const cands = await resCands.json();

            let allPayments: any[] = [];
            for (const cand of cands) {
              const resPay = await fetch(`${API_BASE_URL}/api/Payments/candidate/${cand.candidateId}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
              if (resPay.ok) {
                const pays = await resPay.json();
                allPayments = [...allPayments, ...pays.map((p: any) => ({
                  ...p,
                  candidateId: cand.candidateId,
                  photoUrl: cand.photoUrl,
                  candidateName: cand.fullName,
                  candidatePhone: cand.phoneNumber,
                  roomNumber: cand.roomNumber,
                  bedNumber: cand.bedNumber,
                  hostelName: cand.hostelName || hostels[0].name
                }))];
              }
            }

            setPayments(allPayments.sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime()));
          }
        }
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const downloadReceipt = (payment: any) => {
    return downloadReceiptPdf(payment);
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

  const submitAdvancePayment = async () => {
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
        const parsed = await parseApiError(res, 'Could not process payment.');
        toast.error(parsed.message, 'Payment Failed');
        setPayModal(prev => (prev ? { ...prev, submitting: false } : null));
        return;
      }

      const receipt = await res.json().catch(() => null);
      setPayModal(null);
      await fetchData();

      const totalPaid = receipt?.finalAmount ?? payment.finalAmount * months;
      toast.success(
        `Payment of ₹${totalPaid} (${months} ${months === 1 ? 'Month' : 'Months'}) recorded for ${payment.candidateName}.`,
        'Payment Recorded'
      );

      const updatedPayment = { ...payment, finalAmount: totalPaid, status: 'Paid', paidDate: new Date().toISOString() };
      const sendReceipt = await confirm({
        title: 'Send Official Receipt?',
        description: `Send the official receipt for ${months} ${months === 1 ? 'month' : 'months'} (₹${totalPaid}) to ${payment.candidateName} on WhatsApp?`,
        confirmText: 'Send on WhatsApp',
        cancelText: 'Later',
        variant: 'primary'
      });
      if (sendReceipt) {
        openWhatsAppModal(updatedPayment, 'received');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to record payment.'), 'Network Error');
      setPayModal(prev => (prev ? { ...prev, submitting: false } : null));
    }
  };

  const formatWhatsAppPhone = (phone?: string) => {
    const digits = (phone || '').replace(/\D/g, '');
    if (!digits) return '';
    return digits.length === 10 ? `91${digits}` : digits;
  };

  const buildWhatsAppMessage = (payment: any, type: 'pending' | 'received') => {
    const hostelName = payment.hostelName || activeHostel?.name || 'Hostel Residence';
    const dueDate = new Date(payment.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const billingPeriod = formatCycleRange(payment);
    const receiptNo = payment.paymentId ? `REC-${payment.paymentId.substring(0, 8).toUpperCase()}` : `REC-${Date.now().toString().slice(-6)}`;

    if (type === 'pending') {
      return {
        filename: '',
        text:
          `🔔 *${hostelName.toUpperCase()} — PAYMENT REMINDER*\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `👤 *Resident:* ${payment.candidateName}\n` +
          `🗓️ *Month:* ${billingPeriod}\n` +
          `💰 *Amount Due:* ₹${payment.finalAmount}\n` +
          `⏰ *Due Date:* ${dueDate}\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `Hi ${payment.candidateName}, this is a gentle reminder regarding your pending hostel fee. Please clear the dues at your earliest convenience.\n` +
          `_Powered by Hostelio_`
      };
    }

    const filename = `Receipt_${receiptNo}_${payment.candidateName.replace(/\s+/g, '_')}.pdf`;
    const paidDateStr = payment.paidDate
      ? new Date(payment.paidDate).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })
      : new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
    const roomInfo = payment.roomNumber ? `Room ${payment.roomNumber} / Bed ${payment.bedNumber || 'N/A'}` : 'Hostel Stay';
    const receiptLink = payment.paymentId
      ? `${window.location.origin}/receipt/${payment.paymentId}${payment.receiptToken ? `?token=${encodeURIComponent(payment.receiptToken)}` : ''}`
      : '';

    return {
      filename,
      text:
        `🧾 *${hostelName.toUpperCase()} — PAYMENT RECEIPT*\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `📄 *Receipt No:* #${receiptNo}\n` +
        `👤 *Resident:* ${payment.candidateName}\n` +
        `🛏️ *Accommodation:* ${roomInfo}\n` +
        `🗓️ *Billing Period:* ${billingPeriod}\n` +
        `📅 *Paid Date:* ${paidDateStr}\n` +
        `💵 *Amount Paid:* ₹${payment.finalAmount}\n` +
        `✅ *Status:* PAID & VERIFIED\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        (receiptLink ? `🔗 *View & Download PDF Receipt:*\n${receiptLink}\n\n` : '') +
        `Thank you for your timely payment!\n` +
        `_Powered by Hostelio_`
    };
  };

  const openWhatsAppModal = (payment: any, defaultType: 'pending' | 'received') => {
    const { filename, text } = buildWhatsAppMessage(payment, defaultType);

    setCopied(false);
    setWaModal({
      isOpen: true,
      candidateName: payment.candidateName,
      candidatePhone: payment.candidatePhone,
      messageType: defaultType,
      customMessage: text,
      paymentData: payment,
      pdfFileName: filename
    });
  };

  const [sendingMeta, setSendingMeta] = useState(false);

  const handleSendViaMeta = async () => {
    if (!waModal.paymentData?.paymentId) return;
    setSendingMeta(true);
    try {
      const formData = new FormData();
      formData.append('customMessage', waModal.customMessage);

      if (waModal.paymentData) {
        const doc = generateReceiptPdf(waModal.paymentData);
        const pdfBlob = doc.output('blob');
        const fileName = waModal.pdfFileName || `Receipt_${waModal.paymentData.paymentId.substring(0, 8)}.pdf`;
        formData.append('pdfFile', pdfBlob, fileName);
      }

      const res = await fetch(`${API_BASE_URL}/api/Payments/receipt-whatsapp/${waModal.paymentData.paymentId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: formData
      });
      if (res.ok) {
        toast.success('Official PDF receipt sent via Meta WhatsApp.', 'Receipt Sent');
        setWaModal({ ...waModal, isOpen: false });
      } else {
        const parsed = await parseApiError(res, 'Failed to send via Meta WhatsApp Cloud API.');
        toast.error(parsed.message, 'WhatsApp Delivery Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Network error while sending WhatsApp receipt.'), 'Network Error');
    } finally {
      setSendingMeta(false);
    }
  };

  const handleShareOrSendWhatsApp = () => {
    const cleanPhone = formatWhatsAppPhone(waModal.candidatePhone);
    if (!cleanPhone) {
      toast.warning('No phone number is saved for this resident.', 'Missing Phone Number');
      return;
    }

    const whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(waModal.customMessage)}`;
    window.open(whatsappUrl, '_blank');
    toast.info('Redirected to resident WhatsApp with receipt link.', 'WhatsApp Opened');
    setWaModal({ ...waModal, isOpen: false });
  };

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(waModal.customMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleGenerateDueCycles = async () => {
    if (!activeHostel?.id) return;
    setGeneratingDues(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/Payments/hostel/${activeHostel.id}/generate-dues`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || 'Unable to generate billing cycles.');
      }
      toast.success(data?.message || 'Billing cycles checked.', 'Billing Cycles');
      await fetchData();
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Failed to generate billing cycles.'), 'Generation Failed');
    } finally {
      setGeneratingDues(false);
    }
  };

  const formatCycleRange = (p: any) => {
    const start = p.billingPeriodStart ? new Date(p.billingPeriodStart) : new Date(p.dueDate);
    const end = p.billingPeriodEnd ? new Date(p.billingPeriodEnd) : null;
    const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    return end ? `${fmt(start)} – ${fmt(end)}` : fmt(start);
  };

  const isOverdue = (p: any) => {
    if (p.status === 'Paid') return false;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return new Date(p.dueDate) < todayStart;
  };

  return (
    <div className="page-container">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: 5 }}>Billing & Revenue</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Track anniversary billing cycles (move-in date to move-in date), dues, and WhatsApp receipts.</p>
        </div>
        {activeHostel?.id && (
          <div className="page-header-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleGenerateDueCycles}
              disabled={generatingDues}
              style={{ padding: '10px 18px', fontSize: '0.88rem' }}
            >
              <Clock size={16} /> {generatingDues ? 'Checking Cycles...' : 'Generate Due Cycles'}
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="responsive-grid-sm" style={{ gap: 24, marginBottom: 40 }}>
        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, color: 'var(--text-secondary)' }}>
            <DollarSign size={20} color="#10b981" /> Total Collected
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: '#10b981' }}>
            ₹{hostelStats?.paidRevenue ?? hostelStats?.totalRevenue ?? 0}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, color: 'var(--text-secondary)' }}>
            <Clock size={20} color="#f59e0b" /> Pending Dues
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: '#f59e0b' }}>
            ₹{hostelStats?.pendingRevenue ?? hostelStats?.pendingDues ?? 0}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, color: 'var(--text-secondary)' }}>
            <CheckCircle2 size={20} color="var(--accent-primary)" /> Total Invoices
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>
            {payments.length}
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="glass-panel" style={{ padding: 24 }}>
        <div className="toolbar-row" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Resident Invoices</h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1, justifyContent: 'flex-end', minWidth: 220 }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 200, maxWidth: 340 }}>
              <Search size={16} style={{ position: 'absolute', top: 13, left: 14, color: 'var(--text-secondary)' }} />
              <input
                type="text"
                className="input-field"
                placeholder="Search by name, phone, room, or amount..."
                style={{ paddingLeft: 40 }}
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Filter size={15} color="var(--text-secondary)" />
              <select
                className="input-field"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as 'All' | 'Paid' | 'Pending' | 'Overdue')}
                style={{ width: 145 }}
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Overdue">Overdue</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
              <tr>
                <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Resident</th>
                <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Amount</th>
                <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Billing Cycle</th>
                <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Due Date</th>
                <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Status</th>
                <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const query = searchTerm.trim().toLowerCase();
                const filteredPayments = payments.filter(p => {
                  const matchesSearch =
                    !query ||
                    (p.candidateName || '').toLowerCase().includes(query) ||
                    (p.candidatePhone || '').toLowerCase().includes(query) ||
                    String(p.roomNumber || '').toLowerCase().includes(query) ||
                    String(p.bedNumber || '').toLowerCase().includes(query) ||
                    String(p.finalAmount ?? '').includes(query);

                  const overdue = isOverdue(p);
                  const matchesStatus =
                    statusFilter === 'All' ||
                    (statusFilter === 'Overdue' && overdue) ||
                    (statusFilter === 'Pending' && p.status !== 'Paid' && !overdue) ||
                    (statusFilter === 'Paid' && p.status === 'Paid');

                  return matchesSearch && matchesStatus;
                });

                if (loading) {
                  return <tr><td colSpan={6} style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>Loading invoices...</td></tr>;
                }
                if (filteredPayments.length === 0) {
                  return <tr><td colSpan={6} style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>{payments.length === 0 ? 'No invoices found.' : 'No invoices match your search.'}</td></tr>;
                }
                return filteredPayments.map(p => (
                  <tr key={p.paymentId} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '16px', fontWeight: 500 }}>
                      <button
                        type="button"
                        onClick={() => setSelectedCandidateId(p.candidateId)}
                        title="View resident details"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 10,
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          color: 'inherit',
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                      >
                        <ResidentAvatar fullName={p.candidateName} photoUrl={p.photoUrl} size={34} />
                        <div>
                          <div style={{ color: '#fff', textDecoration: 'underline', textDecorationColor: 'rgba(165,180,252,0.4)', textUnderlineOffset: 3 }}>{p.candidateName}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{p.candidatePhone}</div>
                        </div>
                      </button>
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
                        {formatCycleRange(p)}
                      </span>
                    </td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                      {new Date(p.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td style={{ padding: '16px' }}>
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: 100,
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        background: p.status === 'Paid' ? 'rgba(16,185,129,0.1)' : isOverdue(p) ? 'rgba(239,68,68,0.14)' : 'rgba(245,158,11,0.1)',
                        color: p.status === 'Paid' ? '#10b981' : isOverdue(p) ? '#f87171' : '#f59e0b'
                      }}>
                        {isOverdue(p) ? 'Overdue' : p.status}
                      </span>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        {p.status === 'Paid' ? (
                          <>
                            <button className="btn-glass" style={{ padding: '6px 10px', borderRadius: 8 }} title="Download Receipt" onClick={() => downloadReceipt(p)}>
                              <Download size={15} /> Receipt
                            </button>
                            <button
                              className="btn-glass"
                              style={{ padding: '6px 12px', borderRadius: 8, color: '#10b981', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6 }}
                              onClick={() => openWhatsAppModal(p, 'received')}
                              title="Choose Text / PDF and send via WhatsApp"
                            >
                              <MessageSquare size={14} /> Send WA Receipt
                            </button>
                          </>
                        ) : (
                          <>
                            <button className="btn btn-primary" style={{ padding: '6px 12px', borderRadius: 8, fontSize: '0.85rem' }} onClick={() => handlePay(p)}>
                              Mark Paid
                            </button>
                            <button
                              className="btn-glass"
                              style={{ padding: '6px 12px', borderRadius: 8, color: '#f59e0b', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6 }}
                              onClick={() => openWhatsAppModal(p, 'pending')}
                              title="Send due reminder via WhatsApp"
                            >
                              <MessageSquare size={14} /> Send WA Reminder
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ));
              })()}
            </tbody>
          </table>
        </div>
      </div>

      {/* Advance Payment / Mark Paid Modal */}
      {payModal && (
        <div className="modal-overlay" style={{ zIndex: 210 }}>
          <div className="glass-panel animate-fade-in modal-card-sm" style={{ maxWidth: 460 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Collect Fee Payment</h3>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{payModal.payment.candidateName}</div>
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

            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 10 }}>
              Select how many months to pay (standard or advance):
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
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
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
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={submitAdvancePayment} disabled={payModal.submitting}>
                {payModal.submitting ? 'Recording...' : `Mark Paid (₹${payModal.payment.finalAmount * payModal.months})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Message Preview / Composer Modal */}
      {waModal.isOpen && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in modal-card" style={{ maxWidth: 600 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: waModal.messageType === 'received' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: waModal.messageType === 'received' ? '#10b981' : '#f59e0b' }}>
                  {waModal.messageType === 'received' ? <FileText size={22} /> : <MessageSquare size={22} />}
                </div>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: 2 }}>
                    {waModal.messageType === 'received' ? 'Send Official WhatsApp Receipt' : 'Send WhatsApp Reminder'}
                  </h3>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Recipient: <strong>{waModal.candidateName}</strong> ({waModal.candidatePhone || 'No phone'})
                  </div>
                </div>
              </div>
              <button onClick={() => setWaModal({ ...waModal, isOpen: false })} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {waModal.messageType === 'received' && (
              <div style={{ marginBottom: 18 }}>
                <div className="toolbar-row" style={{ padding: '14px 18px', background: 'linear-gradient(135deg, rgba(99,102,241,0.1) 0%, rgba(16,185,129,0.1) 100%)', border: '1px solid rgba(99,102,241,0.25)', borderRadius: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                      <FileText size={22} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#fff', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <CheckCircle2 size={16} color="#10b981" /> Official PDF Receipt Ready for Direct Delivery
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        Click <strong>⚡ Send PDF Attachment (Meta API)</strong> below to attach and send the actual PDF file directly to resident!
                      </div>
                    </div>
                  </div>
                  {waModal.paymentData && (
                    <button
                      onClick={() => downloadReceipt(waModal.paymentData)}
                      className="btn btn-glass"
                      style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6, borderRadius: 8, whiteSpace: 'nowrap' }}
                      title="Download a copy to device"
                    >
                      <Download size={14} /> Download Copy
                    </button>
                  )}
                </div>
              </div>
            )}

            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                  WhatsApp Message Caption:
                </label>
                <button
                  onClick={handleCopyMessage}
                  className="btn btn-glass"
                  style={{ padding: '3px 10px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 5, borderRadius: 6, color: copied ? '#10b981' : 'inherit' }}
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  {copied ? 'Copied!' : 'Copy Caption'}
                </button>
              </div>
              <textarea
                className="input-field"
                rows={waModal.messageType === 'received' ? 7 : 8}
                value={waModal.customMessage}
                onChange={e => setWaModal({ ...waModal, customMessage: e.target.value })}
                style={{ width: '100%', resize: 'vertical', fontFamily: 'monospace', fontSize: '0.86rem', lineHeight: '1.45' }}
              />
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
              <div>
                {waModal.messageType === 'received' && waModal.paymentData && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleSendViaMeta}
                    disabled={sendingMeta}
                    style={{
                      fontSize: '0.88rem',
                      padding: '10px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                      border: 'none',
                      boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)'
                    }}
                    title="Sends actual PDF file document attachment with caption to resident via Meta WhatsApp Cloud API"
                  >
                    <Send size={15} /> {sendingMeta ? 'Dispatching PDF Attachment...' : '⚡ Send PDF Attachment (Meta API)'}
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-glass" onClick={() => setWaModal({ ...waModal, isOpen: false })}>
                  Cancel
                </button>
                <button
                  className="btn btn-glass"
                  style={{ borderColor: '#10b981', color: '#10b981', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px' }}
                  onClick={handleShareOrSendWhatsApp}
                  title="Redirects to resident's WhatsApp number with receipt link"
                >
                  <MessageSquare size={15} /> Open in WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ResidentDetailModal
        candidateId={selectedCandidateId}
        onClose={() => setSelectedCandidateId(null)}
        onDeleted={() => fetchData()}
      />

    </div>
  );
}
