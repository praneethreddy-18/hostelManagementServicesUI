import { useEffect, useState } from 'react';
import {
  X,
  Mail,
  Phone,
  ShieldCheck,
  BedDouble,
  Calendar,
  MapPin,
  Briefcase,
  Users,
  Edit2,
  Trash2,
  IdCard,
  Loader2,
  Building2
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';
import { useToast } from './ui/ToastProvider';
import { useConfirm } from './ui/ConfirmDialog';
import { formatNetworkError, parseApiError } from '../utils/apiError';

export interface ResidentDetailModalProps {
  candidateId: string | null;
  initialResident?: any;
  onClose: () => void;
  onEdit?: (resident: any) => void;
  onDeleted?: (candidateId: string) => void;
}

const maskAadhar = (aadhar?: string) => {
  const clean = (aadhar || '').replace(/\D/g, '');
  if (clean.length !== 12) return clean || 'N/A';
  return `XXXX-XXXX-${clean.slice(-4)}`;
};

const safeImageUrl = (url?: string) => {
  const raw = (url || '').trim();
  if (!raw) return '';
  if (raw.startsWith('/') || raw.startsWith('https://') || raw.startsWith('http://') || raw.startsWith('data:image/')) {
    return raw;
  }
  return '';
};

export function ResidentAvatar({
  fullName,
  photoUrl,
  size = 42
}: {
  fullName?: string;
  photoUrl?: string;
  size?: number;
}) {
  const validPhoto = safeImageUrl(photoUrl);
  if (validPhoto) {
    return (
      <img
        src={validPhoto}
        alt={fullName || 'Resident'}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          border: '1px solid rgba(255,255,255,0.18)',
          flexShrink: 0
        }}
      />
    );
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: 'var(--gradient-primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 700,
        fontSize: Math.max(12, Math.round(size * 0.38)),
        color: '#fff',
        flexShrink: 0
      }}
    >
      {fullName ? fullName.charAt(0).toUpperCase() : 'R'}
    </div>
  );
}

export default function ResidentDetailModal({
  candidateId,
  initialResident,
  onClose,
  onEdit,
  onDeleted
}: ResidentDetailModalProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const [resident, setResident] = useState<any | null>(initialResident || null);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!candidateId) {
      setResident(null);
      return;
    }

    setResident(initialResident || null);
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/api/Candidates/resident/${candidateId}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        if (!cancelled && res.ok) {
          const data = await res.json();
          setResident(data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [candidateId, initialResident]);

  useEffect(() => {
    if (!candidateId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [candidateId, deleting, onClose]);

  if (!candidateId) return null;

  const statusStr = (resident?.status || 'Active').toString();
  const isActive = statusStr === 'Active' || statusStr === '1';
  const isVacated = statusStr === 'Vacated' || statusStr === '2';
  const statusLabel = isActive ? 'Active' : isVacated ? 'Vacated' : statusStr === '3' ? 'Suspended' : statusStr;
  const statusBg = isActive ? 'rgba(16,185,129,0.14)' : isVacated ? 'rgba(156,163,175,0.16)' : 'rgba(239,68,68,0.14)';
  const statusColor = isActive ? '#10b981' : isVacated ? '#9ca3af' : '#ef4444';

  const photo = safeImageUrl(resident?.photoUrl);
  const aadharFront = safeImageUrl(resident?.aadharFrontImageUrl);
  const aadharBack = safeImageUrl(resident?.aadharBackImageUrl);

  const handleDelete = async () => {
    const ok = await confirm({
      title: 'Delete Resident?',
      description: `Remove ${resident?.fullName || 'this resident'} and release their assigned bed? This action cannot be undone.`,
      confirmText: 'Delete Resident',
      cancelText: 'Cancel',
      variant: 'danger'
    });
    if (!ok) return;

    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/Candidates/resident/${candidateId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        toast.success(`${resident?.fullName || 'Resident'} removed and bed released.`, 'Resident Deleted');
        onDeleted?.(candidateId);
        onClose();
      } else {
        const parsed = await parseApiError(res, 'Failed to delete resident.');
        toast.error(parsed.message, 'Delete Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to delete resident right now.'), 'Network Error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      style={{ zIndex: 200 }}
      onClick={e => {
        if (e.target === e.currentTarget && !deleting) onClose();
      }}
    >
      <div
        className="glass-panel animate-fade-in"
        style={{
          width: '100%',
          maxWidth: 860,
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: 28,
          position: 'relative'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ fontSize: '1.35rem', margin: 0 }}>Resident Profile</h2>
            {loading && <Loader2 size={16} className="animate-spin" color="var(--accent-primary)" />}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="btn-glass"
            style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 10 }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="resident-detail-grid">
          {/* Left Column: Elaborate Photo + Status + Actions */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              padding: 18,
              borderRadius: 16,
              background: 'rgba(255,255,255,0.025)',
              border: '1px solid rgba(255,255,255,0.08)'
            }}
          >
            {photo ? (
              <img
                src={photo}
                alt={resident?.fullName || 'Resident'}
                style={{
                  width: '100%',
                  height: 240,
                  objectFit: 'cover',
                  borderRadius: 14,
                  border: '2px solid rgba(99,102,241,0.4)',
                  boxShadow: '0 14px 32px rgba(0,0,0,0.35)'
                }}
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: 240,
                  borderRadius: 14,
                  background: 'var(--gradient-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '3.5rem',
                  fontWeight: 700,
                  color: '#fff',
                  boxShadow: '0 14px 32px rgba(0,0,0,0.28)'
                }}
              >
                {resident?.fullName ? resident.fullName.charAt(0).toUpperCase() : 'R'}
              </div>
            )}

            <span
              style={{
                padding: '5px 14px',
                borderRadius: 100,
                fontSize: '0.82rem',
                fontWeight: 600,
                background: statusBg,
                color: statusColor
              }}
            >
              {statusLabel}
            </span>

            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              {onEdit && resident && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(resident);
                  }}
                  className="btn btn-glass"
                  style={{ width: '100%', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: 8 }}
                >
                  <Edit2 size={14} color="var(--accent-primary)" /> Edit Resident
                </button>
              )}
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="btn"
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  background: 'rgba(239,68,68,0.14)',
                  color: '#f87171',
                  border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: 10,
                  padding: '9px 14px',
                  fontWeight: 600
                }}
              >
                <Trash2 size={14} /> {deleting ? 'Deleting...' : 'Delete Resident'}
              </button>
            </div>
          </div>

          {/* Right Column: Detailed Information */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ paddingBottom: 14, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <h3 style={{ fontSize: '1.45rem', margin: '0 0 4px', color: '#fff' }}>
                {resident?.fullName || 'Loading...'}
              </h3>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Briefcase size={14} /> {resident?.occupation || 'Resident'}
                </span>
                {resident?.gender && <span>&bull; {resident.gender}</span>}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
              <DetailBlock icon={<Mail size={14} />} label="Email" value={resident?.email} />
              <DetailBlock icon={<Phone size={14} />} label="Phone" value={resident?.phoneNumber} />
              <DetailBlock icon={<Building2 size={14} />} label="Hostel" value={resident?.hostelName} />
              <DetailBlock
                icon={<BedDouble size={14} />}
                label="Floor / Room / Bed"
                value={`${resident?.floorName || '-'} • Room ${resident?.roomNumber || '-'} • Bed ${resident?.bedNumber || '-'}`}
              />
              <DetailBlock
                icon={<Calendar size={14} />}
                label="Move-In Date"
                value={resident?.moveInDate ? new Date(resident.moveInDate).toLocaleDateString() : '-'}
              />
              <DetailBlock
                icon={<Calendar size={14} />}
                label="Date of Birth"
                value={resident?.dateOfBirth ? new Date(resident.dateOfBirth).toLocaleDateString() : '-'}
              />
              <DetailBlock
                icon={<ShieldCheck size={14} color="#10b981" />}
                label="Aadhar Number"
                value={maskAadhar(resident?.aadharNumber)}
              />
              <DetailBlock
                icon={<Users size={14} />}
                label="Guardian"
                value={resident?.guardianName ? `${resident.guardianName} (${resident.guardianPhone || 'N/A'})` : '-'}
              />
              <DetailBlock
                icon={<Users size={14} />}
                label="Father"
                value={resident?.fatherName ? `${resident.fatherName} (${resident.fatherMobile || 'N/A'})` : '-'}
              />
              <DetailBlock
                icon={<Users size={14} />}
                label="Mother"
                value={resident?.motherName ? `${resident.motherName} (${resident.motherMobile || 'N/A'})` : '-'}
              />
            </div>

            <DetailBlock icon={<MapPin size={14} />} label="Permanent Address" value={resident?.permanentAddress} />

            {(aadharFront || aadharBack) && (
              <div style={{ paddingTop: 6 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <IdCard size={14} color="#a5b4fc" /> Aadhar KYC Documents
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  {aadharFront && (
                    <a href={aadharFront} target="_blank" rel="noopener noreferrer" style={{ display: 'block', borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <img src={aadharFront} alt="Aadhar Front" style={{ width: '100%', height: 110, objectFit: 'cover', display: 'block' }} />
                    </a>
                  )}
                  {aadharBack && (
                    <a href={aadharBack} target="_blank" rel="noopener noreferrer" style={{ display: 'block', borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <img src={aadharBack} alt="Aadhar Back" style={{ width: '100%', height: 110, objectFit: 'cover', display: 'block' }} />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailBlock({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string }) {
  return (
    <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>
        {icon} {label}
      </div>
      <div style={{ fontSize: '0.9rem', fontWeight: 500, color: '#e2e8f0', wordBreak: 'break-word' }}>
        {value || 'N/A'}
      </div>
    </div>
  );
}
