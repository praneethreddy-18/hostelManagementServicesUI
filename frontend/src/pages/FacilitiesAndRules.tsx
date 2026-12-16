import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { Sparkles, ShieldAlert, Building2, Check, Plus, Trash2, Save, AlertCircle, FileText } from 'lucide-react';
import { useToast } from '../components/ui/ToastProvider';
import { formatNetworkError, parseApiError } from '../utils/apiError';

interface Hostel {
  id: string;
  name: string;
  address: string;
  city: string;
  facilities: string | null;
  termsAndConditions: string | null;
  licenseHolderName: string;
  licenseNumber: string;
  state: string;
  pincode: string;
}

export default function FacilitiesAndRules() {
  const toast = useToast();
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [selectedHostelId, setSelectedHostelId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'facilities' | 'terms'>('facilities');

  // Facilities state
  const [facilitiesList, setFacilitiesList] = useState<string[]>([]);
  const [newFacilityInput, setNewFacilityInput] = useState('');

  // Terms state
  const [termsText, setTermsText] = useState('');

  // Success message state
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Common facility suggestions for quick-add
  const commonSuggestions = [
    'High-Speed Wi-Fi',
    '3 Times Nutritious Meals',
    '24/7 Security & CCTV',
    'Hot Water Geyser',
    'Automatic Washing Machine',
    'Daily Housekeeping',
    '100% Power Backup',
    'Study Room / Library',
    'Filtered RO Water',
    'Air Conditioned Rooms',
    'Gym & Recreation Area',
    'Two Wheeler Parking'
  ];

  // Common rule suggestions
  const commonRules = [
    'Monthly hostel rent must be paid on or before the 5th of each month.',
    'Hostel gates close strictly at 10:00 PM for resident safety.',
    'Smoking, alcohol, and contraband items are strictly prohibited on premises.',
    'Maintain cleanliness in personal rooms and common areas at all times.',
    'Visitors are allowed only in the reception area between 10:00 AM and 7:00 PM.',
    'Minimum 1 month advance written notice is required before vacating.',
    'Turn off all electrical appliances (lights, fans, geysers) when leaving rooms.'
  ];

  const fetchHostels = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/api/Hostels`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setHostels(data);
        if (data.length > 0) {
          const currentId = selectedHostelId || data[0].id;
          setSelectedHostelId(currentId);
          loadHostelData(data.find((h: Hostel) => h.id === currentId) || data[0]);
        }
      }
    } catch (e) {
      console.error('Error fetching hostels:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHostels();
  }, []);

  const loadHostelData = (hostel: Hostel) => {
    if (hostel.facilities) {
      const parsed = hostel.facilities.split(',').map(s => s.trim()).filter(Boolean);
      setFacilitiesList(parsed);
    } else {
      setFacilitiesList([]);
    }

    setTermsText(hostel.termsAndConditions || '');
    setSaveSuccess(false);
  };

  const handleHostelChange = (id: string) => {
    setSelectedHostelId(id);
    const found = hostels.find(h => h.id === id);
    if (found) loadHostelData(found);
  };

  const handleAddFacility = () => {
    const val = newFacilityInput.trim();
    if (!val) return;
    if (!facilitiesList.includes(val)) {
      setFacilitiesList([...facilitiesList, val]);
    }
    setNewFacilityInput('');
  };

  const handleRemoveFacility = (index: number) => {
    setFacilitiesList(facilitiesList.filter((_, i) => i !== index));
  };

  const handleQuickAddFacility = (item: string) => {
    if (!facilitiesList.includes(item)) {
      setFacilitiesList([...facilitiesList, item]);
    }
  };

  const handleQuickAddRule = (rule: string) => {
    const existingRules = termsText.split('\n').map(r => r.trim()).filter(Boolean);
    if (!existingRules.includes(rule)) {
      setTermsText(prev => prev ? `${prev}\n${rule}` : rule);
    }
  };

  const handleSave = async () => {
    const activeHostel = hostels.find(h => h.id === selectedHostelId);
    if (!activeHostel) return;

    setSaving(true);
    setSaveSuccess(false);

    try {
      const updatedHostelPayload = {
        name: activeHostel.name,
        licenseHolderName: activeHostel.licenseHolderName,
        licenseNumber: activeHostel.licenseNumber,
        address: activeHostel.address,
        city: activeHostel.city,
        state: activeHostel.state,
        pincode: activeHostel.pincode,
        facilities: facilitiesList.join(', '),
        termsAndConditions: termsText
      };

      const res = await fetch(`${API_BASE_URL}/api/Hostels/${selectedHostelId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(updatedHostelPayload)
      });

      if (res.ok) {
        setSaveSuccess(true);
        toast.success(`Facilities and rules updated for ${activeHostel.name}.`, 'Changes Published');
        // Refresh local hostel array
        setHostels(prev => prev.map(h => h.id === selectedHostelId ? {
          ...h,
          facilities: facilitiesList.join(', '),
          termsAndConditions: termsText
        } : h));
        setTimeout(() => setSaveSuccess(false), 4000);
      } else {
        const parsed = await parseApiError(res, 'Failed to save facilities and rules.');
        toast.error(parsed.message, 'Save Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to save settings right now.'), 'Network Error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '60px', color: 'var(--text-secondary)', textAlign: 'center' }}>
        Loading properties and policy configurations...
      </div>
    );
  }

  if (hostels.length === 0) {
    return (
      <div style={{ padding: '60px', textAlign: 'center' }}>
        <Building2 size={48} style={{ color: 'var(--text-secondary)', marginBottom: 16 }} />
        <h2 style={{ fontSize: '1.4rem', marginBottom: 8 }}>No Hostels Found</h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          Please create a hostel in the <strong>Hostels</strong> tab first to manage its facilities and rules.
        </p>
      </div>
    );
  }

  const currentHostel = hostels.find(h => h.id === selectedHostelId);

  return (
    <div className="page-container">
      
      {/* Header */}
      <div className="page-header">
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600, marginBottom: 10 }}>
            ADMIN ACCESS ONLY
          </div>
          <h1 style={{ fontSize: '2rem', marginBottom: 6 }}>Facilities & House Rules Management</h1>
          <p style={{ color: 'var(--text-secondary)', maxWidth: 700 }}>
            Configure amenities provided and terms & conditions. These will <strong>only</strong> be shown to residents and prospective visitors if entered and saved by you here.
          </p>
        </div>

        {/* Global Save Button */}
        <div className="page-header-actions">
          <button 
            className="btn btn-primary" 
            onClick={handleSave} 
            disabled={saving}
            style={{ padding: '12px 24px', display: 'flex', alignItems: 'center', gap: 8 }}
          >
            {saving ? (
              'Saving changes...'
            ) : saveSuccess ? (
              <>
                <Check size={18} color="#10b981" /> Saved Successfully!
              </>
            ) : (
              <>
                <Save size={18} /> Save & Publish
              </>
            )}
          </button>
        </div>
      </div>

      {/* Hostel Selector bar */}
      <div className="glass-panel" style={{ padding: '16px 24px', marginBottom: 30, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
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
              {h.name} ({h.city})
            </button>
          ))}
        </div>

        {saveSuccess && (
          <div style={{ color: '#10b981', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Check size={16} /> Changes published live!
          </div>
        )}
      </div>

      {/* Segregated Sub-Tabs */}
      <div className="tabs-scroll" style={{ marginBottom: 24, borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 12 }}>
        <button
          onClick={() => setActiveSubTab('facilities')}
          className={activeSubTab === 'facilities' ? 'btn btn-primary' : 'btn btn-glass'}
          style={{ padding: '10px 24px', display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.95rem' }}
        >
          <Sparkles size={18} color="#10b981" />
          <span>1. Facilities & Amenities</span>
          <span style={{ 
            background: activeSubTab === 'facilities' ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.05)', 
            padding: '2px 8px', 
            borderRadius: 100, 
            fontSize: '0.75rem',
            marginLeft: 4
          }}>
            {facilitiesList.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('terms')}
          className={activeSubTab === 'terms' ? 'btn btn-primary' : 'btn btn-glass'}
          style={{ padding: '10px 24px', display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.95rem' }}
        >
          <ShieldAlert size={18} color="var(--accent-secondary)" />
          <span>2. Terms, Conditions & House Rules</span>
          <span style={{ 
            background: activeSubTab === 'terms' ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.05)', 
            padding: '2px 8px', 
            borderRadius: 100, 
            fontSize: '0.75rem',
            marginLeft: 4
          }}>
            {termsText.split('\n').filter(r => r.trim()).length}
          </span>
        </button>
      </div>

      {/* TAB 1: Facilities & Amenities */}
      {activeSubTab === 'facilities' && (
        <div className="glass-panel animate-fade-in" style={{ padding: 32 }}>
          <div style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={20} color="#10b981" />
              Facilities Offered at {currentHostel?.name}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Add amenities provided to residents (e.g. Wi-Fi, Food, Geyser, Security). Unless entered here, no amenities will be displayed in the resident app.
            </p>
          </div>

          {/* Input to add custom facility */}
          <div className="form-row" style={{ marginBottom: 24, maxWidth: 650 }}>
            <input
              type="text"
              className="input-field"
              placeholder="Type amenity name (e.g. High-Speed 5G Wi-Fi, 3 Times Meals)"
              value={newFacilityInput}
              onChange={e => setNewFacilityInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddFacility(); } }}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleAddFacility}
              style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={16} /> Add Amenity
            </button>
          </div>

          {/* Quick-add suggestions */}
          <div style={{ marginBottom: 30, background: 'rgba(255,255,255,0.02)', padding: 18, borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Quick Add Presets:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {commonSuggestions.map((item, idx) => {
                const isAdded = facilitiesList.includes(item);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleQuickAddFacility(item)}
                    disabled={isAdded}
                    className="btn-glass"
                    style={{
                      padding: '5px 12px',
                      fontSize: '0.8rem',
                      borderRadius: 100,
                      opacity: isAdded ? 0.4 : 1,
                      cursor: isAdded ? 'default' : 'pointer',
                      border: isAdded ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(255,255,255,0.1)'
                    }}
                  >
                    {isAdded ? '✓ ' : '+ '} {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Currently Configured Facilities */}
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 12 }}>
              Current Configured Facilities ({facilitiesList.length}):
            </h4>

            {facilitiesList.length === 0 ? (
              <div style={{ padding: 30, textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px dashed rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}>
                <AlertCircle size={28} style={{ margin: '0 auto 8px', color: '#f59e0b', opacity: 0.8 }} />
                <div style={{ fontWeight: 500 }}>No facilities entered yet for this hostel.</div>
                <div style={{ fontSize: '0.8rem', marginTop: 4 }}>
                  Residents will see an empty/unconfigured state until you add and save facilities above.
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
                {facilitiesList.map((facility, index) => (
                  <div
                    key={index}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      background: 'rgba(16,185,129,0.06)',
                      borderRadius: 10,
                      border: '1px solid rgba(16,185,129,0.2)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ color: '#10b981', fontWeight: 700, fontSize: '0.85rem' }}>#{index + 1}</span>
                      <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>{facility}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFacility(index)}
                      style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center' }}
                      title="Remove facility"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Terms, Conditions & Rules */}
      {activeSubTab === 'terms' && (
        <div className="glass-panel animate-fade-in" style={{ padding: 32 }}>
          <div style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldAlert size={20} color="var(--accent-secondary)" />
              Hostel Terms, Conditions & House Rules for {currentHostel?.name}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Define policies, rent payment dates, curfew times, and codes of conduct. Each line will be shown as an official numbered rule in the resident portal.
            </p>
          </div>

          {/* Quick-add rule presets */}
          <div style={{ marginBottom: 24, background: 'rgba(255,255,255,0.02)', padding: 18, borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Click to insert standard house rules:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {commonRules.map((rule, idx) => (
                <div 
                  key={idx}
                  onClick={() => handleQuickAddRule(rule)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: 'rgba(255,255,255,0.03)',
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                    color: 'var(--text-secondary)',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={e => (e.currentTarget.style.color = '#fff')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
                >
                  <Plus size={14} color="var(--accent-primary)" />
                  <span>{rule}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Rule editor textarea */}
          <div className="input-group" style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <label style={{ margin: 0, fontWeight: 600, fontSize: '0.9rem' }}>
                Rulebook Editor (One rule per line):
              </label>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {termsText.split('\n').filter(r => r.trim()).length} active rules
              </span>
            </div>
            
            <textarea
              className="input-field"
              rows={8}
              placeholder="1. Monthly rent must be cleared by the 5th of each month.&#10;2. Gates close at 10:00 PM.&#10;3. No smoking or alcohol on premises."
              value={termsText}
              onChange={e => setTermsText(e.target.value)}
              style={{ lineHeight: 1.6, fontSize: '0.9rem', fontFamily: 'inherit' }}
            />
          </div>

          {/* Live Preview of formatted rules */}
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <FileText size={16} /> Live Resident View Preview:
            </h4>

            {!termsText.trim() ? (
              <div style={{ padding: 30, textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px dashed rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}>
                <AlertCircle size={28} style={{ margin: '0 auto 8px', color: '#f59e0b', opacity: 0.8 }} />
                <div style={{ fontWeight: 500 }}>No rules written yet for this hostel.</div>
                <div style={{ fontSize: '0.8rem', marginTop: 4 }}>
                  Residents will see an empty/unconfigured state until you write and save rules above.
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, background: 'rgba(0,0,0,0.2)', padding: 20, borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
                {termsText.split('\n').map(t => t.trim()).filter(Boolean).map((term, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span style={{ 
                      width: 22, 
                      height: 22, 
                      borderRadius: '50%', 
                      background: 'rgba(239,68,68,0.15)', 
                      color: '#ef4444', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      flexShrink: 0,
                      marginTop: 2
                    }}>
                      {i + 1}
                    </span>
                    <span style={{ fontSize: '0.9rem', color: '#e2e8f0', lineHeight: 1.5 }}>
                      {term}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Save Bar */}
      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <button
          className="btn btn-primary"
          onClick={handleSave}
          disabled={saving}
          style={{ padding: '12px 28px', display: 'flex', alignItems: 'center', gap: 8 }}
        >
          {saving ? 'Saving...' : <><Save size={18} /> Save & Apply to Live App</>}
        </button>
      </div>

    </div>
  );
}
