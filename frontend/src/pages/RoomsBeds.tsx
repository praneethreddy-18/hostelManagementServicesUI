import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { Plus, Layers, BedDouble } from 'lucide-react';
import { useToast } from '../components/ui/ToastProvider';
import { InlineError } from '../components/ui/InlineError';
import { formatNetworkError, parseApiError } from '../utils/apiError';

export default function RoomsBeds() {
  const toast = useToast();
  const [hostels, setHostels] = useState<any[]>([]);
  const [floors, setFloors] = useState<any[]>([]);
  const [selectedHostel, setSelectedHostel] = useState<string>('');
  
  const [showAddFloorModal, setShowAddFloorModal] = useState(false);
  const [floorName, setFloorName] = useState('');
  
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [selectedFloorId, setSelectedFloorId] = useState('');
  const [roomForm, setRoomForm] = useState({ roomNumber: '', capacity: 0, pricePerBed: 0 });

  const [roomsByFloor, setRoomsByFloor] = useState<Record<string, any[]>>({});
  const [bedsByRoom, setBedsByRoom] = useState<Record<string, any[]>>({});

  const [showAddBedModal, setShowAddBedModal] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [bedNumber, setBedNumber] = useState('');
  const [roomErrors, setRoomErrors] = useState<{ floorName?: string; roomNumber?: string; capacity?: string; pricePerBed?: string; bedNumber?: string }>({});

  const fetchHostels = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/Hostels`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }});
      if (res.ok) {
        const data = await res.json();
        setHostels(data);
        if (data.length > 0) {
          setSelectedHostel(data[0].id);
          fetchFloors(data[0].id);
        }
      }
    } catch (e) { console.error(e); }
  };

  const fetchFloors = async (hostelId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/Floors/hostel/${hostelId}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }});
      if (res.ok) {
        const floorData = await res.json();
        setFloors(floorData);
        // Fetch rooms for each floor
        floorData.forEach((f: any) => fetchRooms(f.id));
      }
    } catch (e) { console.error(e); }
  };

  const fetchRooms = async (floorId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/Rooms/floor/${floorId}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }});
      if (res.ok) {
        const roomData = await res.json();
        setRoomsByFloor(prev => ({ ...prev, [floorId]: roomData }));
        // Fetch beds for each room
        roomData.forEach((r: any) => fetchBeds(r.id));
      }
    } catch (e) { console.error(e); }
  };

  const fetchBeds = async (roomId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/Beds/room/${roomId}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }});
      if (res.ok) {
        const bedData = await res.json();
        setBedsByRoom(prev => ({ ...prev, [roomId]: bedData }));
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    fetchHostels();
  }, []);

  const handleHostelChange = (e: any) => {
    const nextHostelId = e.target.value;
    setSelectedHostel(nextHostelId);
    setFloors([]);
    setRoomsByFloor({});
    setBedsByRoom({});
    if (nextHostelId) {
      fetchFloors(nextHostelId);
    }
  };

  const handleAddFloor = async (e: any) => {
    e.preventDefault();
    if (!floorName.trim()) {
      setRoomErrors({ floorName: 'Please enter a floor name.' });
      return;
    }
    setRoomErrors({});
    try {
      const res = await fetch(`${API_BASE_URL}/api/Floors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ name: floorName.trim(), hostelId: selectedHostel })
      });
      if (res.ok) {
        toast.success(`Floor "${floorName.trim()}" added.`, 'Floor Created');
        setShowAddFloorModal(false);
        setFloorName('');
        fetchFloors(selectedHostel);
      } else {
        const parsed = await parseApiError(res, 'Could not add floor.');
        toast.error(parsed.message, 'Add Floor Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to add floor.'), 'Network Error');
    }
  };

  const handleAddRoom = async (e: any) => {
    e.preventDefault();
    const errs: { roomNumber?: string; capacity?: string; pricePerBed?: string } = {};
    if (!roomForm.roomNumber.trim()) errs.roomNumber = 'Room number is required.';
    if (!roomForm.capacity || roomForm.capacity <= 0) errs.capacity = 'Capacity must be at least 1.';
    if (roomForm.pricePerBed === undefined || Number.isNaN(roomForm.pricePerBed) || roomForm.pricePerBed <= 0) errs.pricePerBed = 'Price per bed must be greater than 0.';
    setRoomErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/Rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ ...roomForm, roomNumber: roomForm.roomNumber.trim(), floorId: selectedFloorId })
      });
      if (res.ok) {
        toast.success(`Room ${roomForm.roomNumber.trim()} created.`, 'Room Added');
        setShowAddRoomModal(false);
        setRoomForm({ roomNumber: '', capacity: 0, pricePerBed: 0 });
        fetchRooms(selectedFloorId);
      } else {
        const parsed = await parseApiError(res, 'Could not create room.');
        toast.error(parsed.message, 'Add Room Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to create room.'), 'Network Error');
    }
  };

  const handleAddBed = async (e: any) => {
    e.preventDefault();
    if (!bedNumber.trim()) {
      setRoomErrors({ bedNumber: 'Bed number or identifier is required.' });
      return;
    }
    setRoomErrors({});
    try {
      const res = await fetch(`${API_BASE_URL}/api/Beds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ bedNumber: bedNumber.trim(), roomId: selectedRoomId })
      });
      if (res.ok) {
        toast.success(`Bed "${bedNumber.trim()}" added.`, 'Bed Added');
        setShowAddBedModal(false);
        setBedNumber('');
        fetchBeds(selectedRoomId);
      } else {
        const parsed = await parseApiError(res, 'Could not add bed.');
        toast.error(parsed.message, 'Add Bed Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to add bed.'), 'Network Error');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: 5 }}>Rooms & Beds</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage floors, rooms, and bed configurations.</p>
        </div>
        <div className="page-header-actions">
          <select className="input-field" value={selectedHostel} onChange={handleHostelChange} style={{ minWidth: 180 }}>
            {hostels.length === 0 && <option>No Hostels Found</option>}
            {hostels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
          <button className="btn btn-primary" onClick={() => setShowAddFloorModal(true)} disabled={!selectedHostel}>
            <Plus size={18} /> Add New Floor
          </button>
        </div>
      </div>

      {floors.length === 0 ? (
        <div style={{ color: 'var(--text-secondary)', padding: 40, textAlign: 'center', border: '1px dashed rgba(255,255,255,0.2)', borderRadius: 12 }}>
          {selectedHostel ? "No floors added to this hostel yet." : "Please select or create a hostel first."}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {floors.map(floor => (
            <div key={floor.id} className="glass-panel animate-fade-in" style={{ padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Layers size={24} color="var(--accent-primary)" />
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 600 }}>{floor.name}</h3>
                </div>
                <button className="btn-glass" style={{ padding: '6px 12px', fontSize: '0.9rem' }} onClick={() => { setSelectedFloorId(floor.id); setShowAddRoomModal(true); }}>
                  + Add Room
                </button>
              </div>
              
              <div className="responsive-grid-sm" style={{ gap: 16 }}>
                {(roomsByFloor[floor.id] || []).length === 0 ? (
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No rooms added to this floor.</div>
                ) : (
                  (roomsByFloor[floor.id] || []).map(room => (
                    <div key={room.id} style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16, background: 'rgba(255,255,255,0.02)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                        <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>Room {room.roomNumber}</div>
                        <button className="btn-glass" style={{ padding: '4px 8px', fontSize: '0.7rem' }} onClick={() => { setSelectedRoomId(room.id); setShowAddBedModal(true); }}>
                          + Add Bed
                        </button>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                        Capacity: {room.capacity} | Price: ${room.pricePerBed}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                        {(bedsByRoom[room.id] || []).map(bed => {
                          const isAvailable = bed.status === 1 || bed.status === 'Available';
                          return (
                          <div key={bed.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', background: isAvailable ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)', border: `1px solid ${isAvailable ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}`, borderRadius: 8, fontSize: '0.85rem' }}>
                            <BedDouble size={14} color={isAvailable ? '#10b981' : '#f59e0b'} /> 
                            <span style={{ color: isAvailable ? '#10b981' : '#f59e0b', fontWeight: 500 }}>
                              Bed {bed.bedNumber} {isAvailable ? '' : '(Occupied)'}
                            </span>
                          </div>
                        )})}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      {showAddFloorModal && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in modal-card-sm">
            <h2 style={{ fontSize: '1.5rem', marginBottom: 20 }}>Add New Floor</h2>
            <form onSubmit={handleAddFloor} noValidate>
              <div className="input-group">
                <label>Floor Name</label>
                <input
                  type="text"
                  className={`input-field ${roomErrors.floorName ? 'input-invalid' : ''}`}
                  placeholder="e.g. Ground Floor"
                  value={floorName}
                  onChange={e => {
                    setFloorName(e.target.value);
                    if (roomErrors.floorName) setRoomErrors({});
                  }}
                  required
                />
                <InlineError message={roomErrors.floorName} />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 30 }}>
                <button type="button" className="btn btn-glass" style={{ flex: 1 }} onClick={() => setShowAddFloorModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Floor</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddRoomModal && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in modal-card-sm">
            <h2 style={{ fontSize: '1.5rem', marginBottom: 20 }}>Add New Room</h2>
            <form onSubmit={handleAddRoom} noValidate>
              <div className="input-group">
                <label>Room Number</label>
                <input
                  type="text"
                  className={`input-field ${roomErrors.roomNumber ? 'input-invalid' : ''}`}
                  value={roomForm.roomNumber}
                  onChange={e => {
                    setRoomForm({ ...roomForm, roomNumber: e.target.value });
                    if (roomErrors.roomNumber) setRoomErrors(prev => ({ ...prev, roomNumber: undefined }));
                  }}
                  required
                />
                <InlineError message={roomErrors.roomNumber} />
              </div>
              <div className="input-group">
                <label>Capacity</label>
                <input
                  type="number"
                  className={`input-field ${roomErrors.capacity ? 'input-invalid' : ''}`}
                  value={roomForm.capacity}
                  onChange={e => {
                    setRoomForm({ ...roomForm, capacity: parseInt(e.target.value) || 0 });
                    if (roomErrors.capacity) setRoomErrors(prev => ({ ...prev, capacity: undefined }));
                  }}
                  required
                />
                <InlineError message={roomErrors.capacity} />
              </div>
              <div className="input-group">
                <label>Price Per Bed ($)</label>
                <input
                  type="number"
                  className={`input-field ${roomErrors.pricePerBed ? 'input-invalid' : ''}`}
                  value={roomForm.pricePerBed}
                  onChange={e => {
                    setRoomForm({ ...roomForm, pricePerBed: parseFloat(e.target.value) || 0 });
                    if (roomErrors.pricePerBed) setRoomErrors(prev => ({ ...prev, pricePerBed: undefined }));
                  }}
                  required
                />
                <InlineError message={roomErrors.pricePerBed} />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 30 }}>
                <button type="button" className="btn btn-glass" style={{ flex: 1 }} onClick={() => setShowAddRoomModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Room</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddBedModal && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in modal-card-sm">
            <h2 style={{ fontSize: '1.5rem', marginBottom: 20 }}>Add New Bed</h2>
            <form onSubmit={handleAddBed} noValidate>
              <div className="input-group">
                <label>Bed Number / Identifier</label>
                <input
                  type="text"
                  className={`input-field ${roomErrors.bedNumber ? 'input-invalid' : ''}`}
                  placeholder="e.g. 1, A, Window Side"
                  value={bedNumber}
                  onChange={e => {
                    setBedNumber(e.target.value);
                    if (roomErrors.bedNumber) setRoomErrors({});
                  }}
                  required
                />
                <InlineError message={roomErrors.bedNumber} />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 30 }}>
                <button type="button" className="btn btn-glass" style={{ flex: 1 }} onClick={() => setShowAddBedModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Bed</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
