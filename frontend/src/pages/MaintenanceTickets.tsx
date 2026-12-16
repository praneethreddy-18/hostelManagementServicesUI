import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, AlertCircle, Building2, Phone, User, Check, RefreshCw } from 'lucide-react';
import { useToast } from '../components/ui/ToastProvider';
import { formatNetworkError, parseApiError } from '../utils/apiError';
import ResidentDetailModal from '../components/ResidentDetailModal';

interface ComplaintItem {
  id: string;
  candidateId: string;
  candidateName: string;
  candidatePhone: string;
  roomNumber: string;
  bedNumber: string;
  title: string;
  description: string;
  status: string;
  createdAt: string;
}

export default function MaintenanceTickets() {
  const toast = useToast();
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [hostels, setHostels] = useState<any[]>([]);
  const [selectedHostelId, setSelectedHostelId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);

  const fetchHostelsAndComplaints = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const resHostel = await fetch(`${API_BASE_URL}/api/Hostels`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (resHostel.ok) {
        const hostelsData = await resHostel.json();
        setHostels(hostelsData);

        if (hostelsData.length > 0) {
          const activeId = selectedHostelId || hostelsData[0].id;
          setSelectedHostelId(activeId);
          await loadComplaints(activeId, token!);
        }
      }
    } catch(e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadComplaints = async (hostelId: string, token: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/Complaints/hostel/${hostelId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setComplaints(await res.json());
      }
    } catch(e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchHostelsAndComplaints();
  }, []);

  const handleHostelChange = (id: string) => {
    setSelectedHostelId(id);
    const token = localStorage.getItem('token');
    loadComplaints(id, token!);
  };

  const handleUpdateStatus = async (complaintId: string, newStatus: string) => {
    setUpdatingId(complaintId);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/Complaints/${complaintId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        setComplaints(prev => prev.map(c => c.id === complaintId ? { ...c, status: newStatus } : c));
        toast.success(`Ticket status updated to ${newStatus}.`, 'Ticket Updated');
      } else {
        const parsed = await parseApiError(res, 'Failed to update ticket status.');
        toast.error(parsed.message, 'Update Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to update ticket status right now.'), 'Network Error');
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = filterStatus === 'all' 
    ? complaints 
    : complaints.filter(c => c.status.toLowerCase() === filterStatus.toLowerCase());

  const openCount = complaints.filter(c => c.status === 'Open').length;
  const inProgressCount = complaints.filter(c => c.status === 'InProgress').length;
  const resolvedCount = complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;

  return (
    <div className="page-container">
      
      {/* Header */}
      <div className="page-header">
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', background: 'rgba(239,68,68,0.12)', color: '#ef4444', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600, marginBottom: 10 }}>
            RESIDENT OPERATIONS & SUPPORT
          </div>
          <h1 style={{ fontSize: '2rem', marginBottom: 6 }}>Maintenance & Issue Tickets</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Track and resolve repair requests submitted by residents across rooms and common areas.
          </p>
        </div>

        <div className="page-header-actions">
          <button 
            className="btn btn-glass"
            onClick={() => {
              const token = localStorage.getItem('token');
              if (selectedHostelId && token) loadComplaints(selectedHostelId, token);
            }}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px' }}
          >
            <RefreshCw size={16} /> Refresh Tickets
          </button>
        </div>
      </div>

      {/* Hostel Selector bar */}
      <div className="glass-panel" style={{ padding: '14px 24px', marginBottom: 28, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>
          <Building2 size={18} color="var(--accent-primary)" />
          <span>Active Hostel:</span>
        </div>
        
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1 }}>
          {hostels.map(h => (
            <button
              key={h.id}
              onClick={() => handleHostelChange(h.id)}
              className={selectedHostelId === h.id ? 'btn btn-primary' : 'btn btn-glass'}
              style={{ padding: '6px 16px', fontSize: '0.85rem' }}
            >
              {h.name}
            </button>
          ))}
        </div>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18, marginBottom: 32 }}>
        <div 
          onClick={() => setFilterStatus('all')}
          className="glass-panel" 
          style={{ 
            padding: 20, 
            borderRadius: 14, 
            cursor: 'pointer',
            border: filterStatus === 'all' ? '2px solid var(--accent-primary)' : '1px solid rgba(255,255,255,0.06)' 
          }}
        >
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 6 }}>Total Tickets</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{complaints.length}</div>
        </div>

        <div 
          onClick={() => setFilterStatus('open')}
          className="glass-panel" 
          style={{ 
            padding: 20, 
            borderRadius: 14, 
            cursor: 'pointer',
            border: filterStatus === 'open' ? '2px solid #ef4444' : '1px solid rgba(255,255,255,0.06)' 
          }}
        >
          <div style={{ color: '#ef4444', fontSize: '0.85rem', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertCircle size={14} /> Open / Action Required
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#ef4444' }}>{openCount}</div>
        </div>

        <div 
          onClick={() => setFilterStatus('inprogress')}
          className="glass-panel" 
          style={{ 
            padding: 20, 
            borderRadius: 14, 
            cursor: 'pointer',
            border: filterStatus === 'inprogress' ? '2px solid #f59e0b' : '1px solid rgba(255,255,255,0.06)' 
          }}
        >
          <div style={{ color: '#f59e0b', fontSize: '0.85rem', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={14} /> In Progress
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#f59e0b' }}>{inProgressCount}</div>
        </div>

        <div 
          onClick={() => setFilterStatus('resolved')}
          className="glass-panel" 
          style={{ 
            padding: 20, 
            borderRadius: 14, 
            cursor: 'pointer',
            border: filterStatus === 'resolved' ? '2px solid #10b981' : '1px solid rgba(255,255,255,0.06)' 
          }}
        >
          <div style={{ color: '#10b981', fontSize: '0.85rem', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={14} /> Resolved
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10b981' }}>{resolvedCount}</div>
        </div>
      </div>

      {/* Tickets List */}
      <div className="glass-panel" style={{ padding: 28, borderRadius: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>
            {filterStatus === 'all' ? 'All Tickets' : `${filterStatus.toUpperCase()} Tickets`} ({filtered.length})
          </h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Click buttons on each ticket to update progress</span>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>Loading tickets...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 50, textAlign: 'center', color: 'var(--text-secondary)' }}>
            <CheckCircle2 size={36} color="#10b981" style={{ margin: '0 auto 12px', opacity: 0.8 }} />
            <div style={{ fontWeight: 600, fontSize: '1.05rem', color: '#fff', marginBottom: 4 }}>No Tickets Found</div>
            <div style={{ fontSize: '0.85rem' }}>No maintenance complaints matching current filter.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {filtered.map(c => (
              <div 
                key={c.id} 
                style={{ 
                  padding: 20, 
                  background: 'rgba(255,255,255,0.02)', 
                  borderRadius: 12, 
                  border: '1px solid rgba(255,255,255,0.06)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 16
                }}
              >
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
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
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 600, margin: 0 }}>{c.title}</h4>
                  </div>

                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0 0 10px 0', lineHeight: 1.5 }}>
                    {c.description}
                  </p>

                  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedCandidateId(c.candidateId)}
                      title="View resident details"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                        color: '#e2e8f0',
                        cursor: 'pointer',
                        font: 'inherit',
                        textDecoration: 'underline',
                        textDecorationColor: 'rgba(165,180,252,0.4)',
                        textUnderlineOffset: 3
                      }}
                    >
                      <User size={13} color="var(--accent-primary)" /> {c.candidateName}
                    </button>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Phone size={13} color="#10b981" /> {c.candidatePhone}
                    </span>
                    <span>Room {c.roomNumber} • Bed {c.bedNumber}</span>
                    <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Status Action Buttons */}
                <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
                  {c.status !== 'InProgress' && c.status !== 'Resolved' && (
                    <button
                      disabled={updatingId === c.id}
                      onClick={() => handleUpdateStatus(c.id, 'InProgress')}
                      className="btn-glass"
                      style={{ padding: '6px 14px', fontSize: '0.8rem', color: '#f59e0b', borderColor: 'rgba(245,158,11,0.3)' }}
                    >
                      Mark In-Progress
                    </button>
                  )}

                  {c.status !== 'Resolved' && (
                    <button
                      disabled={updatingId === c.id}
                      onClick={() => handleUpdateStatus(c.id, 'Resolved')}
                      className="btn btn-primary"
                      style={{ padding: '6px 14px', fontSize: '0.8rem', background: '#10b981', display: 'flex', alignItems: 'center', gap: 5 }}
                    >
                      <Check size={14} /> Resolve Ticket
                    </button>
                  )}

                  {c.status === 'Resolved' && (
                    <button
                      disabled={updatingId === c.id}
                      onClick={() => handleUpdateStatus(c.id, 'Open')}
                      className="btn-glass"
                      style={{ padding: '6px 12px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}
                    >
                      Re-open
                    </button>
                  )}
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

      <ResidentDetailModal
        candidateId={selectedCandidateId}
        onClose={() => setSelectedCandidateId(null)}
        onDeleted={() => fetchHostelsAndComplaints()}
      />

    </div>
  );
}
