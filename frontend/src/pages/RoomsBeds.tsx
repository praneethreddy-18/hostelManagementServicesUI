import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { Plus, Layers, BedDouble } from 'lucide-react';

export default function RoomsBeds() {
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
    setSelectedHostel(e.target.value);
    fetchFloors(e.target.value);
  };

  const handleAddFloor = async (e: any) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE_URL}/api/Floors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ name: floorName, hostelId: selectedHostel })
      });
      if (res.ok) {
        setShowAddFloorModal(false);
        setFloorName('');
        fetchFloors(selectedHostel);
      }
    } catch (e) { console.error(e); }
  };

  const handleAddRoom = async (e: any) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE_URL}/api/Rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ ...roomForm, floorId: selectedFloorId })
      });
      if (res.ok) {
        setShowAddRoomModal(false);
        setRoomForm({ roomNumber: '', capacity: 0, pricePerBed: 0 });
        fetchRooms(selectedFloorId);
      }
    } catch (e) { console.error(e); }
  };

  const handleAddBed = async (e: any) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE_URL}/api/Beds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ bedNumber, roomId: selectedRoomId })
      });
      if (res.ok) {
        setShowAddBedModal(false);
        setBedNumber('');
        fetchBeds(selectedRoomId);
      }
    } catch (e) { console.error(e); }
  };

  return (
    <div style={{ padding: '40px 60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40 }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: 5 }}>Rooms & Beds</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage floors, rooms, and bed configurations.</p>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <select className="input-field" value={selectedHostel} onChange={handleHostelChange} style={{ minWidth: 200 }}>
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
              
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                {(roomsByFloor[floor.id] || []).length === 0 ? (
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No rooms added to this floor.</div>
                ) : (
                  (roomsByFloor[floor.id] || []).map(room => (
                    <div key={room.id} style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 16, minWidth: 250, background: 'rgba(255,255,255,0.02)' }}>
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
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel animate-fade-in" style={{ width: 400, padding: 30 }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: 20 }}>Add New Floor</h2>
            <form onSubmit={handleAddFloor}>
              <div className="input-group">
                <label>Floor Name</label>
                <input type="text" className="input-field" placeholder="e.g. Ground Floor" value={floorName} onChange={e => setFloorName(e.target.value)} required />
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
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel animate-fade-in" style={{ width: 400, padding: 30 }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: 20 }}>Add New Room</h2>
            <form onSubmit={handleAddRoom}>
              <div className="input-group">
                <label>Room Number</label>
                <input type="text" className="input-field" value={roomForm.roomNumber} onChange={e => setRoomForm({...roomForm, roomNumber: e.target.value})} required />
              </div>
              <div className="input-group">
                <label>Capacity</label>
                <input type="number" className="input-field" value={roomForm.capacity} onChange={e => setRoomForm({...roomForm, capacity: parseInt(e.target.value)})} required />
              </div>
              <div className="input-group">
                <label>Price Per Bed ($)</label>
                <input type="number" className="input-field" value={roomForm.pricePerBed} onChange={e => setRoomForm({...roomForm, pricePerBed: parseFloat(e.target.value)})} required />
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
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel animate-fade-in" style={{ width: 400, padding: 30 }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: 20 }}>Add New Bed</h2>
            <form onSubmit={handleAddBed}>
              <div className="input-group">
                <label>Bed Number / Identifier</label>
                <input type="text" className="input-field" placeholder="e.g. 1, A, Window Side" value={bedNumber} onChange={e => setBedNumber(e.target.value)} required />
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
