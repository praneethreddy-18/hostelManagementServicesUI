import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { X, Download, Copy, ExternalLink, QrCode, AlertTriangle } from 'lucide-react';
import { useToast } from './ui/ToastProvider';

export interface HostelQrModalProps {
  hostel: { id: string; name: string } | null;
  onClose: () => void;
}

export default function HostelQrModal({ hostel, onClose }: HostelQrModalProps) {
  const toast = useToast();
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const [baseUrl, setBaseUrl] = useState(
    () => (import.meta.env.VITE_PUBLIC_APP_URL || window.location.origin).replace(/\/+$/, '')
  );

  if (!hostel) return null;

  const cleanBase = baseUrl.trim().replace(/\/+$/, '') || window.location.origin;
  const registrationUrl = `${cleanBase}/join/${hostel.id}`;
  const isLocalhost = /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(cleanBase);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(registrationUrl);
      toast.success('Registration link copied to clipboard.', 'Copied');
    } catch {
      toast.error('Unable to copy link automatically.', 'Copy Failed');
    }
  };

  const handleDownload = () => {
    const canvas = canvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${(hostel.name || 'hostel').replace(/\s+/g, '_')}_Onboarding_QR.png`;
    link.click();
    toast.success('QR code PNG downloaded.', 'Downloaded');
  };

  return (
    <div
      className="modal-overlay"
      style={{ zIndex: 220 }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-panel animate-fade-in modal-card" style={{ maxWidth: 460, textAlign: 'center', padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <QrCode size={20} />
            </div>
            <div style={{ textAlign: 'left' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem' }}>Resident Onboarding QR</h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{hostel.name}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-glass"
            style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8 }}
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
          Residents scan this QR code to verify their email, accept Terms &amp; Conditions, and submit KYC for approval.
        </p>

        <div className="input-group" style={{ textAlign: 'left', marginBottom: 12 }}>
          <label style={{ fontSize: '0.78rem' }}>Public / LAN App URL (used inside QR)</label>
          <input
            type="text"
            className="input-field"
            style={{ padding: '8px 12px', fontSize: '0.84rem' }}
            value={baseUrl}
            onChange={e => setBaseUrl(e.target.value)}
            placeholder="http://192.168.1.10:5173"
          />
        </div>

        {isLocalhost && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              color: '#fbbf24',
              fontSize: '0.78rem',
              textAlign: 'left',
              marginBottom: 14
            }}
          >
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Mobile phones cannot open <strong>localhost</strong>. Replace <code>localhost</code> above with your PC&apos;s Wi-Fi IP (run <code>ipconfig</code>, e.g. <code>http://192.168.1.10:5173</code>) or your deployed domain.
            </span>
          </div>
        )}

        <div
          ref={canvasWrapRef}
          style={{
            display: 'inline-block',
            padding: 16,
            background: '#ffffff',
            borderRadius: 16,
            boxShadow: '0 12px 30px rgba(0,0,0,0.35)',
            marginBottom: 14
          }}
        >
          <QRCodeCanvas value={registrationUrl} size={200} includeMargin />
        </div>

        <div
          style={{
            padding: '8px 12px',
            borderRadius: 10,
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            fontSize: '0.76rem',
            color: '#cbd5e1',
            wordBreak: 'break-all',
            marginBottom: 16
          }}
        >
          {registrationUrl}
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" onClick={handleCopy} className="btn btn-glass" style={{ flex: 1, justifyContent: 'center', gap: 6 }}>
            <Copy size={14} /> Copy Link
          </button>
          <button type="button" onClick={handleDownload} className="btn btn-primary" style={{ flex: 1, justifyContent: 'center', gap: 6 }}>
            <Download size={14} /> Download QR
          </button>
        </div>

        <a
          href={registrationUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            marginTop: 14,
            fontSize: '0.82rem',
            color: '#a5b4fc',
            textDecoration: 'none'
          }}
        >
          <ExternalLink size={13} /> Open Onboarding Form
        </a>
      </div>
    </div>
  );
}
