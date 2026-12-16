import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { Plus, MapPin, Building2, Edit2, ShieldAlert, Sparkles, X, QrCode } from 'lucide-react';
import { useToast } from '../components/ui/ToastProvider';
import { InlineError } from '../components/ui/InlineError';
import { formatNetworkError, parseApiError } from '../utils/apiError';
import HostelQrModal from '../components/HostelQrModal';

export default function Hostels() {
  const toast = useToast();
  const [hostels, setHostels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [qrHostel, setQrHostel] = useState<{ id: string; name: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    name: '',
    licenseHolderName: '',
    licenseNumber: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    facilities: '',
    termsAndConditions: ''
  });

  const fetchHostels = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/Hostels`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setHostels(data);
        if (data.length > 0 && !localStorage.getItem('hostelId')) {
          localStorage.setItem('hostelId', data[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHostels();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      name: '',
      licenseHolderName: '',
      licenseNumber: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      facilities: 'High-Speed Wi-Fi, 3 Times Delicious Food, 24/7 CCTV & Security, Hot Water Geyser, Washing Machine, Daily Housekeeping, Power Backup',
      termsAndConditions: '1. Monthly hostel rent must be paid on or before the 5th of each month.\n2. Gates close at 10:00 PM strictly.\n3. Keep your room and common areas clean.\n4. Smoking and alcohol are strictly prohibited.\n5. Minimum 1 month notice period required before vacating.'
    });
    setShowModal(true);
  };

  const openEditModal = (hostel: any) => {
    setEditingId(hostel.id);
    setFormData({
      name: hostel.name || '',
      licenseHolderName: hostel.licenseHolderName || '',
      licenseNumber: hostel.licenseNumber || '',
      address: hostel.address || '',
      city: hostel.city || '',
      state: hostel.state || '',
      pincode: hostel.pincode || '',
      facilities: hostel.facilities || '',
      termsAndConditions: hostel.termsAndConditions || ''
    });
    setShowModal(true);
  };

  const validateHostelForm = () => {
    const next: Record<string, string> = {};
    if (!formData.name.trim()) next.name = 'Hostel name is required.';
    if (!formData.licenseHolderName.trim()) next.licenseHolderName = 'License holder is required.';
    if (!formData.licenseNumber.trim()) next.licenseNumber = 'License number is required.';
    if (!formData.address.trim()) next.address = 'Address is required.';
    if (!formData.city.trim()) next.city = 'City is required.';
    if (!formData.state.trim()) next.state = 'State is required.';
    if (!formData.pincode.trim()) next.pincode = 'Pincode is required.';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSaveHostel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateHostelForm()) return;
    try {
      const url = editingId 
        ? `${API_BASE_URL}/api/Hostels/${editingId}` 
        : `${API_BASE_URL}/api/Hostels`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        const savedData = await res.json().catch(() => null);
        const createdName = formData.name.trim();
        const wasCreating = !editingId;
        setShowModal(false);
        setFieldErrors({});
        toast.success(
          editingId ? 'Hostel details and policies updated.' : 'New hostel created successfully.',
          editingId ? 'Property Updated' : 'Hostel Created'
        );
        await fetchHostels();
        if (wasCreating && savedData?.hostelId) {
          setQrHostel({ id: savedData.hostelId, name: createdName });
        }
      } else {
        const parsed = await parseApiError(res, 'Could not save hostel details.');
        if (Object.keys(parsed.fieldErrors).length > 0) {
          setFieldErrors(parsed.fieldErrors);
        }
        toast.error(parsed.message, 'Save Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to save hostel right now.'), 'Network Error');
    }
  };

  return (
    <div className="page-container">
      
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: 5 }}>My Hostels</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage properties, resident facilities, and hostel rules/terms.</p>
        </div>
        {(localStorage.getItem('userRole') === 'SuperAdmin' || hostels.length === 0) && (
          <div className="page-header-actions">
            <button className="btn btn-primary" onClick={openAddModal}>
              <Plus size={18} /> Add New Hostel
            </button>
          </div>
        )}
      </div>

      {/* Hostels Grid */}
      {loading ? (
        <div style={{ color: 'var(--text-secondary)' }}>Loading your properties...</div>
      ) : hostels.length === 0 ? (
        <div style={{ color: 'var(--text-secondary)', padding: 40, textAlign: 'center', border: '1px dashed rgba(255,255,255,0.2)', borderRadius: 12 }}>
          You have no hostels yet. Add one to get started!
        </div>
      ) : (
        <div className="responsive-grid-lg">
          {hostels.map(hostel => (
            <div key={hostel.id} className="glass-panel animate-fade-in" style={{ padding: 24, position: 'relative', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ width: 56, height: 56, borderRadius: 16, background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Building2 size={28} color="white" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: 4 }}>{hostel.name}</h3>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      License: {hostel.licenseNumber || 'N/A'} • {hostel.licenseHolderName}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setQrHostel({ id: hostel.id, name: hostel.name })}
                    className="btn-glass"
                    style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: '#a5b4fc' }}
                    title="View & Download Onboarding QR"
                  >
                    <QrCode size={14} /> QR
                  </button>
                  <button
                    onClick={() => openEditModal(hostel)}
                    className="btn-glass"
                    style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}
                  >
                    <Edit2 size={14} /> Edit
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                <MapPin size={16} style={{ marginTop: 2, flexShrink: 0, color: 'var(--accent-primary)' }} />
                <span>{hostel.address}, {hostel.city}, {hostel.state} {hostel.pincode}</span>
              </div>

              {/* Facilities Preview */}
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 10, border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', fontWeight: 600, color: '#10b981', marginBottom: 8 }}>
                  <Sparkles size={14} /> Facilities Provided:
                </div>
                {hostel.facilities ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {hostel.facilities.split(',').map((f: string, i: number) => (
                      <span key={i} style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', padding: '3px 8px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 500 }}>
                        {f.trim()}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>No facilities listed yet. Click edit to add facilities.</span>
                )}
              </div>

              {/* Terms and Conditions Preview */}
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 10, border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-secondary)', marginBottom: 8 }}>
                  <ShieldAlert size={14} /> Terms & Conditions:
                </div>
                {hostel.termsAndConditions ? (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', whiteSpace: 'pre-line', maxHeight: 80, overflowY: 'auto' }}>
                    {hostel.termsAndConditions}
                  </p>
                ) : (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>No terms added yet. Click edit to write hostel terms.</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Hostel Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in modal-card-lg">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>
                {editingId ? 'Edit Property & Policies' : 'Add New Hostel'}
              </h2>
              <button 
                onClick={() => setShowModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSaveHostel} noValidate>
              <div className="input-group">
                <label>Hostel Name</label>
                <input
                  type="text"
                  className={`input-field ${fieldErrors.name ? 'input-invalid' : ''}`}
                  value={formData.name}
                  onChange={e => {
                    setFormData({ ...formData, name: e.target.value });
                    if (fieldErrors.name) setFieldErrors(prev => ({ ...prev, name: '' }));
                  }}
                  required
                />
                <InlineError message={fieldErrors.name} />
              </div>

              <div className="form-row">
                <div className="input-group" style={{ flex: 1 }}>
                  <label>License Holder</label>
                  <input
                    type="text"
                    className={`input-field ${fieldErrors.licenseHolderName ? 'input-invalid' : ''}`}
                    value={formData.licenseHolderName}
                    onChange={e => {
                      setFormData({ ...formData, licenseHolderName: e.target.value });
                      if (fieldErrors.licenseHolderName) setFieldErrors(prev => ({ ...prev, licenseHolderName: '' }));
                    }}
                    required
                  />
                  <InlineError message={fieldErrors.licenseHolderName} />
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>License Number</label>
                  <input
                    type="text"
                    className={`input-field ${fieldErrors.licenseNumber ? 'input-invalid' : ''}`}
                    value={formData.licenseNumber}
                    onChange={e => {
                      setFormData({ ...formData, licenseNumber: e.target.value });
                      if (fieldErrors.licenseNumber) setFieldErrors(prev => ({ ...prev, licenseNumber: '' }));
                    }}
                    required
                  />
                  <InlineError message={fieldErrors.licenseNumber} />
                </div>
              </div>
              
              <div className="input-group">
                <label>Address</label>
                <input
                  type="text"
                  className={`input-field ${fieldErrors.address ? 'input-invalid' : ''}`}
                  value={formData.address}
                  onChange={e => {
                    setFormData({ ...formData, address: e.target.value });
                    if (fieldErrors.address) setFieldErrors(prev => ({ ...prev, address: '' }));
                  }}
                  required
                />
                <InlineError message={fieldErrors.address} />
              </div>

              <div className="form-row">
                <div className="input-group" style={{ flex: 1 }}>
                  <label>City</label>
                  <input
                    type="text"
                    className={`input-field ${fieldErrors.city ? 'input-invalid' : ''}`}
                    value={formData.city}
                    onChange={e => {
                      setFormData({ ...formData, city: e.target.value });
                      if (fieldErrors.city) setFieldErrors(prev => ({ ...prev, city: '' }));
                    }}
                    required
                  />
                  <InlineError message={fieldErrors.city} />
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>State</label>
                  <input
                    type="text"
                    className={`input-field ${fieldErrors.state ? 'input-invalid' : ''}`}
                    value={formData.state}
                    onChange={e => {
                      setFormData({ ...formData, state: e.target.value });
                      if (fieldErrors.state) setFieldErrors(prev => ({ ...prev, state: '' }));
                    }}
                    required
                  />
                  <InlineError message={fieldErrors.state} />
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Pincode</label>
                  <input
                    type="text"
                    className={`input-field ${fieldErrors.pincode ? 'input-invalid' : ''}`}
                    value={formData.pincode}
                    onChange={e => {
                      setFormData({ ...formData, pincode: e.target.value });
                      if (fieldErrors.pincode) setFieldErrors(prev => ({ ...prev, pincode: '' }));
                    }}
                    required
                  />
                  <InlineError message={fieldErrors.pincode} />
                </div>
              </div>

              <div className="input-group" style={{ marginTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
                    <Sparkles size={16} color="#10b981" /> Facilities Offered to Residents (Comma Separated)
                  </label>
                  <span style={{ fontSize: '0.72rem', background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                    ADMIN ONLY
                  </span>
                </div>
                <textarea 
                  className="input-field" 
                  rows={3} 
                  placeholder="e.g. High-Speed Wi-Fi, 3 Times Meals, Hot Water Geyser, Washing Machine, 24/7 Security, Power Backup"
                  value={formData.facilities} 
                  onChange={e => setFormData({...formData, facilities: e.target.value})} 
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Only Admin can set these facilities. They will be displayed on the Home screen and in the resident portal.
                </span>
              </div>

              <div className="input-group" style={{ marginTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
                    <ShieldAlert size={16} color="var(--accent-secondary)" /> Hostel Terms & Conditions / Rules
                  </label>
                  <span style={{ fontSize: '0.72rem', background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                    ADMIN ONLY
                  </span>
                </div>
                <textarea 
                  className="input-field" 
                  rows={4} 
                  placeholder="Enter hostel rules, payment due dates, curfew timings, visitor rules, etc."
                  value={formData.termsAndConditions} 
                  onChange={e => setFormData({...formData, termsAndConditions: e.target.value})} 
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Only Admin can write these rules. They will be strictly displayed as official policies to all residents and visitors.
                </span>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 30 }}>
                <button type="button" className="btn btn-glass" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  {editingId ? 'Update Property & Policies' : 'Save Property'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <HostelQrModal hostel={qrHostel} onClose={() => setQrHostel(null)} />

    </div>
  );
}
