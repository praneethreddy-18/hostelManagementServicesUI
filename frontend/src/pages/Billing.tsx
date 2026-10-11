import { useEffect, useState } from 'react';
import { DollarSign, Download, MessageSquare, Send, X, CheckCircle2, Clock, Copy, Check, FileText } from 'lucide-react';
import { downloadReceiptPdf, generateReceiptPdf } from '../utils/receiptPdf';

export default function Billing() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [hostelStats, setHostelStats] = useState<any>(null);
  const [activeHostel, setActiveHostel] = useState<any>(null);
  const [copied, setCopied] = useState(false);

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
      const resHostel = await fetch('http://localhost:5121/api/Hostels', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }});
      if (resHostel.ok) {
        const hostels = await resHostel.json();
        if (hostels.length > 0) {
          const firstHostelId = hostels[0].id;
          setActiveHostel(hostels[0]);
          
          // 2. Fetch stats for Billing header
          const resStats = await fetch(`http://localhost:5121/api/Dashboard/stats/hostel/${firstHostelId}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }});
          if (resStats.ok) setHostelStats(await resStats.json());

          // 3. Fetch all candidates to get their payments
          const resCands = await fetch(`http://localhost:5121/api/Candidates/hostel/${firstHostelId}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }});
          if (resCands.ok) {
            const cands = await resCands.json();
            
            let allPayments: any[] = [];
            for (const cand of cands) {
              const resPay = await fetch(`http://localhost:5121/api/Payments/candidate/${cand.candidateId}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }});
              if (resPay.ok) {
                const pays = await resPay.json();
                allPayments = [...allPayments, ...pays.map((p: any) => ({ 
                  ...p, 
                  candidateName: cand.fullName, 
                  candidatePhone: cand.phoneNumber,
                  roomNumber: cand.roomNumber,
                  bedNumber: cand.bedNumber,
                  hostelName: cand.hostelName || hostels[0].name
                }))];
              }
            }
            
            setPayments(allPayments.sort((a,b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime()));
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

  const handlePay = async (payment: any) => {
    try {
      const res = await fetch(`http://localhost:5121/api/Payments/pay/${payment.paymentId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        await fetchData();
        const updatedPayment = { ...payment, status: 'Paid', paidDate: new Date().toISOString() };
        if (confirm(`Payment of $${payment.finalAmount} processed successfully!\n\nWould you like to generate the PDF receipt and send it to ${payment.candidateName} via WhatsApp now?`)) {
          openWhatsAppModal(updatedPayment, 'received');
        }
      } else {
        const err = await res.json();
        alert(err.message || JSON.stringify(err));
      }
    } catch (e: any) { alert(e.message); }
  };

  const openWhatsAppModal = (payment: any, defaultType: 'pending' | 'received') => {
    const hostelName = payment.hostelName || activeHostel?.name || 'Hostelio Living';
    const dueDate = new Date(payment.dueDate).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
    const billingPeriod = new Date(payment.dueDate).toLocaleString('default', { month: 'long', year: 'numeric' });
    const receiptNo = payment.paymentId ? `REC-${payment.paymentId.substring(0, 8).toUpperCase()}` : `REC-${Date.now().toString().slice(-6)}`;
    
    let initialMessage = '';
    let generatedFilename = '';

    if (defaultType === 'pending') {
      initialMessage = `🔔 *PAYMENT REMINDER*\n` +
                       `━━━━━━━━━━━━━━━━━━━━━━━━\n` +
                       `🏨 *Hostel:* ${hostelName}\n` +
                       `👤 *Resident:* ${payment.candidateName}\n` +
                       `🗓️ *Month:* ${billingPeriod}\n` +
                       `💰 *Amount Due:* $${payment.finalAmount}\n` +
                       `⏰ *Due Date:* ${dueDate}\n` +
                       `━━━━━━━━━━━━━━━━━━━━━━━━\n` +
                       `Hi ${payment.candidateName}, this is a gentle reminder regarding your pending hostel fee. Please clear the dues at your earliest convenience.\n` +
                       `Thank you!`;
    } else {
      generatedFilename = `Receipt_${receiptNo}_${payment.candidateName.replace(/\s+/g, '_')}.pdf`;
      const receiptLink = `${window.location.origin}/receipt/${payment.paymentId}`;

      initialMessage = `Hello ${payment.candidateName},\n\n` +
                       `Your payment of $${payment.finalAmount} for ${hostelName} has been received and verified!\n\n` +
                       `📄 *Receipt Reference:* #${receiptNo}\n` +
                       `🗓️ *Billing Period:* ${billingPeriod}\n` +
                       `✅ *Status:* PAID & VERIFIED\n\n` +
                       `📥 *Official PDF Receipt Link:*\n` +
                       `${receiptLink}\n\n` +
                       `Thank you for your payment! For any questions, please contact hostel administration.\n` +
                       `_Powered by Hostelio Cloud_`;
    }

    setCopied(false);
    setWaModal({
      isOpen: true,
      candidateName: payment.candidateName,
      candidatePhone: payment.candidatePhone,
      messageType: defaultType,
      customMessage: initialMessage,
      paymentData: payment,
      pdfFileName: generatedFilename
    });
  };

  const [sendingMeta, setSendingMeta] = useState(false);

  const handleSendViaMeta = async () => {
    if (!waModal.paymentData?.paymentId) return;
    setSendingMeta(true);
    try {
      const formData = new FormData();
      formData.append('customMessage', waModal.customMessage);

      // Generate PDF in-memory (0 bytes downloaded to user's laptop)
      if (waModal.paymentData) {
        const doc = generateReceiptPdf(waModal.paymentData);
        const pdfBlob = doc.output('blob');
        const fileName = waModal.pdfFileName || `Receipt_${waModal.paymentData.paymentId.substring(0, 8)}.pdf`;
        formData.append('pdfFile', pdfBlob, fileName);
      }

      const res = await fetch(`http://localhost:5121/api/Payments/receipt-whatsapp/${waModal.paymentData.paymentId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        alert("Receipt with official PDF document attachment sent successfully via Meta WhatsApp!");
        setWaModal({ ...waModal, isOpen: false });
      } else {
        alert(data.message || "Failed to send via Meta WhatsApp Cloud API");
      }
    } catch (err: any) {
      alert(err.message || "Network error");
    } finally {
      setSendingMeta(false);
    }
  };

  const handleShareOrSendWhatsApp = () => {
    if (!waModal.candidatePhone) {
      alert("No phone number available for this resident.");
      return;
    }

    // Direct WhatsApp redirect with pre-filled message & official PDF receipt link
    const cleanPhone = waModal.candidatePhone.replace(/\D/g, '');
    const encodedText = encodeURIComponent(waModal.customMessage);
    window.open(`https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedText}`, '_blank');
    setWaModal({ ...waModal, isOpen: false });
  };

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(waModal.customMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div style={{ padding: '40px 60px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40 }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: 5 }}>Billing & Revenue</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Track payments, dues, and send WhatsApp receipts & reminders.</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24, marginBottom: 40 }}>
        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, color: 'var(--text-secondary)' }}>
            <DollarSign size={20} color="#10b981" /> Total Collected
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: '#10b981' }}>
            ${hostelStats?.totalRevenue || 0}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, color: 'var(--text-secondary)' }}>
            <Clock size={20} color="#f59e0b" /> Pending Dues
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: '#f59e0b' }}>
            ${hostelStats?.pendingDues || 0}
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
        <h3 style={{ fontSize: '1.2rem', marginBottom: 20 }}>Resident Invoices</h3>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
            <tr>
              <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Resident</th>
              <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Amount</th>
              <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Due Date</th>
              <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Status</th>
              <th style={{ padding: '16px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>Loading invoices...</td></tr>
            ) : payments.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>No invoices found.</td></tr>
            ) : (
              payments.map(p => (
                <tr key={p.paymentId} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '16px', fontWeight: 500 }}>
                    <div>{p.candidateName}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{p.candidatePhone}</div>
                  </td>
                  <td style={{ padding: '16px', fontWeight: 600 }}>${p.finalAmount}</td>
                  <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{new Date(p.dueDate).toLocaleDateString()}</td>
                  <td style={{ padding: '16px' }}>
                    <span style={{ padding: '4px 10px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600, background: p.status === 'Paid' ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)', color: p.status === 'Paid' ? '#10b981' : '#f59e0b' }}>
                      {p.status}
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
                            title="Send official payment receipt via WhatsApp"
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
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* WhatsApp Message Preview / Composer Modal */}
      {waModal.isOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel animate-fade-in" style={{ width: 600, padding: 30, maxHeight: '90vh', overflowY: 'auto' }}>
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
                <div style={{ padding: '14px 18px', background: 'linear-gradient(135deg, rgba(16,185,129,0.1) 0%, rgba(6,182,212,0.1) 100%)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                      <FileText size={22} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <CheckCircle2 size={16} /> Official Cloud Receipt Ready
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        Digital receipt link & reference included in message
                      </div>
                    </div>
                  </div>
                  {waModal.paymentData && (
                    <button 
                      onClick={() => downloadReceipt(waModal.paymentData)} 
                      className="btn btn-glass" 
                      style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6, borderRadius: 8, whiteSpace: 'nowrap' }}
                      title="Download PDF copy to device"
                    >
                      <Download size={14} /> Download Copy
                    </button>
                  )}
                </div>

                <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 8, padding: '10px 14px', marginTop: 10, fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={16} color="#10b981" />
                  <span>
                    Click <strong>Open in WhatsApp</strong> below to open the resident's chat directly with the pre-filled receipt details and link. Just hit <strong>Send</strong>!
                  </span>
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
                rows={waModal.messageType === 'received' ? 6 : 8} 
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
                  title="Opens resident's WhatsApp chat with message & direct receipt link"
                >
                  <MessageSquare size={15} /> Open in WhatsApp Web
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
