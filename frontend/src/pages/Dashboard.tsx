import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { Users, Home, Grid, CreditCard, Activity, ArrowUpRight, LogOut, Building2, BedDouble, Sparkles, Crown, Wrench, UtensilsCrossed, UserCog, Edit3, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Hostels from './Hostels';
import RoomsBeds from './RoomsBeds';
import Residents from './Residents';
import Billing from './Billing';
import FacilitiesAndRules from './FacilitiesAndRules';
import Subscription from './Subscription';
import MaintenanceTickets from './MaintenanceTickets';
import MessHeadcount from './MessHeadcount';
import Logo from '../components/Logo';

export default function Dashboard() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('Overview');
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({ fullName: '', phoneNumber: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '' });
  const [savingPassword, setSavingPassword] = useState(false);
  const [stats, setStats] = useState<any>({
    totalHostels: 0,
    totalFloors: 0,
    totalRooms: 0,
    totalBeds: 0,
    totalCandidates: 0
  });
  
  useEffect(() => {
    // Check auth
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('userRole');
    
    if (!token || role !== 'Admin') {
      navigate('/login');
      return;
    }
    
    // Fetch real profile from Auth/me
    fetch(`${API_BASE_URL}/api/Auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) {
          setProfile(data);
          setProfileForm({ fullName: data.fullName || '', phoneNumber: data.phoneNumber || '' });
        } else {
          setProfile({ fullName: 'Hostel Owner', email: 'owner@hostelio.com' });
        }
      })
      .catch(() => {
        setProfile({ fullName: 'Hostel Owner', email: 'owner@hostelio.com' });
      });

    // Fetch Dashboard Stats
    fetch(`${API_BASE_URL}/api/Dashboard/stats`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(err => console.error(err));
  }, [navigate]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/Auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          fullName: profileForm.fullName,
          phoneNumber: profileForm.phoneNumber
        })
      });
      if (res.ok) {
        setProfile((prev: any) => ({ ...prev, fullName: profileForm.fullName, phoneNumber: profileForm.phoneNumber }));
        alert('Owner profile updated successfully!');
        setShowProfileModal(false);
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update profile');
      }
    } catch(e: any) {
      alert(e.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/Auth/change-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(passwordForm)
      });
      if (res.ok) {
        alert('Password updated successfully!');
        setPasswordForm({ oldPassword: '', newPassword: '' });
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update password');
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    navigate('/login');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-color)' }}>
      
      {/* Sidebar */}
      <div 
        className="glass-panel" 
        style={{ 
          width: 280, 
          borderRadius: 0, 
          borderTop: 'none', 
          borderBottom: 'none', 
          borderLeft: 'none', 
          padding: '24px 14px 18px 18px', 
          display: 'flex', 
          flexDirection: 'column', 
          position: 'fixed', 
          top: 0,
          left: 0,
          bottom: 0,
          height: '100vh', 
          boxSizing: 'border-box',
          zIndex: 10 
        }}
      >
        <div 
          onClick={() => setActiveTab('Overview')}
          style={{ marginBottom: 22, paddingLeft: 6, cursor: 'pointer', flexShrink: 0 }}
        >
          <Logo size={38} subtitle="Admin Suite" />
        </div>
        
        {/* Scrollable Navigation Menu */}
        <div 
          className="sidebar-scroller" 
          style={{ 
            flex: 1, 
            minHeight: 0, 
            display: 'flex', 
            flexDirection: 'column', 
            gap: 5, 
            paddingRight: 6,
            marginBottom: 10
          }}
        >
          <SidebarItem icon={<Activity size={18} />} label="Overview" active={activeTab === 'Overview'} onClick={() => setActiveTab('Overview')} />
          <SidebarItem icon={<Home size={18} />} label="Hostels" active={activeTab === 'Hostels'} onClick={() => setActiveTab('Hostels')} />
          <SidebarItem icon={<Sparkles size={18} color="#10b981" />} label="Facilities & Rules" active={activeTab === 'Facilities & Rules'} onClick={() => setActiveTab('Facilities & Rules')} />
          <SidebarItem icon={<Grid size={18} />} label="Rooms & Beds" active={activeTab === 'Rooms & Beds'} onClick={() => setActiveTab('Rooms & Beds')} />
          <SidebarItem icon={<Users size={18} />} label="Residents" active={activeTab === 'Residents'} onClick={() => setActiveTab('Residents')} />
          <SidebarItem icon={<CreditCard size={18} />} label="Billing" active={activeTab === 'Billing'} onClick={() => setActiveTab('Billing')} />
          <SidebarItem icon={<UtensilsCrossed size={18} color="#f97316" />} label="Mess & Food Tracker" active={activeTab === 'Mess & Food Tracker'} onClick={() => setActiveTab('Mess & Food Tracker')} />
          <SidebarItem icon={<Wrench size={18} color="#ef4444" />} label="Maintenance & Tickets" active={activeTab === 'Maintenance & Tickets'} onClick={() => setActiveTab('Maintenance & Tickets')} />
          <SidebarItem icon={<Crown size={18} color="#eab308" />} label="Subscription" active={activeTab === 'Subscription'} onClick={() => setActiveTab('Subscription')} />
        </div>

        {/* Pinned Bottom Section (Always Visible) */}
        <div style={{ flexShrink: 0, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 14 }}>
          <div 
            onClick={() => setShowProfileModal(true)}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              padding: '9px 12px',
              borderRadius: 12,
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.06)',
              marginBottom: 10,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            title="Click to view & edit your owner profile"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0, fontSize: '0.9rem' }}>
                {profile?.fullName?.charAt(0) || 'O'}
              </div>
              <div style={{ overflow: 'hidden', textAlign: 'left' }}>
                <div style={{ fontSize: '0.86rem', fontWeight: 600, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                  {profile?.fullName || 'Owner'}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Hostel Owner / Admin</div>
              </div>
            </div>
            <Edit3 size={14} style={{ color: 'var(--accent-primary)', opacity: 0.8 }} />
          </div>

          <button className="btn btn-glass" style={{ width: '100%', padding: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: '0.88rem' }} onClick={handleLogout}>
            <LogOut size={15} /> Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, marginLeft: 280, padding: 0 }}>
        
        {activeTab === 'Overview' && (
          <div style={{ padding: '40px 60px' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40 }}>
              <div>
                <h1 style={{ fontSize: '2rem', marginBottom: 5 }}>Dashboard Overview</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Welcome back, here's what's happening across your properties today.</p>
              </div>
              <button className="btn btn-primary" style={{ padding: '12px 24px' }} onClick={() => setActiveTab('Residents')}>
                + Add New Resident
              </button>
            </div>

            {/* Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24, marginBottom: 40 }}>
              <StatCard title="Total Hostels" value={stats.totalHostels || 0} trend="" icon={<Building2 size={24} color="var(--accent-primary)" />} />
              <StatCard title="Total Residents" value={stats.totalCandidates || 0} trend="" icon={<Users size={24} color="var(--accent-secondary)" />} />
              <StatCard title="Total Rooms" value={stats.totalRooms || 0} trend="" icon={<Grid size={24} color="var(--accent-tertiary)" />} />
              <StatCard title="Total Beds" value={stats.totalBeds || 0} trend={`${stats.occupiedBeds || 0} Occupied`} icon={<BedDouble size={24} color="#f59e0b" />} />
            </div>

            {/* Recent Activity */}
            <div className="glass-panel" style={{ padding: 30 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h3 style={{ fontSize: '1.2rem' }}>Recent Onboardings</h3>
                <button 
                  className="btn-glass" 
                  style={{ padding: '6px 12px', fontSize: '0.9rem', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 5 }}
                  onClick={() => setActiveTab('Residents')}
                >
                  View All Residents <ArrowUpRight size={14} />
                </button>
              </div>
              
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '12px 0', textAlign: 'left', fontWeight: 500 }}>Resident Name</th>
                    <th style={{ padding: '12px 0', textAlign: 'left', fontWeight: 500 }}>Room / Bed</th>
                    <th style={{ padding: '12px 0', textAlign: 'left', fontWeight: 500 }}>Move-in Date</th>
                    <th style={{ padding: '12px 0', textAlign: 'left', fontWeight: 500 }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentOnboardings && stats.recentOnboardings.length > 0 ? (
                    stats.recentOnboardings.map((r: any) => (
                      <TableRow 
                        key={r.candidateId}
                        name={r.fullName} 
                        room={`Room ${r.roomNumber || 'N/A'}`} 
                        bed={`Bed ${r.bedNumber || 'N/A'}`} 
                        hostel={r.hostelName}
                        date={r.moveInDate ? new Date(r.moveInDate).toLocaleDateString() : 'N/A'} 
                        status={r.status || 'Active'} 
                      />
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} style={{ padding: '36px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                        No residents onboarded yet. Click <strong style={{ color: 'var(--accent-primary)', cursor: 'pointer' }} onClick={() => setActiveTab('Residents')}>+ Add New Resident</strong> to onboard your first resident!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'Hostels' && <Hostels />}
        {activeTab === 'Facilities & Rules' && <FacilitiesAndRules />}
        {activeTab === 'Rooms & Beds' && <RoomsBeds />}
        {activeTab === 'Residents' && <Residents />}
        {activeTab === 'Billing' && <Billing />}
        {activeTab === 'Mess & Food Tracker' && <div style={{ padding: '40px 60px' }}><MessHeadcount /></div>}
        {activeTab === 'Maintenance & Tickets' && <MaintenanceTickets />}
        {activeTab === 'Subscription' && <Subscription />}

      </div>

      {/* Edit Owner Profile & Security Modal */}
      {showProfileModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel animate-fade-in" style={{ width: 520, maxHeight: '90vh', overflowY: 'auto', padding: 32, borderRadius: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UserCog size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Owner Profile Settings</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Manage your personal details & credentials</div>
                </div>
              </div>
              <button 
                onClick={() => setShowProfileModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {/* Basic Info Form */}
            <form onSubmit={handleUpdateProfile} style={{ marginBottom: 28, paddingBottom: 24, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--accent-primary)', marginBottom: 16 }}>Personal Details</h4>
              
              <div className="input-group" style={{ marginBottom: 14 }}>
                <label>Owner Full Name</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={profileForm.fullName}
                  onChange={e => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  placeholder="e.g. John Doe"
                  required
                />
              </div>

              <div className="input-group" style={{ marginBottom: 14 }}>
                <label>Contact Phone Number</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={profileForm.phoneNumber}
                  onChange={e => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
                  placeholder="e.g. +1 234 567 8900"
                />
              </div>

              <div className="input-group" style={{ marginBottom: 18 }}>
                <label>Registered Account Email (Read-Only)</label>
                <input 
                  type="email" 
                  className="input-field" 
                  value={profile?.email || ''}
                  disabled
                  style={{ opacity: 0.6, cursor: 'not-allowed' }}
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ width: '100%', justifyContent: 'center' }}
                disabled={savingProfile}
              >
                {savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
              </button>
            </form>

            {/* Change Password Form */}
            <form onSubmit={handleChangePassword}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#f59e0b', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Lock size={15} /> Change Account Password
              </h4>

              <div className="input-group" style={{ marginBottom: 14 }}>
                <label>Current Password</label>
                <input 
                  type="password" 
                  className="input-field" 
                  value={passwordForm.oldPassword}
                  onChange={e => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                  placeholder="Enter your current password"
                  required
                />
              </div>

              <div className="input-group" style={{ marginBottom: 18 }}>
                <label>New Password</label>
                <input 
                  type="password" 
                  className="input-field" 
                  value={passwordForm.newPassword}
                  onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  placeholder="Minimum 6 characters"
                  required
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-glass" 
                style={{ width: '100%', justifyContent: 'center', border: '1px solid rgba(245,158,11,0.3)', color: '#f59e0b' }}
                disabled={savingPassword}
              >
                {savingPassword ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

function SidebarItem({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <div 
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 12px',
        borderRadius: 10,
        cursor: 'pointer',
        background: active ? 'linear-gradient(90deg, rgba(99, 102, 241, 0.2) 0%, rgba(99, 102, 241, 0.05) 100%)' : 'transparent',
        borderLeft: active ? '3px solid var(--accent-primary)' : '3px solid transparent',
        color: active ? '#fff' : 'var(--text-secondary)',
        transition: 'all 0.15s ease',
        fontWeight: active ? 600 : 500,
        fontSize: '0.91rem',
        userSelect: 'none',
        whiteSpace: 'nowrap'
      }} 
      className="sidebar-item"
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 20, flexShrink: 0 }}>
        {icon}
      </div>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
    </div>
  );
}

function StatCard({ title, value, trend, icon, isNegative = false }: { title: string, value: string, trend: string, icon: React.ReactNode, isNegative?: boolean }) {
  return (
    <div className="glass-panel animate-fade-in" style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {icon}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: isNegative ? '#ef4444' : '#10b981', fontSize: '0.9rem', fontWeight: 600, background: isNegative ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)', padding: '4px 8px', borderRadius: 100 }}>
          {trend}
        </div>
      </div>
      <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 4 }}>{title}</div>
      <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function TableRow({ name, room, bed, hostel, date, status }: { name: string, room: string, bed: string, hostel?: string, date: string, status: string }) {
  return (
    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <td style={{ padding: '14px 0', fontWeight: 600 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}>
            {name ? name.charAt(0).toUpperCase() : 'R'}
          </div>
          <div>
            <div style={{ color: '#fff', fontSize: '0.92rem' }}>{name}</div>
            {hostel && <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{hostel}</div>}
          </div>
        </div>
      </td>
      <td style={{ padding: '14px 0', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
        {room} <span style={{ opacity: 0.5 }}>/</span> {bed}
      </td>
      <td style={{ padding: '14px 0', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
        {date}
      </td>
      <td style={{ padding: '14px 0' }}>
        <span style={{ 
          padding: '4px 10px', 
          borderRadius: 100, 
          fontSize: '0.78rem', 
          fontWeight: 600,
          background: status === 'Active' ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)',
          color: status === 'Active' ? '#10b981' : '#f59e0b'
        }}>
          {status}
        </span>
      </td>
    </tr>
  );
}
