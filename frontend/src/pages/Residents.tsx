import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { Search, Filter, Mail, Phone, Plus, Edit2, User } from 'lucide-react';

export default function Residents() {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCandidateId, setEditingCandidateId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ fullName: '', phoneNumber: '', email: '', status: 'Active' });
  const [savingEdit, setSavingEdit] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '', email: '', phoneNumber: '', password: '', bedId: '', moveInDate: new Date().toISOString().split('T')[0], photoUrl: ''
  });

  const [selectedHostel, setSelectedHostel] = useState('');
  
  const [floors, setFloors] = useState<any[]>([]);
  const [selectedFloor, setSelectedFloor] = useState('');

  const [rooms, setRooms] = useState<any[]>([]);
  const [selectedRoom, setSelectedRoom] = useState('');

  const [beds, setBeds] = useState<any[]>([]);

  const fetchCandidates = async () => {
    try {
      // NOTE: Using a generic endpoint or by hostel.
      // Currently, CandidatesController has GET /hostel/{hostelId}.
      // We will fetch the first hostel and then its candidates for now.
      const resHostel = await fetch(`${API_BASE_URL}/api/Hostels`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }});
      if (resHostel.ok) {
        const hostelsData = await resHostel.json();
        if (hostelsData.length > 0) {
          const firstHostel = hostelsData[0].id;
          setSelectedHostel(firstHostel);
          const res = await fetch(`${API_BASE_URL}/api/Candidates/hostel/${firstHostel}`, {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
          });
          if (res.ok) setCandidates(await res.json());
        }
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchCandidates();
  }, []);

  const loadFloors = async (hostelId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/Floors/hostel/${hostelId}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }});
      if (res.ok) setFloors(await res.json());
    } catch(e){}
  };

  const loadRooms = async (floorId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/Rooms/floor/${floorId}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }});
      if (res.ok) setRooms(await res.json());
    } catch(e){}
  };

  const loadBeds = async (roomId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/Beds/room/${roomId}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }});
      if (res.ok) setBeds(await res.json());
    } catch(e){}
  };

  const handleOpenAdd = () => {
    setShowAddModal(true);
    if (selectedHostel) loadFloors(selectedHostel);
  };

  const handleAddResident = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE_URL}/api/Candidates/resident`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ ...formData, photoUrl: formData.photoUrl || null })
      });
      if (res.ok) {
        setShowAddModal(false);
        setFormData({ fullName: '', email: '', phoneNumber: '', password: '', bedId: '', moveInDate: new Date().toISOString().split('T')[0], photoUrl: '' });
        fetchCandidates(); // refresh
      } else {
        const text = await res.text();
        try {
          const err = JSON.parse(text);
          if (err.errors) {
            const msgs = Object.values(err.errors).flat().join('\n');
            alert(`Validation Error:\n${msgs}`);
          } else {
            alert(err.message || text);
          }
        } catch {
          alert(`Server Error: ${res.status}\n${text.substring(0, 100)}`);
        }
      }
    } catch (e: any) {
      alert(e.message);
    }
  };

  const openEditModal = (c: any) => {
    setEditingCandidateId(c.candidateId || c.id);
    const rawStatus = (c.status || '').toString();
    const normStatus = (rawStatus === '2' || rawStatus.toLowerCase() === 'vacated')
      ? 'Vacated'
      : (rawStatus === '3' || rawStatus.toLowerCase() === 'suspended' || rawStatus.toLowerCase() === 'inactive')
      ? 'Suspended'
      : 'Active';

    setEditForm({
      fullName: c.fullName || '',
      phoneNumber: c.phoneNumber || '',
      email: c.email || '',
      status: normStatus
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCandidateId) return;
    setSavingEdit(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/Candidates/resident/${editingCandidateId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(editForm)
      });
      if (res.ok) {
        alert('Resident details updated successfully!');
        setShowEditModal(false);
        fetchCandidates();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update resident details');
      }
    } catch (err: any) {
      alert(err.message || 'Network error');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div style={{ padding: '40px 60px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40 }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: 5 }}>Residents</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage all candidate profiles and stay details.</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenAdd}>
          <Plus size={18} /> Add New Resident
        </button>
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 400 }}>
          <Search size={18} style={{ position: 'absolute', top: 12, left: 16, color: 'var(--text-secondary)' }} />
          <input type="text" className="input-field" placeholder="Search residents by name or email..." style={{ paddingLeft: 44 }} />
        </div>
        <button className="btn-glass" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 20px', borderRadius: 12 }}>
          <Filter size={18} /> Filters
        </button>
      </div>

      {/* Data Table */}
      <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
            <tr>
              <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Resident Name</th>
              <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Contact</th>
              <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Bed Details</th>
              <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Status</th>
              <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>Loading...</td></tr>
            ) : candidates.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>No residents found.</td></tr>
            ) : (
              candidates.map(c => (
                <tr key={c.id || c.candidateId} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '16px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>
                        {c.fullName ? c.fullName.charAt(0) : 'U'}
                      </div>
                      <div style={{ fontWeight: 600 }}>{c.fullName || 'Unknown'}</div>
                    </div>
                  </td>
                  <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}><Mail size={14} /> {c.email || 'N/A'}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Phone size={14} /> {c.phoneNumber || 'N/A'}</div>
                  </td>
                  <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>
                    <div>Room: {c.roomNumber || 'N/A'}</div>
                    <div>Bed: {c.bedNumber || 'N/A'}</div>
                  </td>
                  <td style={{ padding: '16px 24px' }}>
                    {(() => {
                      const s = (c.status || '').toString();
                      const isAct = s === 'Active' || s === '1';
                      const isVac = s === 'Vacated' || s === '2';
                      const label = isAct ? 'Active' : isVac ? 'Vacated' : (s === 'Suspended' || s === '3' || s === 'Inactive') ? 'Suspended' : s || 'Active';
                      const bg = isAct ? 'rgba(16,185,129,0.1)' : isVac ? 'rgba(156,163,175,0.15)' : 'rgba(239,68,68,0.1)';
                      const col = isAct ? '#10b981' : isVac ? '#9ca3af' : '#ef4444';
                      return (
                        <span style={{ padding: '4px 10px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600, background: bg, color: col }}>
                          {label}
                        </span>
                      );
                    })()}
                  </td>
                  <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                    <button 
                      onClick={() => openEditModal(c)}
                      className="btn btn-glass"
                      style={{ padding: '6px 14px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 8 }}
                      title="Edit Resident Details"
                    >
                      <Edit2 size={13} color="var(--accent-primary)" /> Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showAddModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel animate-fade-in" style={{ width: 600, padding: 30, maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: 20 }}>Onboard New Resident</h2>
            <form onSubmit={handleAddResident}>
              <div className="input-group">
                <label>Full Name</label>
                <input type="text" className="input-field" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} required minLength={2} />
              </div>
              <div style={{ display: 'flex', gap: 16 }}>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Email</label>
                  <input type="email" className="input-field" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Phone Number</label>
                  <input type="text" className="input-field" value={formData.phoneNumber} onChange={e => setFormData({...formData, phoneNumber: e.target.value})} required minLength={7} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 16 }}>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Temporary Password</label>
                  <input type="password" className="input-field" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required minLength={8} />
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Move In Date</label>
                  <input type="date" className="input-field" value={formData.moveInDate} onChange={e => setFormData({...formData, moveInDate: e.target.value})} required />
                </div>
              </div>
              
              <h3 style={{ fontSize: '1.1rem', marginTop: 20, marginBottom: 10, borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: 5 }}>Assign Bed</h3>
              
              <div style={{ display: 'flex', gap: 16 }}>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Floor</label>
                  <select className="input-field" value={selectedFloor} onChange={e => { setSelectedFloor(e.target.value); loadRooms(e.target.value); }}>
                    <option value="">Select Floor...</option>
                    {floors.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Room</label>
                  <select className="input-field" value={selectedRoom} onChange={e => { setSelectedRoom(e.target.value); loadBeds(e.target.value); }}>
                    <option value="">Select Room...</option>
                    {rooms.map(r => <option key={r.id} value={r.id}>{r.roomNumber}</option>)}
                  </select>
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Bed</label>
                  <select className="input-field" value={formData.bedId} onChange={e => setFormData({...formData, bedId: e.target.value})} required>
                    <option value="">Select Bed...</option>
                    {beds.filter(b => b.status === 1 || b.status === 'Available').map(b => (
                      <option key={b.id} value={b.id}>{b.bedNumber} (Avail)</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 30 }}>
                <button type="button" className="btn btn-glass" style={{ flex: 1 }} onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Onboard Resident</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Resident Modal */}
      {showEditModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel animate-fade-in" style={{ width: 520, padding: 32, borderRadius: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <User size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0 }}>Edit Resident Details</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Update personal and stay information</div>
                </div>
              </div>
              <button 
                onClick={() => setShowEditModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit}>
              <div className="input-group" style={{ marginBottom: 16 }}>
                <label>Resident Full Name</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={editForm.fullName} 
                  onChange={e => setEditForm({ ...editForm, fullName: e.target.value })} 
                  placeholder="e.g. John Doe"
                  required 
                  minLength={2} 
                />
              </div>

              <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Phone Number</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    value={editForm.phoneNumber} 
                    onChange={e => setEditForm({ ...editForm, phoneNumber: e.target.value })} 
                    placeholder="e.g. +91 9876543210"
                    required 
                  />
                </div>

                <div className="input-group" style={{ flex: 1 }}>
                  <label>Email Address</label>
                  <input 
                    type="email" 
                    className="input-field" 
                    value={editForm.email} 
                    onChange={e => setEditForm({ ...editForm, email: e.target.value })} 
                    placeholder="resident@example.com"
                    required 
                  />
                </div>
              </div>

              <div className="input-group" style={{ marginBottom: 24 }}>
                <label>Resident Status</label>
                <select 
                  className="input-field" 
                  value={editForm.status} 
                  onChange={e => setEditForm({ ...editForm, status: e.target.value })}
                >
                  <option value="Active">Active (Currently Staying)</option>
                  <option value="Vacated">Vacated (Checked Out & Free Bed)</option>
                  <option value="Suspended">Suspended (Temporarily Inactive)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" className="btn btn-glass" style={{ flex: 1 }} onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={savingEdit}>
                  {savingEdit ? 'Saving Changes...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
