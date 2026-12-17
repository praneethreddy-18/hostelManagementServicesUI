import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { Users, Home, Grid, CreditCard, Activity, ArrowUpRight, LogOut, Building2, BedDouble, Sparkles, Crown, Wrench, UtensilsCrossed, UserCog, Edit3, Lock, Menu, X, Clock } from 'lucide-react';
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
import { useToast } from '../components/ui/ToastProvider';
import { useConfirm } from '../components/ui/ConfirmDialog';
import { InlineError } from '../components/ui/InlineError';
import ResidentDetailModal, { ResidentAvatar } from '../components/ResidentDetailModal';
import { formatNetworkError, parseApiError } from '../utils/apiError';

export default function Dashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [profile, setProfile] = useState<any>(null);
  const [activeHostel, setActiveHostel] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('Overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedResident, setSelectedResident] = useState<any | null>(null);
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0);
  const [residentsInitialTab, setResidentsInitialTab] = useState<'residents' | 'pending'>('residents');
  const [profileForm, setProfileForm] = useState({ fullName: '', phoneNumber: '' });
  const [profileErrors, setProfileErrors] = useState<{ fullName?: string }>({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '' });
  const [passwordErrors, setPasswordErrors] = useState<{ oldPassword?: string; newPassword?: string }>({});
  const [savingPassword, setSavingPassword] = useState(false);
  const [stats, setStats] = useState<any>({
    totalHostels: 0,
    totalFloors: 0,
    totalRooms: 0,
    totalBeds: 0,
    occupiedBeds: 0,
    availableBeds: 0,
    totalCandidates: 0,
    totalRevenue: 0,
    recentOnboardings: []
  });
  
  useEffect(() => {
    // Check auth
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('userRole');
    
    if (!token || !['Admin', 'Staff', 'SuperAdmin'].includes(role || '')) {
      navigate('/login');
      return;
    }
    
    // Fetch real profile from Auth/me
    fetch(`${API_BASE_URL}/api/Auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (res.status === 401) {
          handleLogout();
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then(data => {
        if (data) {
          setProfile(data);
          setProfileForm({ fullName: data.fullName || '', phoneNumber: data.phoneNumber || '' });
          if (data.hostelId) {
            localStorage.setItem('hostelId', data.hostelId);
          } else {
            localStorage.removeItem('hostelId');
          }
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
      .then(res => res.ok ? res.json() : null)
      .then(data => { if (data) setStats(data); })
      .catch(err => console.error(err));

    // Fetch Assigned Hostel Scope
    fetch(`${API_BASE_URL}/api/Hostels`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.ok ? res.json() : [])
      .then(hostels => {
        if (Array.isArray(hostels) && hostels.length > 0) {
          setActiveHostel(hostels[0]);
          fetch(`${API_BASE_URL}/api/Onboarding/hostel/${hostels[0].id}`, {
            headers: { Authorization: `Bearer ${token}` }
          })
            .then(r => r.ok ? r.json() : [])
            .then(reqs => {
              if (Array.isArray(reqs)) {
                setPendingApprovalCount(
                  reqs.filter((x: any) => {
                    const s = String(x.status ?? '').toLowerCase();
                    return s === 'pending' || s === '0';
                  }).length
                );
              }
            })
            .catch(() => {});
        }
      })
      .catch(err => console.error(err));
  }, [navigate]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileForm.fullName.trim().length < 2) {
      setProfileErrors({ fullName: 'Owner full name must be at least 2 characters.' });
      return;
    }
    setProfileErrors({});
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
          fullName: profileForm.fullName.trim(),
          phoneNumber: profileForm.phoneNumber.trim()
        })
      });
      if (res.ok) {
        setProfile((prev: any) => ({
          ...prev,
          fullName: profileForm.fullName.trim(),
          phoneNumber: profileForm.phoneNumber.trim()
        }));
        toast.success('Owner profile updated successfully.', 'Profile Saved');
        setShowProfileModal(false);
      } else {
        const parsed = await parseApiError(res, 'Failed to update owner profile.');
        toast.error(parsed.message, 'Update Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to update profile right now.'), 'Network Error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { oldPassword?: string; newPassword?: string } = {};
    if (!passwordForm.oldPassword) {
      errs.oldPassword = 'Please enter your current password.';
    }
    if (passwordForm.newPassword.length < 6) {
      errs.newPassword = 'New password must be at least 6 characters.';
    }
    setPasswordErrors(errs);
    if (Object.keys(errs).length > 0) return;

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
        toast.success('Your account password has been changed.', 'Password Updated');
        setPasswordForm({ oldPassword: '', newPassword: '' });
        setPasswordErrors({});
      } else {
        const parsed = await parseApiError(res, 'Failed to update password.');
        toast.error(parsed.message, 'Password Change Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to update password right now.'), 'Network Error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('hostelId');
    navigate('/login');
  };

  const handleConfirmLogout = async () => {
    const ok = await confirm({
      title: 'Sign Out of Admin Suite?',
      description: 'You will need to sign in again with your credentials to access your hostel dashboard.',
      confirmText: 'Sign Out',
      cancelText: 'Stay Signed In',
      variant: 'warning'
    });
    if (ok) {
      toast.info('You have been signed out.', 'Signed Out');
      handleLogout();
    }
  };

  const selectTab = (tab: string) => {
    if (tab === 'Residents') {
      setResidentsInitialTab('residents');
    }
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  return (
    <div className="admin-shell">
      {/* Mobile Sidebar Backdrop */}
      <div
        className={`admin-sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <div className={`glass-panel admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22, paddingLeft: 6, flexShrink: 0 }}>
          <div onClick={() => selectTab('Overview')} style={{ cursor: 'pointer' }}>
            <Logo size={38} subtitle="Admin Suite" />
          </div>
          {sidebarOpen && (
            <button
              type="button"
              className="admin-mobile-menu-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          )}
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
          <SidebarItem icon={<Activity size={18} />} label="Overview" active={activeTab === 'Overview'} onClick={() => selectTab('Overview')} />
          <SidebarItem icon={<Home size={18} />} label="Hostels" active={activeTab === 'Hostels'} onClick={() => selectTab('Hostels')} />
          <SidebarItem icon={<Sparkles size={18} color="#10b981" />} label="Facilities & Rules" active={activeTab === 'Facilities & Rules'} onClick={() => selectTab('Facilities & Rules')} />
          <SidebarItem icon={<Grid size={18} />} label="Rooms & Beds" active={activeTab === 'Rooms & Beds'} onClick={() => selectTab('Rooms & Beds')} />
          <SidebarItem icon={<Users size={18} />} label="Residents" active={activeTab === 'Residents'} badge={pendingApprovalCount} onClick={() => selectTab('Residents')} />
          <SidebarItem icon={<CreditCard size={18} />} label="Billing" active={activeTab === 'Billing'} onClick={() => selectTab('Billing')} />
          <SidebarItem icon={<UtensilsCrossed size={18} color="#f97316" />} label="Mess & Food Tracker" active={activeTab === 'Mess & Food Tracker'} onClick={() => selectTab('Mess & Food Tracker')} />
          <SidebarItem icon={<Wrench size={18} color="#ef4444" />} label="Maintenance & Tickets" active={activeTab === 'Maintenance & Tickets'} onClick={() => selectTab('Maintenance & Tickets')} />
          <SidebarItem icon={<Crown size={18} color="#eab308" />} label="Subscription" active={activeTab === 'Subscription'} onClick={() => selectTab('Subscription')} />
        </div>

        {/* Pinned Bottom Section (Always Visible) */}
        <div style={{ flexShrink: 0, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 14 }}>
          <div 
            onClick={() => { setShowProfileModal(true); setSidebarOpen(false); }}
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

          <button className="btn btn-glass" style={{ width: '100%', padding: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: '0.88rem' }} onClick={handleConfirmLogout}>
            <LogOut size={15} /> Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="admin-main">
        {/* Mobile Top Bar */}
        <div className="admin-mobile-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="admin-mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, lineHeight: 1.15 }}>{activeTab}</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                {activeHostel ? activeHostel.name : 'HostelMate Admin'}
              </div>
            </div>
          </div>
          <Logo size={30} />
        </div>
        
        {activeTab === 'Overview' && (
          <div className="page-container">
            {/* Header */}
            <div className="page-header">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 12px',
                    borderRadius: 999,
                    background: 'rgba(99, 102, 241, 0.14)',
                    border: '1px solid rgba(99, 102, 241, 0.25)',
                    color: '#a5b4fc',
                    fontSize: '0.78rem',
                    fontWeight: 600
                  }}>
                    <Building2 size={13} />
                    {activeHostel ? `${activeHostel.name} • ${activeHostel.city}` : 'No Hostel Assigned Yet'}
                  </span>
                </div>
                <h1 style={{ fontSize: '2.1rem', marginBottom: 6 }}>Dashboard Overview</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                  {activeHostel
                    ? `Live occupancy, residents, and revenue isolated for ${activeHostel.name}.`
                    : 'Create your hostel in the Hostels tab to unlock resident and room management.'}
                </p>
              </div>
              <div className="page-header-actions">
                {!activeHostel && (
                  <button className="btn btn-glass" style={{ padding: '11px 20px' }} onClick={() => selectTab('Hostels')}>
                    <Building2 size={16} /> Setup Hostel
                  </button>
                )}
                <button className="btn btn-primary" style={{ padding: '12px 22px' }} onClick={() => selectTab('Residents')}>
                  + Add New Resident
                </button>
              </div>
            </div>

            {/* Pending QR Onboarding Banner */}
            {pendingApprovalCount > 0 && (
              <div
                className="glass-panel animate-fade-in"
                style={{
                  padding: '14px 20px',
                  marginBottom: 24,
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  background: 'rgba(245, 158, 11, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                  flexWrap: 'wrap'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Clock size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: '#fef3c7', fontSize: '0.95rem' }}>
                      {pendingApprovalCount} Pending Resident Onboarding {pendingApprovalCount === 1 ? 'Request' : 'Requests'}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Residents submitted the QR registration form and are waiting for your approval &amp; bed assignment.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: '9px 18px', fontSize: '0.86rem' }}
                  onClick={() => {
                    setResidentsInitialTab('pending');
                    setActiveTab('Residents');
                    setSidebarOpen(false);
                  }}
                >
                  Review &amp; Approve
                </button>
              </div>
            )}

            {/* Stats Grid */}
            <div className="responsive-grid-sm" style={{ marginBottom: 34 }}>
              <StatCard
                title="Active Hostel"
                value={stats.totalHostels || 0}
                trend={activeHostel ? 'Isolated' : ''}
                icon={<Building2 size={22} color="var(--accent-primary)" />}
              />
              <StatCard
                title="Total Residents"
                value={stats.totalCandidates || 0}
                trend={stats.totalCandidates > 0 ? 'Active' : ''}
                icon={<Users size={22} color="var(--accent-secondary)" />}
              />
              <StatCard
                title="Total Rooms"
                value={stats.totalRooms || 0}
                trend={stats.totalFloors ? `${stats.totalFloors} Floors` : ''}
                icon={<Grid size={22} color="var(--accent-tertiary)" />}
              />
              <StatCard
                title="Bed Occupancy"
                value={`${stats.occupiedBeds || 0}/${stats.totalBeds || 0}`}
                trend={stats.totalBeds > 0 ? `${Math.round(((stats.occupiedBeds || 0) / stats.totalBeds) * 100)}% Full` : '0 Beds'}
                icon={<BedDouble size={22} color="#f59e0b" />}
              />
            </div>

            {/* Recent Activity */}
            <div className="glass-panel" style={{ padding: 28 }}>
              <div className="toolbar-row" style={{ marginBottom: 20 }}>
                <div>
                  <h3 style={{ fontSize: '1.15rem', marginBottom: 2 }}>Recent Onboardings</h3>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Latest residents assigned inside your hostel</div>
                </div>
                <button 
                  className="btn-glass" 
                  style={{ padding: '8px 14px', fontSize: '0.85rem', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 6 }}
                  onClick={() => selectTab('Residents')}
                >
                  View All Residents <ArrowUpRight size={14} />
                </button>
              </div>
              
              <div className="table-responsive">
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                      <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 500 }}>Resident Name</th>
                      <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 500 }}>Room / Bed</th>
                      <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 500 }}>Move-in Date</th>
                      <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 500 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentOnboardings && stats.recentOnboardings.length > 0 ? (
                      stats.recentOnboardings.map((r: any) => (
                        <TableRow 
                          key={r.candidateId}
                          name={r.fullName}
                          photoUrl={r.photoUrl}
                          room={`Room ${r.roomNumber || 'N/A'}`} 
                          bed={`Bed ${r.bedNumber || 'N/A'}`} 
                          hostel={r.hostelName}
                          date={r.moveInDate ? new Date(r.moveInDate).toLocaleDateString() : 'N/A'} 
                          status={r.status || 'Active'}
                          onClick={() => setSelectedResident(r)}
                        />
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} style={{ padding: '42px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                          No residents onboarded yet. Click <strong style={{ color: 'var(--accent-primary)', cursor: 'pointer' }} onClick={() => selectTab('Residents')}>+ Add New Resident</strong> to onboard your first resident!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Hostels' && <Hostels />}
        {activeTab === 'Facilities & Rules' && <FacilitiesAndRules />}
        {activeTab === 'Rooms & Beds' && <RoomsBeds />}
        {activeTab === 'Residents' && <Residents initialSubTab={residentsInitialTab} />}
        {activeTab === 'Billing' && <Billing />}
        {activeTab === 'Mess & Food Tracker' && <div className="page-container"><MessHeadcount /></div>}
        {activeTab === 'Maintenance & Tickets' && <MaintenanceTickets />}
        {activeTab === 'Subscription' && <Subscription />}

      </div>

      {/* Edit Owner Profile & Security Modal */}
      {showProfileModal && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in modal-card">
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
            <form onSubmit={handleUpdateProfile} noValidate style={{ marginBottom: 28, paddingBottom: 24, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--accent-primary)', marginBottom: 16 }}>Personal Details</h4>
              
              <div className="input-group" style={{ marginBottom: 14 }}>
                <label>Owner Full Name</label>
                <input 
                  type="text" 
                  className={`input-field ${profileErrors.fullName ? 'input-invalid' : ''}`}
                  value={profileForm.fullName}
                  onChange={e => {
                    setProfileForm({ ...profileForm, fullName: e.target.value });
                    if (profileErrors.fullName) setProfileErrors({});
                  }}
                  placeholder="e.g. John Doe"
                  required
                />
                <InlineError message={profileErrors.fullName} />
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
            <form onSubmit={handleChangePassword} noValidate>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#f59e0b', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Lock size={15} /> Change Account Password
              </h4>

              <div className="input-group" style={{ marginBottom: 14 }}>
                <label>Current Password</label>
                <input 
                  type="password" 
                  className={`input-field ${passwordErrors.oldPassword ? 'input-invalid' : ''}`}
                  value={passwordForm.oldPassword}
                  onChange={e => {
                    setPasswordForm({ ...passwordForm, oldPassword: e.target.value });
                    if (passwordErrors.oldPassword) setPasswordErrors(prev => ({ ...prev, oldPassword: undefined }));
                  }}
                  placeholder="Enter your current password"
                  required
                />
                <InlineError message={passwordErrors.oldPassword} />
              </div>

              <div className="input-group" style={{ marginBottom: 18 }}>
                <label>New Password</label>
                <input 
                  type="password" 
                  className={`input-field ${passwordErrors.newPassword ? 'input-invalid' : ''}`}
                  value={passwordForm.newPassword}
                  onChange={e => {
                    setPasswordForm({ ...passwordForm, newPassword: e.target.value });
                    if (passwordErrors.newPassword) setPasswordErrors(prev => ({ ...prev, newPassword: undefined }));
                  }}
                  placeholder="Minimum 6 characters"
                  required
                />
                <InlineError message={passwordErrors.newPassword} />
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

      <ResidentDetailModal
        candidateId={selectedResident?.candidateId || null}
        initialResident={selectedResident}
        onClose={() => setSelectedResident(null)}
        onDeleted={() => {
          const token = localStorage.getItem('token');
          if (!token) return;
          fetch(`${API_BASE_URL}/api/Dashboard/stats`, {
            headers: { Authorization: `Bearer ${token}` }
          })
            .then(res => res.ok ? res.json() : null)
            .then(data => { if (data) setStats(data); })
            .catch(err => console.error(err));
        }}
      />

    </div>
  );
}

function SidebarItem({ icon, label, active = false, badge = 0, onClick }: { icon: React.ReactNode, label: string, active?: boolean, badge?: number, onClick?: () => void }) {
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
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>{label}</span>
      {badge > 0 && (
        <span style={{
          background: '#f59e0b',
          color: '#0f172a',
          fontSize: '0.7rem',
          fontWeight: 800,
          padding: '2px 7px',
          borderRadius: 999,
          lineHeight: 1.2
        }}>
          {badge}
        </span>
      )}
    </div>
  );
}

function StatCard({ title, value, trend, icon, isNegative = false }: { title: string, value: string | number, trend?: string, icon: React.ReactNode, isNegative?: boolean }) {
  return (
    <div className="glass-panel stat-card animate-fade-in" style={{ padding: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {icon}
        </div>
        {trend ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: isNegative ? '#ef4444' : '#10b981', fontSize: '0.78rem', fontWeight: 600, background: isNegative ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)', border: `1px solid ${isNegative ? 'rgba(239,68,68,0.2)' : 'rgba(16,185,129,0.2)'}`, padding: '4px 10px', borderRadius: 100 }}>
            {trend}
          </div>
        ) : null}
      </div>
      <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 4 }}>{title}</div>
      <div style={{ fontSize: '1.85rem', fontWeight: 700, letterSpacing: '-0.02em' }}>{value}</div>
    </div>
  );
}

function TableRow({ name, photoUrl, room, bed, hostel, date, status, onClick }: { name: string, photoUrl?: string, room: string, bed: string, hostel?: string, date: string, status: string, onClick?: () => void }) {
  return (
    <tr className="table-row-hover" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <td style={{ padding: '14px 8px', fontWeight: 600 }}>
        <button
          type="button"
          onClick={onClick}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'transparent',
            border: 'none',
            padding: 0,
            color: 'inherit',
            cursor: onClick ? 'pointer' : 'default',
            textAlign: 'left'
          }}
        >
          <ResidentAvatar fullName={name} photoUrl={photoUrl} size={36} />
          <div>
            <div style={{ color: '#fff', fontSize: '0.92rem', textDecoration: onClick ? 'underline' : 'none', textDecorationColor: 'rgba(165,180,252,0.4)', textUnderlineOffset: 3 }}>{name}</div>
            {hostel && <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{hostel}</div>}
          </div>
        </button>
      </td>
      <td style={{ padding: '14px 8px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
        {room} <span style={{ opacity: 0.5 }}>/</span> {bed}
      </td>
      <td style={{ padding: '14px 8px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
        {date}
      </td>
      <td style={{ padding: '14px 8px' }}>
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
