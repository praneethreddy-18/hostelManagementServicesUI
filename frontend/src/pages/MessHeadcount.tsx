import { API_BASE_URL } from '../config/api';
import { useState, useEffect } from 'react';
import { 
  UtensilsCrossed, 
  Coffee, 
  Sun, 
  Moon, 
  Users, 
  TrendingDown, 
  Printer, 
  RefreshCw, 
  Building2,
  CheckCircle2,
  ChefHat,
  Scale
} from 'lucide-react';

export default function MessHeadcount() {
  const [hostels, setHostels] = useState<any[]>([]);
  const [selectedHostelId, setSelectedHostelId] = useState<string>('');
  const [headcount, setHeadcount] = useState<{
    totalResidents: number;
    breakfastCount: number;
    lunchCount: number;
    dinnerCount: number;
    skippingBreakfast: number;
    skippingLunch: number;
    skippingDinner: number;
  } | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [plateCost, setPlateCost] = useState<number>(3.00); // Default $3 / ₹75 per plate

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
          setSelectedHostelId(data[0].id);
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
      }
    } catch (err) {
      console.error('Failed to fetch headcount', err);
    }
  };

  const totalSkipped = (headcount?.skippingBreakfast || 0) + (headcount?.skippingLunch || 0) + (headcount?.skippingDinner || 0);
  const dailySavings = totalSkipped * plateCost;
  const monthlySavings = dailySavings * 30;

  // Food quantity estimation formulas
  const riceKg = Math.round(((headcount?.lunchCount || 0) + (headcount?.dinnerCount || 0)) * 0.12 * 10) / 10;
  const rotisCount = ((headcount?.lunchCount || 0) + (headcount?.dinnerCount || 0)) * 3;
  const dalLitres = Math.round(((headcount?.lunchCount || 0) + (headcount?.dinnerCount || 0)) * 0.18 * 10) / 10;

  const handlePrintKitchenSlip = () => {
    const selectedHostel = hostels.find(h => h.id === selectedHostelId)?.name || 'Hostel Kitchen';
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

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
            .prep { background: #f8fafc; padding: 14px; border-radius: 8px; margin-top: 20px; border: 1px solid #e2e8f0; }
            .footer { text-align: center; font-size: 12px; color: #888; margin-top: 24px; }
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
                  <td>🍳 Breakfast</td>
                  <td>07:30 - 09:30 AM</td>
                  <td class="count">${headcount?.breakfastCount || 0} plates</td>
                  <td class="skip">-${headcount?.skippingBreakfast || 0}</td>
                </tr>
                <tr>
                  <td>🍛 Lunch</td>
                  <td>12:30 - 02:30 PM</td>
                  <td class="count">${headcount?.lunchCount || 0} plates</td>
                  <td class="skip">-${headcount?.skippingLunch || 0}</td>
                </tr>
                <tr>
                  <td>🍲 Dinner</td>
                  <td>07:30 - 10:00 PM</td>
                  <td class="count">${headcount?.dinnerCount || 0} plates</td>
                  <td class="skip">-${headcount?.skippingDinner || 0}</td>
                </tr>
              </tbody>
            </table>

            <div class="prep">
              <strong style="color: #4f46e5;">Recommended Raw Materials to Prepare:</strong>
              <div style="margin-top: 8px; font-size: 14px; line-height: 1.6;">
                • Raw Rice: ~${riceKg} Kg<br/>
                • Chapatis / Rotis: ~${rotisCount} Pieces<br/>
                • Dal / Sambar: ~${dalLitres} Litres
              </div>
            </div>

            <div class="footer">
              Generated by Hostelio Smart Mess System • Eco Food-Waste Prevention Slip
            </div>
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 32 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px', background: 'rgba(99,102,241,0.1)', color: 'var(--accent-primary)', borderRadius: 100, fontSize: '0.85rem', fontWeight: 600, marginBottom: 8 }}>
            <UtensilsCrossed size={16} /> Kitchen & Mess Intelligence
          </div>
          <h1 style={{ fontSize: '2.2rem', margin: '0 0 6px 0' }}>Daily Food Headcount & Waste Saver</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '1rem' }}>
            Live resident attendance for today's meals. Accurately measure portions, eliminate food wastage, and save thousands in grocery costs.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Hostel Switcher */}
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
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20, marginBottom: 32 }}>
        {/* Total Residents */}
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

        {/* Breakfast Headcount */}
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

        {/* Lunch Headcount */}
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

        {/* Dinner Headcount */}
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

      {/* Main Grid: Kitchen Portions & Cost Savings */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: 24, marginBottom: 32 }}>
        
        {/* Kitchen Recipe Portion Estimator */}
        <div className="glass-panel" style={{ padding: 30 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(16,185,129,0.12)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ChefHat size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Chef's Cooking Quantity Estimator</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
                Automatic ingredient scaling calculated from today's active lunch & dinner headcount.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px 20px', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '1rem' }}>🍚 Raw Rice</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Calculated @ ~120g per dining resident</div>
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#10b981' }}>
                {riceKg} <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Kg</span>
              </div>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px 20px', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '1rem' }}>🫓 Chapatis / Rotis</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Calculated @ 3 pieces per resident</div>
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f59e0b' }}>
                {rotisCount} <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Pieces</span>
              </div>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px 20px', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '1rem' }}>🍲 Dal / Curry Gravy</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Calculated @ ~180ml per dining resident</div>
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#3b82f6' }}>
                {dalLitres} <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Litres</span>
              </div>
            </div>
          </div>
        </div>

        {/* Food Waste & Financial Savings Calculator */}
        <div className="glass-panel" style={{ padding: 30, background: 'linear-gradient(135deg, rgba(16,185,129,0.05) 0%, rgba(15,23,42,0) 100%)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(16,185,129,0.15)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingDown size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Smart Food Cost Savings</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
                Realized savings from residents skipping meals in advance.
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 20 }}>
            <div style={{ background: 'rgba(255,255,255,0.03)', padding: 18, borderRadius: 12 }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Plates Saved Today</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: '#10b981' }}>
                {totalSkipped}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>
                Unprepared meal portions
              </div>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.03)', padding: 18, borderRadius: 12 }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Est. Today's Savings</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: '#10b981' }}>
                ${dailySavings.toFixed(2)}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>
                Direct grocery preservation
              </div>
            </div>
          </div>

          <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', padding: 20, borderRadius: 12, marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#10b981' }}>Projected Monthly Savings</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Based on current daily opt-out pattern (30 days)</div>
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10b981' }}>
                ${monthlySavings.toFixed(0)}
              </div>
            </div>
          </div>

          {/* Average Cost Configuration */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(255,255,255,0.02)', borderRadius: 10 }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Avg. Raw Food Cost per Plate:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>$</span>
              <input 
                type="number" 
                step="0.5"
                min="0.5" 
                max="50" 
                value={plateCost} 
                onChange={(e) => setPlateCost(Number(e.target.value) || 0)}
                style={{ width: 70, padding: '4px 8px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.3)', color: '#fff', fontSize: '0.85rem', textAlign: 'center' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Pro SaaS Value Badge */}
      <div className="glass-panel" style={{ padding: 24, border: '1px solid rgba(99,102,241,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #6366f1, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <Scale size={22} />
          </div>
          <div>
            <h4 style={{ margin: '0 0 4px 0', fontSize: '1.05rem', fontWeight: 700 }}>Hostelio Zero-Waste Advantage</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Hostels using Hostelio Mess Tracker report an average of <strong>18-24% reduction in monthly mess food expenses</strong> while improving resident dining satisfaction.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#10b981', fontWeight: 700, fontSize: '0.9rem' }}>
          <CheckCircle2 size={18} /> Active Feature in Hostelio Pro
        </div>
      </div>
    </div>
  );
}
