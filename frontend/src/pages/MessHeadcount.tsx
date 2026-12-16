import { API_BASE_URL } from '../config/api';
import { useState, useEffect } from 'react';
import {
  UtensilsCrossed,
  Coffee,
  Sun,
  Moon,
  Users,
  Printer,
  RefreshCw,
  Building2,
  Phone,
  BedDouble,
  UserX
} from 'lucide-react';
import { useToast } from '../components/ui/ToastProvider';
import { formatNetworkError, parseApiError } from '../utils/apiError';
import ResidentDetailModal, { ResidentAvatar } from '../components/ResidentDetailModal';

interface SkippedMealResident {
  candidateId: string;
  fullName: string;
  photoUrl: string;
  phoneNumber: string;
  roomNumber: string;
  bedNumber: string;
  skippedBreakfast: boolean;
  skippedLunch: boolean;
  skippedDinner: boolean;
}

interface MealHeadcount {
  totalResidents: number;
  breakfastCount: number;
  lunchCount: number;
  dinnerCount: number;
  skippingBreakfast: number;
  skippingLunch: number;
  skippingDinner: number;
  skippedResidents?: SkippedMealResident[];
}

export default function MessHeadcount() {
  const toast = useToast();
  const [hostels, setHostels] = useState<any[]>([]);
  const [selectedHostelId, setSelectedHostelId] = useState<string>('');
  const [headcount, setHeadcount] = useState<MealHeadcount | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [mealFilter, setMealFilter] = useState<'all' | 'breakfast' | 'lunch' | 'dinner'>('all');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);

  useEffect(() => {
    fetchHostels();
  }, []);

  useEffect(() => {
    if (selectedHostelId) {
      fetchHeadcount(selectedHostelId);
    }
  }, [selectedHostelId]);

  const fetchHostels = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/Hostels`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setHostels(data);
        if (data.length > 0) {
          const stored = localStorage.getItem('hostelId') || '';
          const valid = data.find((h: any) => h.id === stored)?.id || data[0].id;
          setSelectedHostelId(valid);
        }
      }
    } catch (err) {
      console.error('Failed to load hostels', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchHeadcount = async (hostelId: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/Meals/headcount/hostel/${hostelId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setHeadcount(data);
      } else {
        const parsed = await parseApiError(res, 'Could not load meal headcount.');
        toast.error(parsed.message, 'Headcount Load Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to load meal headcount right now.'), 'Network Error');
    }
  };

  const hasSkippedCounts = (headcount?.skippingBreakfast || 0) + (headcount?.skippingLunch || 0) + (headcount?.skippingDinner || 0) > 0;
  const apiMissingSkippedList = hasSkippedCounts && headcount?.skippedResidents === undefined;
  const skippedList = headcount?.skippedResidents || [];
  const filteredSkipped = skippedList.filter(r => {
    if (mealFilter === 'breakfast') return r.skippedBreakfast;
    if (mealFilter === 'lunch') return r.skippedLunch;
    if (mealFilter === 'dinner') return r.skippedDinner;
    return true;
  });

  const handlePrintKitchenSlip = () => {
    const selectedHostel = hostels.find(h => h.id === selectedHostelId)?.name || 'Hostel Kitchen';
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.warning('Pop-up blocked by browser. Please allow pop-ups to print the chef slip.', 'Pop-up Blocked');
      return;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>Daily Kitchen Slip - ${selectedHostel}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; color: #111; }
            .slip { max-width: 550px; margin: auto; border: 2px dashed #4f46e5; padding: 24px; border-radius: 12px; }
            .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 12px; margin-bottom: 20px; }
            h1 { margin: 0; font-size: 22px; text-transform: uppercase; color: #4f46e5; }
            .date { color: #666; font-size: 14px; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            th, td { padding: 12px; border-bottom: 1px solid #ddd; text-align: left; }
            th { background: #f3f4f6; font-size: 13px; text-transform: uppercase; }
            .count { font-size: 18px; font-weight: bold; color: #059669; }
            .skip { font-size: 14px; color: #dc2626; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="slip">
            <div class="header">
              <h1>${selectedHostel} - Kitchen Cooking Slip</h1>
              <div class="date">Date: ${new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
              <div style="font-size: 13px; margin-top: 6px;">Total Registered Residents: <strong>${headcount?.totalResidents || 0}</strong></div>
            </div>

            <table>
              <thead>
                <tr>
                  <th>Meal Slot</th>
                  <th>Serving Time</th>
                  <th>Cooking Portions</th>
                  <th>Skipping</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Breakfast</td>
                  <td>07:30 - 09:30 AM</td>
                  <td class="count">${headcount?.breakfastCount || 0} plates</td>
                  <td class="skip">-${headcount?.skippingBreakfast || 0}</td>
                </tr>
                <tr>
                  <td>Lunch</td>
                  <td>12:30 - 02:30 PM</td>
                  <td class="count">${headcount?.lunchCount || 0} plates</td>
                  <td class="skip">-${headcount?.skippingLunch || 0}</td>
                </tr>
                <tr>
                  <td>Dinner</td>
                  <td>07:30 - 10:00 PM</td>
                  <td class="count">${headcount?.dinnerCount || 0} plates</td>
                  <td class="skip">-${headcount?.skippingDinner || 0}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <script>
            window.onload = () => { window.print(); window.setTimeout(() => window.close(), 500); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', color: 'var(--text-secondary)' }}>
        Loading kitchen & mess data...
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', paddingBottom: 60 }}>
      {/* Header */}
      <div className="page-header">
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px', background: 'rgba(99,102,241,0.1)', color: 'var(--accent-primary)', borderRadius: 100, fontSize: '0.85rem', fontWeight: 600, marginBottom: 8 }}>
            <UtensilsCrossed size={16} /> Mess & Food Tracker
          </div>
          <h1 style={{ fontSize: '2.2rem', margin: '0 0 6px 0' }}>Daily Food Headcount</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '1rem' }}>
            Live resident meal attendance and residents who skipped meals today.
          </p>
        </div>

        <div className="page-header-actions">
          {hostels.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.05)', padding: '6px 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)' }}>
              <Building2 size={16} color="var(--accent-primary)" />
              <select
                value={selectedHostelId}
                onChange={(e) => setSelectedHostelId(e.target.value)}
                style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '0.9rem', outline: 'none', cursor: 'pointer' }}
              >
                {hostels.map(h => (
                  <option key={h.id} value={h.id} style={{ background: '#0f172a' }}>{h.name}</option>
                ))}
              </select>
            </div>
          )}

          <button
            onClick={() => selectedHostelId && fetchHeadcount(selectedHostelId)}
            className="btn btn-glass"
            style={{ padding: '8px 14px' }}
            title="Refresh counts"
          >
            <RefreshCw size={16} /> Refresh
          </button>

          <button
            onClick={handlePrintKitchenSlip}
            className="btn btn-primary"
            style={{ padding: '8px 18px', gap: 8 }}
          >
            <Printer size={16} /> Print Chef Slip
          </button>
        </div>
      </div>

      {/* Top Headcount Stat Cards */}
      <div className="responsive-grid-sm" style={{ marginBottom: 28 }}>
        <div className="glass-panel" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>Total Residents</span>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(99,102,241,0.1)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={20} />
            </div>
          </div>
          <div style={{ fontSize: '2.4rem', fontWeight: 700, marginBottom: 4 }}>
            {headcount?.totalResidents || 0}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Active registered occupants
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 24, borderTop: '3px solid #f59e0b' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>Breakfast Count</span>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(245,158,11,0.12)', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Coffee size={20} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
            <span style={{ fontSize: '2.4rem', fontWeight: 700, color: '#f59e0b' }}>
              {headcount?.breakfastCount || 0}
            </span>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              / {headcount?.totalResidents || 0} dining
            </span>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#ef4444', fontWeight: 600 }}>
            {headcount?.skippingBreakfast || 0} residents skipped
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 24, borderTop: '3px solid #3b82f6' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>Lunch Count</span>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(59,130,246,0.12)', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sun size={20} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
            <span style={{ fontSize: '2.4rem', fontWeight: 700, color: '#3b82f6' }}>
              {headcount?.lunchCount || 0}
            </span>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              / {headcount?.totalResidents || 0} dining
            </span>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#ef4444', fontWeight: 600 }}>
            {headcount?.skippingLunch || 0} residents skipped
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 24, borderTop: '3px solid #8b5cf6' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>Dinner Count</span>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(139,92,246,0.12)', color: '#8b5cf6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Moon size={20} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
            <span style={{ fontSize: '2.4rem', fontWeight: 700, color: '#8b5cf6' }}>
              {headcount?.dinnerCount || 0}
            </span>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              / {headcount?.totalResidents || 0} dining
            </span>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#ef4444', fontWeight: 600 }}>
            {headcount?.skippingDinner || 0} residents skipped
          </div>
        </div>
      </div>

      {/* Residents Skipping Meals Today */}
      <div className="glass-panel" style={{ padding: 24 }}>
        <div className="toolbar-row" style={{ marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(239,68,68,0.12)', color: '#f87171', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UserX size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', margin: 0 }}>Residents Skipping Meals Today</h3>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Click any resident to view their full profile details
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {([
              { key: 'all', label: `All (${skippedList.length})` },
              { key: 'breakfast', label: `Breakfast (${headcount?.skippingBreakfast || 0})` },
              { key: 'lunch', label: `Lunch (${headcount?.skippingLunch || 0})` },
              { key: 'dinner', label: `Dinner (${headcount?.skippingDinner || 0})` }
            ] as const).map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setMealFilter(tab.key)}
                className={mealFilter === tab.key ? 'btn btn-primary' : 'btn btn-glass'}
                style={{ padding: '6px 14px', fontSize: '0.82rem', borderRadius: 8 }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="table-responsive">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                <th style={{ padding: '12px 10px', fontWeight: 500 }}>Resident</th>
                <th style={{ padding: '12px 10px', fontWeight: 500 }}>Contact</th>
                <th style={{ padding: '12px 10px', fontWeight: 500 }}>Room / Bed</th>
                <th style={{ padding: '12px 10px', fontWeight: 500 }}>Skipped Meals</th>
              </tr>
            </thead>
            <tbody>
              {apiMissingSkippedList ? (
                <tr>
                  <td colSpan={4} style={{ padding: '36px 10px', textAlign: 'center', color: '#f59e0b' }}>
                    Skipped meal counts were detected, but the backend API needs to be restarted to return resident details.
                  </td>
                </tr>
              ) : filteredSkipped.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: '36px 10px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    No residents have skipped {mealFilter === 'all' ? 'any meals' : mealFilter} today.
                  </td>
                </tr>
              ) : (
                filteredSkipped.map(r => (
                  <tr key={r.candidateId} className="table-row-hover" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '14px 10px' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedCandidateId(r.candidateId)}
                        title="View resident details"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 10,
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          color: '#fff',
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                      >
                        <ResidentAvatar fullName={r.fullName} photoUrl={r.photoUrl} size={36} />
                        <span style={{ fontWeight: 600, textDecoration: 'underline', textDecorationColor: 'rgba(165,180,252,0.4)', textUnderlineOffset: 3 }}>
                          {r.fullName}
                        </span>
                      </button>
                    </td>
                    <td style={{ padding: '14px 10px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Phone size={13} /> {r.phoneNumber || 'N/A'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 10px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <BedDouble size={14} /> Room {r.roomNumber} &bull; Bed {r.bedNumber}
                      </span>
                    </td>
                    <td style={{ padding: '14px 10px' }}>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {r.skippedBreakfast && (
                          <span style={{ padding: '3px 10px', borderRadius: 100, fontSize: '0.76rem', fontWeight: 600, background: 'rgba(245,158,11,0.14)', color: '#f59e0b' }}>
                            Breakfast
                          </span>
                        )}
                        {r.skippedLunch && (
                          <span style={{ padding: '3px 10px', borderRadius: 100, fontSize: '0.76rem', fontWeight: 600, background: 'rgba(59,130,246,0.14)', color: '#60a5fa' }}>
                            Lunch
                          </span>
                        )}
                        {r.skippedDinner && (
                          <span style={{ padding: '3px 10px', borderRadius: 100, fontSize: '0.76rem', fontWeight: 600, background: 'rgba(139,92,246,0.16)', color: '#a78bfa' }}>
                            Dinner
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ResidentDetailModal
        candidateId={selectedCandidateId}
        onClose={() => setSelectedCandidateId(null)}
        onDeleted={() => selectedHostelId && fetchHeadcount(selectedHostelId)}
      />
    </div>
  );
}
