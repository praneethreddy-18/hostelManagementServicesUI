import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { Search, Filter, Mail, Phone, Plus, Edit2, User, Upload, ShieldCheck, X, Eye, IdCard, Trash2, MoreVertical, CheckCircle2, Clock } from 'lucide-react';
import { useToast } from '../components/ui/ToastProvider';
import { useConfirm } from '../components/ui/ConfirmDialog';
import { InlineError } from '../components/ui/InlineError';
import ResidentDetailModal, { ResidentAvatar } from '../components/ResidentDetailModal';
import { formatNetworkError, parseApiError } from '../utils/apiError';

const initialResidentForm = () => ({
  fullName: '',
  email: '',
  phoneNumber: '',
  password: '',
  bedId: '',
  moveInDate: new Date().toISOString().split('T')[0],
  photoUrl: '',
  aadharNumber: '',
  aadharFrontImageUrl: '',
  aadharBackImageUrl: '',
  gender: '',
  dateOfBirth: '',
  occupation: '',
  permanentAddress: '',
  guardianName: '',
  guardianPhone: '',
  fatherName: '',
  fatherMobile: '',
  motherName: '',
  motherMobile: ''
});

const maskAadhar = (aadhar?: string) => {
  const clean = (aadhar || '').replace(/\D/g, '');
  if (clean.length !== 12) return clean || 'N/A';
  return `XXXX-XXXX-${clean.slice(-4)}`;
};

const compressImageToDataUrl = (file: File, maxDim = 256): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

export default function Residents({ initialSubTab = 'residents' }: { initialSubTab?: 'residents' | 'pending' }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [candidates, setCandidates] = useState<any[]>([]);
  const [hostels, setHostels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [kycResident, setKycResident] = useState<any | null>(null);
  const [detailResident, setDetailResident] = useState<any | null>(null);
  const [openMenu, setOpenMenu] = useState<{ resident: any; top: number; right: number; openUpward: boolean } | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'residents' | 'pending'>(initialSubTab);

  useEffect(() => {
    setActiveSubTab(initialSubTab);
  }, [initialSubTab]);
  const [onboardingRequests, setOnboardingRequests] = useState<any[]>([]);
  const [approvingRequest, setApprovingRequest] = useState<any | null>(null);
  const [approveBedId, setApproveBedId] = useState('');
  const [approveMoveInDate, setApproveMoveInDate] = useState(new Date().toISOString().split('T')[0]);
  const [processingApproval, setProcessingApproval] = useState(false);
  const [editingCandidateId, setEditingCandidateId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ fullName: '', phoneNumber: '', email: '', status: 'Active' });
  const [initialEditStatus, setInitialEditStatus] = useState('Active');
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [savingAdd, setSavingAdd] = useState(false);

  const [formData, setFormData] = useState(initialResidentForm);

  const [selectedHostel, setSelectedHostel] = useState('');
  const [floors, setFloors] = useState<any[]>([]);
  const [selectedFloor, setSelectedFloor] = useState('');
  const [rooms, setRooms] = useState<any[]>([]);
  const [selectedRoom, setSelectedRoom] = useState('');
  const [beds, setBeds] = useState<any[]>([]);

  const fetchCandidates = async (hostelOverride?: string) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const resHostel = await fetch(`${API_BASE_URL}/api/Hostels`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!resHostel.ok) {
        setHostels([]);
        setSelectedHostel('');
        setCandidates([]);
        return;
      }

      const hostelsData = await resHostel.json();
      setHostels(hostelsData);

      if (hostelsData.length === 0) {
        setSelectedHostel('');
        setCandidates([]);
        localStorage.removeItem('hostelId');
        return;
      }

      const stored = hostelOverride || selectedHostel || localStorage.getItem('hostelId') || '';
      const validHostel = hostelsData.find((h: any) => h.id === stored)?.id || hostelsData[0].id;
      setSelectedHostel(validHostel);
      localStorage.setItem('hostelId', validHostel);

      const [res, resReq] = await Promise.all([
        fetch(`${API_BASE_URL}/api/Candidates/hostel/${validHostel}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${API_BASE_URL}/api/Onboarding/hostel/${validHostel}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      if (res.ok) {
        setCandidates(await res.json());
      } else {
        setCandidates([]);
      }
      if (resReq.ok) {
        setOnboardingRequests(await resReq.json());
      } else {
        setOnboardingRequests([]);
        const parsed = await parseApiError(resReq, 'Unable to load pending onboarding requests.');
        toast.error(parsed.message, 'Onboarding Load Failed');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandidates();
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const handleClose = () => setOpenMenu(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('click', handleClose);
    window.addEventListener('scroll', handleClose, true);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('click', handleClose);
      window.removeEventListener('scroll', handleClose, true);
      window.removeEventListener('keydown', handleKey);
    };
  }, [openMenu]);

  const loadFloors = async (hostelId: string) => {
    setFloors([]);
    setSelectedFloor('');
    setRooms([]);
    setSelectedRoom('');
    setBeds([]);
    if (!hostelId) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/Floors/hostel/${hostelId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) setFloors(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const loadRooms = async (floorId: string) => {
    setRooms([]);
    setSelectedRoom('');
    setBeds([]);
    setFormData(prev => ({ ...prev, bedId: '' }));
    if (!floorId) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/Rooms/floor/${floorId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) setRooms(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const loadBeds = async (roomId: string) => {
    setBeds([]);
    setFormData(prev => ({ ...prev, bedId: '' }));
    if (!roomId) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/Beds/room/${roomId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) setBeds(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenAdd = () => {
    setFormData(initialResidentForm());
    setAddErrors({});
    setShowAddModal(true);
    if (selectedHostel) loadFloors(selectedHostel);
  };

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'photoUrl' | 'aadharFrontImageUrl' | 'aadharBackImageUrl',
    maxDim: number
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, maxDim);
      setFormData(prev => ({ ...prev, [field]: dataUrl }));
      setAddErrors(prev => ({ ...prev, [field]: '' }));
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to process the selected image file.'), 'Image Upload Failed');
    }
  };

  const validateAddResident = () => {
    const errs: Record<string, string> = {};
    if (!formData.photoUrl.trim()) errs.photoUrl = 'Resident photo is required.';
    if (formData.fullName.trim().length < 2) errs.fullName = 'Full name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) errs.email = 'Please enter a valid email address.';
    if (formData.phoneNumber.replace(/\D/g, '').length < 7) errs.phoneNumber = 'Please enter a valid phone number.';
    if (formData.password.length < 8) errs.password = 'Temporary password must be at least 8 characters.';
    if (!formData.moveInDate) errs.moveInDate = 'Please select a move-in date.';
    if (!/^\d{12}$/.test(formData.aadharNumber)) errs.aadharNumber = 'Aadhar number must be exactly 12 digits.';
    if (!formData.gender) errs.gender = 'Please select a gender.';
    if (!formData.dateOfBirth) errs.dateOfBirth = 'Please enter date of birth.';
    if (formData.occupation.trim().length < 2) errs.occupation = 'Occupation or college is required.';
    if (formData.guardianName.trim().length < 2) errs.guardianName = 'Guardian name is required.';
    if (formData.guardianPhone.replace(/\D/g, '').length < 7) errs.guardianPhone = 'Please enter a valid guardian phone number.';
    if (formData.fatherName.trim().length < 2) errs.fatherName = 'Father name is required.';
    if (formData.fatherMobile.replace(/\D/g, '').length < 7) errs.fatherMobile = 'Please enter a valid father mobile number.';
    if (formData.motherName.trim().length < 2) errs.motherName = 'Mother name is required.';
    if (formData.motherMobile.replace(/\D/g, '').length < 7) errs.motherMobile = 'Please enter a valid mother mobile number.';
    if (formData.permanentAddress.trim().length < 5) errs.permanentAddress = 'Permanent address must be at least 5 characters.';
    if (!formData.aadharFrontImageUrl) errs.aadharFrontImageUrl = 'Please upload the Aadhar front image.';
    if (!formData.aadharBackImageUrl) errs.aadharBackImageUrl = 'Please upload the Aadhar back image.';
    if (!formData.bedId) errs.bedId = 'Please assign an available bed.';
    setAddErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleAddResident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAddResident()) {
      toast.warning('Please fix the highlighted fields before onboarding.', 'Check Required Fields');
      return;
    }
    setSavingAdd(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/Candidates/resident`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          ...formData,
          hostelId: selectedHostel || null,
          photoUrl: formData.photoUrl || '',
          aadharFrontImageUrl: formData.aadharFrontImageUrl || '',
          aadharBackImageUrl: formData.aadharBackImageUrl || ''
        })
      });
      if (res.ok) {
        toast.success(`${formData.fullName.trim()} has been onboarded and assigned a bed.`, 'Resident Onboarded');
        setShowAddModal(false);
        setFormData(initialResidentForm());
        setAddErrors({});
        setSelectedFloor('');
        setSelectedRoom('');
        setRooms([]);
        setBeds([]);
        fetchCandidates(selectedHostel);
      } else {
        const parsed = await parseApiError(res, 'Failed to onboard resident.');
        if (Object.keys(parsed.fieldErrors).length > 0) {
          setAddErrors(prev => ({ ...prev, ...parsed.fieldErrors }));
        }
        toast.error(parsed.message, 'Onboarding Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to onboard resident right now.'), 'Network Error');
    } finally {
      setSavingAdd(false);
    }
  };

  const handleDeleteResident = async (c: any) => {
    const candidateId = c.candidateId || c.id;
    if (!candidateId) return;
    const confirmed = await confirm({
      title: 'Delete Resident?',
      description: `Remove ${c.fullName || 'this resident'} and release their assigned bed? This action cannot be undone.`,
      confirmText: 'Delete Resident',
      cancelText: 'Cancel',
      variant: 'danger'
    });
    if (!confirmed) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/Candidates/resident/${candidateId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        toast.success(`${c.fullName || 'Resident'} removed and bed released.`, 'Resident Deleted');
        fetchCandidates();
      } else {
        const parsed = await parseApiError(res, 'Failed to delete resident.');
        toast.error(parsed.message, 'Delete Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to delete resident right now.'), 'Network Error');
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

    setInitialEditStatus(normStatus);
    setEditForm({
      fullName: c.fullName || '',
      phoneNumber: c.phoneNumber || '',
      email: c.email || '',
      status: normStatus
    });
    setEditErrors({});
    setShowEditModal(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCandidateId) return;

    const errs: Record<string, string> = {};
    if (editForm.fullName.trim().length < 2) errs.fullName = 'Full name must be at least 2 characters.';
    if (editForm.phoneNumber.replace(/\D/g, '').length < 7) errs.phoneNumber = 'Please enter a valid phone number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email.trim())) errs.email = 'Please enter a valid email address.';
    setEditErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (editForm.status !== initialEditStatus && (editForm.status === 'Vacated' || editForm.status === 'Suspended')) {
      const isVacate = editForm.status === 'Vacated';
      const confirmed = await confirm({
        title: isVacate ? 'Vacate Resident & Free Bed?' : 'Suspend Resident Account?',
        description: isVacate
          ? `Marking ${editForm.fullName} as Vacated will check them out and release their assigned bed for new residents.`
          : `Marking ${editForm.fullName} as Suspended will temporarily deactivate their active stay access.`,
        confirmText: isVacate ? 'Vacate Resident' : 'Suspend Resident',
        cancelText: 'Keep Active',
        variant: isVacate ? 'danger' : 'warning'
      });
      if (!confirmed) return;
    }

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
        toast.success(`Updated details for ${editForm.fullName.trim()}.`, 'Resident Updated');
        setShowEditModal(false);
        fetchCandidates(selectedHostel);
      } else {
        const parsed = await parseApiError(res, 'Failed to update resident details.');
        if (Object.keys(parsed.fieldErrors).length > 0) {
          setEditErrors(parsed.fieldErrors);
        }
        toast.error(parsed.message, 'Update Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to update resident details right now.'), 'Network Error');
    } finally {
      setSavingEdit(false);
    }
  };

  const pendingRequests = onboardingRequests.filter(r => {
    const s = String(r.status ?? '').toLowerCase();
    return s === 'pending' || s === '0';
  });

  const openApproveModal = (req: any) => {
    setApprovingRequest(req);
    setApproveBedId('');
    setApproveMoveInDate(req.preferredMoveInDate ? req.preferredMoveInDate.split('T')[0] : new Date().toISOString().split('T')[0]);
    if (selectedHostel) loadFloors(selectedHostel);
  };

  const handleApproveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingRequest || !approveBedId) {
      toast.error('Please select an available bed before approving.', 'Bed Required');
      return;
    }
    setProcessingApproval(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/Onboarding/${approvingRequest.id}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ bedId: approveBedId, moveInDate: approveMoveInDate })
      });
      if (res.ok) {
        toast.success(`${approvingRequest.fullName} approved, bed assigned, and account activated!`, 'Resident Approved');
        setApprovingRequest(null);
        fetchCandidates(selectedHostel);
      } else {
        const parsed = await parseApiError(res, 'Failed to approve resident.');
        toast.error(parsed.message, 'Approval Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to approve request.'), 'Network Error');
    } finally {
      setProcessingApproval(false);
    }
  };

  const handleRejectRequest = async (req: any) => {
    const ok = await confirm({
      title: 'Reject Onboarding Request?',
      description: `Reject the application from ${req.fullName}? No account or bed will be created.`,
      confirmText: 'Reject Request',
      cancelText: 'Cancel',
      variant: 'danger'
    });
    if (!ok) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/Onboarding/${req.id}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ reason: 'Rejected by hostel admin' })
      });
      if (res.ok) {
        toast.info(`Application from ${req.fullName} rejected.`, 'Request Rejected');
        fetchCandidates(selectedHostel);
      } else {
        const parsed = await parseApiError(res, 'Failed to reject request.');
        toast.error(parsed.message, 'Reject Failed');
      }
    } catch (err: unknown) {
      toast.error(formatNetworkError(err, 'Unable to reject request.'), 'Network Error');
    }
  };

  const filteredCandidates = candidates.filter(c => {
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch = !query ||
      (c.fullName || '').toLowerCase().includes(query) ||
      (c.email || '').toLowerCase().includes(query) ||
      (c.phoneNumber || '').toLowerCase().includes(query) ||
      (c.aadharNumber || '').toLowerCase().includes(query);
    const matchesStatus = statusFilter === 'All' || (c.status || 'Active').toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="page-container">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: 5 }}>Residents</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage all candidate profiles, KYC verification, and stay details.</p>
        </div>
        <div className="page-header-actions">
          {hostels.length > 1 && (
            <select
              className="input-field"
              value={selectedHostel}
              onChange={e => fetchCandidates(e.target.value)}
              style={{ minWidth: 200 }}
            >
              {hostels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          )}
          <button className="btn btn-primary" onClick={handleOpenAdd} disabled={!selectedHostel}>
            <Plus size={18} /> Add New Resident
          </button>
        </div>
      </div>

      {/* Sub-tabs: Active Residents vs Pending QR Approvals */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setActiveSubTab('residents')}
          className={activeSubTab === 'residents' ? 'btn btn-primary' : 'btn btn-glass'}
          style={{ padding: '8px 16px', fontSize: '0.88rem' }}
        >
          Residents ({candidates.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('pending')}
          className={activeSubTab === 'pending' ? 'btn btn-primary' : 'btn btn-glass'}
          style={{ padding: '8px 16px', fontSize: '0.88rem', gap: 8 }}
        >
          <Clock size={15} /> Pending Approvals ({pendingRequests.length})
        </button>
      </div>

      {activeSubTab === 'pending' ? (
        <div className="glass-panel table-responsive" style={{ padding: 0, marginBottom: 24 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
              <tr>
                <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Applicant</th>
                <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Contact &amp; Guardian</th>
                <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Aadhar &amp; Terms</th>
                <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingRequests.length === 0 ? (
                <tr><td colSpan={4} style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>No pending QR onboarding requests.</td></tr>
              ) : (
                pendingRequests.map(req => (
                  <tr key={req.id} className="table-row-hover" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <ResidentAvatar fullName={req.fullName} photoUrl={req.photoUrl} size={42} />
                        <div>
                          <div style={{ fontWeight: 600 }}>{req.fullName}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{req.occupation} &bull; {req.gender}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                      <div>{req.email}</div>
                      <div>{req.phoneNumber}</div>
                      <div style={{ fontSize: '0.76rem', opacity: 0.85 }}>Guardian: {req.guardianName} ({req.guardianPhone})</div>
                      {(req.fatherName || req.fatherMobile) && (
                        <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>Father: {req.fatherName || '-'} ({req.fatherMobile || '-'})</div>
                      )}
                      {(req.motherName || req.motherMobile) && (
                        <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>Mother: {req.motherName || '-'} ({req.motherMobile || '-'})</div>
                      )}
                    </td>
                    <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      <div style={{ fontWeight: 500, color: '#e2e8f0' }}>{maskAadhar(req.aadharNumber)}</div>
                      <div style={{ fontSize: '0.76rem', color: '#10b981', marginTop: 4 }}>
                        <CheckCircle2 size={12} style={{ verticalAlign: 'middle' }} /> T&amp;C Accepted {new Date(req.termsAcceptedAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 8 }}>
                        <button type="button" className="btn btn-primary" style={{ padding: '7px 14px', fontSize: '0.82rem' }} onClick={() => openApproveModal(req)}>
                          Approve &amp; Assign Bed
                        </button>
                        <button type="button" className="btn btn-glass" style={{ padding: '7px 12px', fontSize: '0.82rem', color: '#f87171' }} onClick={() => handleRejectRequest(req)}>
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
      <>
      {/* Toolbar */}
      <div className="toolbar-row" style={{ marginBottom: 24 }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 220, maxWidth: 420 }}>
          <Search size={18} style={{ position: 'absolute', top: 12, left: 16, color: 'var(--text-secondary)' }} />
          <input
            type="text"
            className="input-field"
            placeholder="Search residents by name, email, phone, or Aadhar..."
            style={{ paddingLeft: 44 }}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Filter size={16} color="var(--text-secondary)" />
          <select
            className="input-field"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{ width: 160 }}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Vacated">Vacated</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>
      </div>

      {/* Data Table */}
      <div className="glass-panel table-responsive" style={{ padding: 0 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
            <tr>
              <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Resident</th>
              <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Contact & Guardian</th>
              <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Aadhar & KYC</th>
              <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Bed Details</th>
              <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Status</th>
              <th style={{ padding: '16px 24px', fontWeight: 500, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>Loading...</td></tr>
            ) : filteredCandidates.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>No residents found.</td></tr>
            ) : (
              filteredCandidates.map((c) => {
                const rowId = c.id || c.candidateId;
                const isMenuOpen = (openMenu?.resident?.id || openMenu?.resident?.candidateId) === rowId;
                return (
                <tr key={rowId} className="table-row-hover" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '16px 24px' }}>
                    <button
                      type="button"
                      onClick={() => setDetailResident(c)}
                      title="View resident details"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                        color: 'inherit',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <ResidentAvatar fullName={c.fullName} photoUrl={c.photoUrl} size={42} />
                      <div>
                        <div style={{ fontWeight: 600, color: '#fff', textDecoration: 'underline', textDecorationColor: 'rgba(165,180,252,0.4)', textUnderlineOffset: 3 }}>
                          {c.fullName || 'Unknown'}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{c.occupation || 'Resident'}</div>
                      </div>
                    </button>
                  </td>
                  <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}><Mail size={14} /> {c.email || 'N/A'}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: c.guardianName ? 4 : 0 }}><Phone size={14} /> {c.phoneNumber || 'N/A'}</div>
                    {c.guardianName && (
                      <div style={{ fontSize: '0.76rem', opacity: 0.8 }}>
                        Guardian: {c.guardianName} ({c.guardianPhone || 'N/A'})
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500, color: '#e2e8f0' }} title={c.aadharNumber || ''}>
                      <ShieldCheck size={14} color="#10b981" /> {maskAadhar(c.aadharNumber)}
                    </div>
                    <div style={{ fontSize: '0.76rem', marginTop: 4 }}>
                      {c.gender || 'N/A'}{c.dateOfBirth ? ` • DOB ${new Date(c.dateOfBirth).toLocaleDateString()}` : ''}
                    </div>
                    {(c.aadharFrontImageUrl || c.aadharBackImageUrl) && (
                      <button
                        type="button"
                        onClick={() => setKycResident(c)}
                        className="btn-glass"
                        style={{ marginTop: 6, padding: '3px 9px', fontSize: '0.72rem', borderRadius: 7, display: 'inline-flex', alignItems: 'center', gap: 5, color: '#a5b4fc' }}
                      >
                        <Eye size={12} /> View Aadhar ID
                      </button>
                    )}
                  </td>
                  <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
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
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        if (isMenuOpen) {
                          setOpenMenu(null);
                          return;
                        }
                        const rect = e.currentTarget.getBoundingClientRect();
                        const openUpward = window.innerHeight - rect.bottom < 160;
                        setOpenMenu({
                          resident: c,
                          top: openUpward ? rect.top - 6 : rect.bottom + 6,
                          right: window.innerWidth - rect.right,
                          openUpward
                        });
                      }}
                      className="btn btn-glass"
                      style={{
                        width: 34,
                        height: 34,
                        padding: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 8
                      }}
                      title="Resident Actions"
                      aria-label={`Actions for ${c.fullName || 'resident'}`}
                      aria-expanded={isMenuOpen}
                    >
                      <MoreVertical size={16} />
                    </button>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      </>
      )}

      {approvingRequest && (
        <div className="modal-overlay" style={{ zIndex: 210 }}>
          <div className="glass-panel animate-fade-in modal-card" style={{ maxWidth: 480, padding: 26 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Approve &amp; Assign Bed</h2>
              <button type="button" onClick={() => setApprovingRequest(null)} className="btn-glass" style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8 }}>
                <X size={16} />
              </button>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', marginBottom: 16 }}>
              Assign an available bed to <strong>{approvingRequest.fullName}</strong> to activate their account and generate their first fee invoice.
            </p>
            <form onSubmit={handleApproveRequest}>
              <div className="input-group">
                <label>Floor</label>
                <select
                  className="input-field"
                  value={selectedFloor}
                  onChange={e => {
                    setSelectedFloor(e.target.value);
                    loadRooms(e.target.value);
                    setApproveBedId('');
                  }}
                  required
                >
                  <option value="">Select Floor</option>
                  {floors.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label>Room</label>
                <select
                  className="input-field"
                  value={selectedRoom}
                  onChange={e => {
                    setSelectedRoom(e.target.value);
                    loadBeds(e.target.value);
                    setApproveBedId('');
                  }}
                  disabled={!selectedFloor}
                  required
                >
                  <option value="">Select Room</option>
                  {rooms.map(r => <option key={r.id} value={r.id}>Room {r.roomNumber} (₹{r.pricePerBed}/mo)</option>)}
                </select>
              </div>
              <div className="input-group">
                <label>Available Bed</label>
                <select
                  className="input-field"
                  value={approveBedId}
                  onChange={e => setApproveBedId(e.target.value)}
                  disabled={!selectedRoom}
                  required
                >
                  <option value="">Select Bed</option>
                  {beds.filter(b => b.status === 'Available' || b.status === 0).map(b => (
                    <option key={b.id} value={b.id}>Bed {b.bedNumber}</option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label>Move-In Date</label>
                <input type="date" className="input-field" value={approveMoveInDate} onChange={e => setApproveMoveInDate(e.target.value)} required />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <button type="button" className="btn btn-glass" style={{ flex: 1 }} onClick={() => setApprovingRequest(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={processingApproval}>
                  {processingApproval ? 'Approving...' : 'Approve & Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in modal-card-lg">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
              <div>
                <h2 style={{ fontSize: '1.45rem', marginBottom: 4 }}>Onboard New Resident</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>Capture resident identity, KYC, guardian contact, and bed allocation.</p>
              </div>
              <button type="button" onClick={() => setShowAddModal(false)} className="btn-glass" style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 10 }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddResident} noValidate>
              {/* Photo Upload Bar */}
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', padding: 16, borderRadius: 14, background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', marginBottom: 20 }}>
                {formData.photoUrl ? (
                  <img
                    src={formData.photoUrl}
                    alt="Resident preview"
                    style={{ width: 62, height: 62, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--accent-primary)', flexShrink: 0 }}
                  />
                ) : (
                  <div style={{ width: 62, height: 62, borderRadius: '50%', background: 'rgba(99, 102, 241, 0.12)', border: '1px dashed rgba(99, 102, 241, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a5b4fc', flexShrink: 0 }}>
                    <User size={24} />
                  </div>
                )}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>Resident Photo <span style={{ color: '#ef4444' }}>*</span></div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <label
                      htmlFor="resident-photo-upload"
                      className="btn-glass"
                      style={{ padding: '7px 14px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 9 }}
                    >
                      <Upload size={14} /> {formData.photoUrl ? 'Change Photo' : 'Upload Photo'}
                    </label>
                    <input id="resident-photo-upload" type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleImageUpload(e, 'photoUrl', 256)} />
                    <input
                      type="text"
                      className="input-field"
                      style={{ flex: 1, minWidth: 180, padding: '8px 12px', fontSize: '0.84rem' }}
                      placeholder="Or paste photo URL..."
                      value={formData.photoUrl.startsWith('data:') ? '' : formData.photoUrl}
                      onChange={e => {
                        setFormData({ ...formData, photoUrl: e.target.value });
                        if (addErrors.photoUrl) setAddErrors(prev => ({ ...prev, photoUrl: '' }));
                      }}
                    />
                    {formData.photoUrl && (
                      <button
                        type="button"
                        className="btn-glass"
                        style={{ padding: '7px 10px', fontSize: '0.78rem', color: '#f87171', borderRadius: 9 }}
                        onClick={() => setFormData(prev => ({ ...prev, photoUrl: '' }))}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <InlineError message={addErrors.photoUrl} />
                </div>
              </div>

              <div className="input-group">
                <label>Full Name</label>
                <input
                  type="text"
                  className={`input-field ${addErrors.fullName ? 'input-invalid' : ''}`}
                  placeholder="e.g. Aarav Sharma"
                  value={formData.fullName}
                  onChange={e => {
                    setFormData({ ...formData, fullName: e.target.value });
                    if (addErrors.fullName) setAddErrors(prev => ({ ...prev, fullName: '' }));
                  }}
                  required
                  minLength={2}
                />
                <InlineError message={addErrors.fullName} />
              </div>

              <div className="form-grid-2">
                <div className="input-group">
                  <label>Email</label>
                  <input
                    type="email"
                    className={`input-field ${addErrors.email ? 'input-invalid' : ''}`}
                    placeholder="resident@example.com"
                    value={formData.email}
                    onChange={e => {
                      setFormData({ ...formData, email: e.target.value });
                      if (addErrors.email) setAddErrors(prev => ({ ...prev, email: '' }));
                    }}
                    required
                  />
                  <InlineError message={addErrors.email} />
                </div>
                <div className="input-group">
                  <label>Phone Number</label>
                  <input
                    type="text"
                    className={`input-field ${addErrors.phoneNumber ? 'input-invalid' : ''}`}
                    placeholder="+91 9876543210"
                    value={formData.phoneNumber}
                    onChange={e => {
                      setFormData({ ...formData, phoneNumber: e.target.value });
                      if (addErrors.phoneNumber) setAddErrors(prev => ({ ...prev, phoneNumber: '' }));
                    }}
                    required
                    minLength={7}
                  />
                  <InlineError message={addErrors.phoneNumber} />
                </div>
                <div className="input-group">
                  <label>Temporary Password</label>
                  <input
                    type="password"
                    className={`input-field ${addErrors.password ? 'input-invalid' : ''}`}
                    placeholder="Minimum 8 characters"
                    value={formData.password}
                    onChange={e => {
                      setFormData({ ...formData, password: e.target.value });
                      if (addErrors.password) setAddErrors(prev => ({ ...prev, password: '' }));
                    }}
                    required
                    minLength={8}
                  />
                  <InlineError message={addErrors.password} />
                </div>
                <div className="input-group">
                  <label>Move In Date</label>
                  <input
                    type="date"
                    className={`input-field ${addErrors.moveInDate ? 'input-invalid' : ''}`}
                    value={formData.moveInDate}
                    onChange={e => {
                      setFormData({ ...formData, moveInDate: e.target.value });
                      if (addErrors.moveInDate) setAddErrors(prev => ({ ...prev, moveInDate: '' }));
                    }}
                    required
                  />
                  <InlineError message={addErrors.moveInDate} />
                </div>
              </div>

              <h3 style={{ fontSize: '0.96rem', marginTop: 10, marginBottom: 14, borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 8, color: '#cbd5e1' }}>KYC &amp; Guardian Details</h3>

              <div className="form-grid-3">
                <div className="input-group">
                  <label>Aadhar Number (12 Digits)</label>
                  <input
                    type="text"
                    className={`input-field ${addErrors.aadharNumber ? 'input-invalid' : ''}`}
                    placeholder="123456789012"
                    pattern="\d{12}"
                    maxLength={12}
                    value={formData.aadharNumber}
                    onChange={e => {
                      setFormData({ ...formData, aadharNumber: e.target.value.replace(/\D/g, '').slice(0, 12) });
                      if (addErrors.aadharNumber) setAddErrors(prev => ({ ...prev, aadharNumber: '' }));
                    }}
                    required
                  />
                  <InlineError message={addErrors.aadharNumber} />
                </div>
                <div className="input-group">
                  <label>Gender</label>
                  <select
                    className={`input-field ${addErrors.gender ? 'input-invalid' : ''}`}
                    value={formData.gender}
                    onChange={e => {
                      setFormData({ ...formData, gender: e.target.value });
                      if (addErrors.gender) setAddErrors(prev => ({ ...prev, gender: '' }));
                    }}
                    required
                  >
                    <option value="">Select Gender...</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                  <InlineError message={addErrors.gender} />
                </div>
                <div className="input-group">
                  <label>Date of Birth</label>
                  <input
                    type="date"
                    className={`input-field ${addErrors.dateOfBirth ? 'input-invalid' : ''}`}
                    value={formData.dateOfBirth}
                    onChange={e => {
                      setFormData({ ...formData, dateOfBirth: e.target.value });
                      if (addErrors.dateOfBirth) setAddErrors(prev => ({ ...prev, dateOfBirth: '' }));
                    }}
                    required
                  />
                  <InlineError message={addErrors.dateOfBirth} />
                </div>
                <div className="input-group">
                  <label>Occupation / College</label>
                  <input
                    type="text"
                    className={`input-field ${addErrors.occupation ? 'input-invalid' : ''}`}
                    placeholder="Student / Engineer"
                    value={formData.occupation}
                    onChange={e => {
                      setFormData({ ...formData, occupation: e.target.value });
                      if (addErrors.occupation) setAddErrors(prev => ({ ...prev, occupation: '' }));
                    }}
                    required
                    minLength={2}
                  />
                  <InlineError message={addErrors.occupation} />
                </div>
                <div className="input-group">
                  <label>Guardian Name</label>
                  <input
                    type="text"
                    className={`input-field ${addErrors.guardianName ? 'input-invalid' : ''}`}
                    placeholder="Parent / Guardian"
                    value={formData.guardianName}
                    onChange={e => {
                      setFormData({ ...formData, guardianName: e.target.value });
                      if (addErrors.guardianName) setAddErrors(prev => ({ ...prev, guardianName: '' }));
                    }}
                    required
                    minLength={2}
                  />
                  <InlineError message={addErrors.guardianName} />
                </div>
                <div className="input-group">
                  <label>Guardian Phone</label>
                  <input
                    type="text"
                    className={`input-field ${addErrors.guardianPhone ? 'input-invalid' : ''}`}
                    placeholder="Emergency phone"
                    value={formData.guardianPhone}
                    onChange={e => {
                      setFormData({ ...formData, guardianPhone: e.target.value });
                      if (addErrors.guardianPhone) setAddErrors(prev => ({ ...prev, guardianPhone: '' }));
                    }}
                    required
                    minLength={7}
                  />
                  <InlineError message={addErrors.guardianPhone} />
                </div>
                <div className="input-group">
                  <label>Father Name</label>
                  <input
                    type="text"
                    className={`input-field ${addErrors.fatherName ? 'input-invalid' : ''}`}
                    placeholder="Father full name"
                    value={formData.fatherName}
                    onChange={e => {
                      setFormData({ ...formData, fatherName: e.target.value });
                      if (addErrors.fatherName) setAddErrors(prev => ({ ...prev, fatherName: '' }));
                    }}
                    required
                    minLength={2}
                  />
                  <InlineError message={addErrors.fatherName} />
                </div>
                <div className="input-group">
                  <label>Father Mobile Number</label>
                  <input
                    type="text"
                    className={`input-field ${addErrors.fatherMobile ? 'input-invalid' : ''}`}
                    placeholder="Father mobile"
                    value={formData.fatherMobile}
                    onChange={e => {
                      setFormData({ ...formData, fatherMobile: e.target.value });
                      if (addErrors.fatherMobile) setAddErrors(prev => ({ ...prev, fatherMobile: '' }));
                    }}
                    required
                    minLength={7}
                  />
                  <InlineError message={addErrors.fatherMobile} />
                </div>
                <div className="input-group">
                  <label>Mother Name</label>
                  <input
                    type="text"
                    className={`input-field ${addErrors.motherName ? 'input-invalid' : ''}`}
                    placeholder="Mother full name"
                    value={formData.motherName}
                    onChange={e => {
                      setFormData({ ...formData, motherName: e.target.value });
                      if (addErrors.motherName) setAddErrors(prev => ({ ...prev, motherName: '' }));
                    }}
                    required
                    minLength={2}
                  />
                  <InlineError message={addErrors.motherName} />
                </div>
                <div className="input-group">
                  <label>Mother Mobile Number</label>
                  <input
                    type="text"
                    className={`input-field ${addErrors.motherMobile ? 'input-invalid' : ''}`}
                    placeholder="Mother mobile"
                    value={formData.motherMobile}
                    onChange={e => {
                      setFormData({ ...formData, motherMobile: e.target.value });
                      if (addErrors.motherMobile) setAddErrors(prev => ({ ...prev, motherMobile: '' }));
                    }}
                    required
                    minLength={7}
                  />
                  <InlineError message={addErrors.motherMobile} />
                </div>
              </div>

              <div className="input-group">
                <label>Permanent Address</label>
                <input
                  type="text"
                  className={`input-field ${addErrors.permanentAddress ? 'input-invalid' : ''}`}
                  placeholder="House No, Street, City, State, Pincode"
                  value={formData.permanentAddress}
                  onChange={e => {
                    setFormData({ ...formData, permanentAddress: e.target.value });
                    if (addErrors.permanentAddress) setAddErrors(prev => ({ ...prev, permanentAddress: '' }));
                  }}
                  required
                  minLength={5}
                />
                <InlineError message={addErrors.permanentAddress} />
              </div>

              <div className="form-grid-2" style={{ marginBottom: 18 }}>
                {/* Aadhar Front Upload */}
                <div style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: `1px solid ${addErrors.aadharFrontImageUrl ? 'rgba(239,68,68,0.6)' : 'rgba(255,255,255,0.08)'}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: '0.83rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <IdCard size={15} color="#a5b4fc" /> Aadhar Front Image *
                    </span>
                    {formData.aadharFrontImageUrl && (
                      <button
                        type="button"
                        className="btn-glass"
                        style={{ padding: '3px 8px', fontSize: '0.72rem', color: '#f87171', borderRadius: 7 }}
                        onClick={() => setFormData(prev => ({ ...prev, aadharFrontImageUrl: '' }))}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  {formData.aadharFrontImageUrl ? (
                    <img
                      src={formData.aadharFrontImageUrl}
                      alt="Aadhar front preview"
                      style={{ width: '100%', height: 112, objectFit: 'cover', borderRadius: 9, border: '1px solid rgba(255,255,255,0.12)', marginBottom: 8 }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: 96, borderRadius: 9, border: '1px dashed rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.78rem', marginBottom: 8 }}>
                      No front image selected
                    </div>
                  )}
                  <label
                    htmlFor="aadhar-front-upload"
                    className="btn-glass"
                    style={{ width: '100%', padding: '7px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 9 }}
                  >
                    <Upload size={14} /> {formData.aadharFrontImageUrl ? 'Replace Front' : 'Upload Front'}
                  </label>
                  <input id="aadhar-front-upload" type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleImageUpload(e, 'aadharFrontImageUrl', 640)} />
                  <InlineError message={addErrors.aadharFrontImageUrl} />
                </div>

                {/* Aadhar Back Upload */}
                <div style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: `1px solid ${addErrors.aadharBackImageUrl ? 'rgba(239,68,68,0.6)' : 'rgba(255,255,255,0.08)'}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: '0.83rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <IdCard size={15} color="#f472b6" /> Aadhar Back Image *
                    </span>
                    {formData.aadharBackImageUrl && (
                      <button
                        type="button"
                        className="btn-glass"
                        style={{ padding: '3px 8px', fontSize: '0.72rem', color: '#f87171', borderRadius: 7 }}
                        onClick={() => setFormData(prev => ({ ...prev, aadharBackImageUrl: '' }))}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  {formData.aadharBackImageUrl ? (
                    <img
                      src={formData.aadharBackImageUrl}
                      alt="Aadhar back preview"
                      style={{ width: '100%', height: 112, objectFit: 'cover', borderRadius: 9, border: '1px solid rgba(255,255,255,0.12)', marginBottom: 8 }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: 96, borderRadius: 9, border: '1px dashed rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.78rem', marginBottom: 8 }}>
                      No back image selected
                    </div>
                  )}
                  <label
                    htmlFor="aadhar-back-upload"
                    className="btn-glass"
                    style={{ width: '100%', padding: '7px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 9 }}
                  >
                    <Upload size={14} /> {formData.aadharBackImageUrl ? 'Replace Back' : 'Upload Back'}
                  </label>
                  <input id="aadhar-back-upload" type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleImageUpload(e, 'aadharBackImageUrl', 640)} />
                  <InlineError message={addErrors.aadharBackImageUrl} />
                </div>
              </div>

              <h3 style={{ fontSize: '0.96rem', marginTop: 10, marginBottom: 14, borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 8, color: '#cbd5e1' }}>Assign Bed</h3>

              <div className="form-grid-3">
                <div className="input-group">
                  <label>Floor</label>
                  <select className="input-field" value={selectedFloor} onChange={e => { setSelectedFloor(e.target.value); loadRooms(e.target.value); }} required>
                    <option value="">Select Floor...</option>
                    {floors.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>Room</label>
                  <select className="input-field" value={selectedRoom} onChange={e => { setSelectedRoom(e.target.value); loadBeds(e.target.value); }} required>
                    <option value="">Select Room...</option>
                    {rooms.map(r => <option key={r.id} value={r.id}>{r.roomNumber}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>Bed</label>
                  <select
                    className={`input-field ${addErrors.bedId ? 'input-invalid' : ''}`}
                    value={formData.bedId}
                    onChange={e => {
                      setFormData({ ...formData, bedId: e.target.value });
                      if (addErrors.bedId) setAddErrors(prev => ({ ...prev, bedId: '' }));
                    }}
                    required
                  >
                    <option value="">Select Bed...</option>
                    {beds.filter(b => b.status === 1 || b.status === 'Available').map(b => (
                      <option key={b.id} value={b.id}>{b.bedNumber} (Avail)</option>
                    ))}
                  </select>
                  <InlineError message={addErrors.bedId} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 22 }}>
                <button type="button" className="btn btn-glass" style={{ flex: 1 }} onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={savingAdd}>
                  {savingAdd ? 'Onboarding...' : 'Onboard Resident'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Aadhar & KYC Preview Modal */}
      {kycResident && (
        <div className="modal-overlay" style={{ zIndex: 110 }}>
          <div className="glass-panel animate-fade-in modal-card-lg">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h3 style={{ fontSize: '1.3rem', marginBottom: 4 }}>Resident KYC &amp; Aadhar Card</h3>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {kycResident.fullName} • Aadhar: {kycResident.aadharNumber || 'N/A'}
                </div>
              </div>
              <button type="button" onClick={() => setKycResident(null)} className="btn-glass" style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 10 }}>
                <X size={18} />
              </button>
            </div>

            <div className="form-grid-2" style={{ gap: 16, marginBottom: 18 }}>
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>Aadhar Front</div>
                {kycResident.aadharFrontImageUrl ? (
                  <img src={kycResident.aadharFrontImageUrl} alt="Aadhar front" style={{ width: '100%', maxHeight: 240, objectFit: 'contain', borderRadius: 8, background: 'rgba(0,0,0,0.3)' }} />
                ) : (
                  <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>Not uploaded</div>
                )}
              </div>
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>Aadhar Back</div>
                {kycResident.aadharBackImageUrl ? (
                  <img src={kycResident.aadharBackImageUrl} alt="Aadhar back" style={{ width: '100%', maxHeight: 240, objectFit: 'contain', borderRadius: 8, background: 'rgba(0,0,0,0.3)' }} />
                ) : (
                  <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>Not uploaded</div>
                )}
              </div>
            </div>

            <div style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <div><strong style={{ color: '#e2e8f0' }}>Address:</strong> {kycResident.permanentAddress || 'N/A'}</div>
              <div style={{ marginTop: 4 }}><strong style={{ color: '#e2e8f0' }}>Guardian:</strong> {kycResident.guardianName || 'N/A'} ({kycResident.guardianPhone || 'N/A'})</div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Resident Modal */}
      {showEditModal && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in modal-card">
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

            <form onSubmit={handleSaveEdit} noValidate>
              <div className="input-group" style={{ marginBottom: 16 }}>
                <label>Resident Full Name</label>
                <input
                  type="text"
                  className={`input-field ${editErrors.fullName ? 'input-invalid' : ''}`}
                  value={editForm.fullName}
                  onChange={e => {
                    setEditForm({ ...editForm, fullName: e.target.value });
                    if (editErrors.fullName) setEditErrors(prev => ({ ...prev, fullName: '' }));
                  }}
                  placeholder="e.g. John Doe"
                  required
                  minLength={2}
                />
                <InlineError message={editErrors.fullName} />
              </div>

              <div className="form-row" style={{ marginBottom: 16 }}>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Phone Number</label>
                  <input
                    type="text"
                    className={`input-field ${editErrors.phoneNumber ? 'input-invalid' : ''}`}
                    value={editForm.phoneNumber}
                    onChange={e => {
                      setEditForm({ ...editForm, phoneNumber: e.target.value });
                      if (editErrors.phoneNumber) setEditErrors(prev => ({ ...prev, phoneNumber: '' }));
                    }}
                    placeholder="e.g. +91 9876543210"
                    required
                  />
                  <InlineError message={editErrors.phoneNumber} />
                </div>

                <div className="input-group" style={{ flex: 1 }}>
                  <label>Email Address</label>
                  <input
                    type="email"
                    className={`input-field ${editErrors.email ? 'input-invalid' : ''}`}
                    value={editForm.email}
                    onChange={e => {
                      setEditForm({ ...editForm, email: e.target.value });
                      if (editErrors.email) setEditErrors(prev => ({ ...prev, email: '' }));
                    }}
                    placeholder="resident@example.com"
                    required
                  />
                  <InlineError message={editErrors.email} />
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

      {openMenu && (
        <div
          className="glass-panel animate-fade-in"
          onClick={e => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: openMenu.top,
            right: openMenu.right,
            transform: openMenu.openUpward ? 'translateY(-100%)' : 'none',
            minWidth: 175,
            padding: 6,
            borderRadius: 12,
            zIndex: 300,
            background: 'rgba(15, 23, 42, 0.98)',
            border: '1px solid rgba(255,255,255,0.14)',
            boxShadow: '0 16px 36px rgba(0,0,0,0.55)',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            textAlign: 'left'
          }}
        >
          <button
            type="button"
            onClick={() => {
              const target = openMenu.resident;
              setOpenMenu(null);
              setDetailResident(target);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              width: '100%',
              padding: '9px 11px',
              borderRadius: 8,
              border: 'none',
              background: 'transparent',
              color: '#e2e8f0',
              fontSize: '0.84rem',
              cursor: 'pointer',
              textAlign: 'left'
            }}
            className="table-row-hover"
          >
            <Eye size={14} color="#a5b4fc" /> View Details
          </button>
          <button
            type="button"
            onClick={() => {
              const target = openMenu.resident;
              setOpenMenu(null);
              openEditModal(target);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              width: '100%',
              padding: '9px 11px',
              borderRadius: 8,
              border: 'none',
              background: 'transparent',
              color: '#e2e8f0',
              fontSize: '0.84rem',
              cursor: 'pointer',
              textAlign: 'left'
            }}
            className="table-row-hover"
          >
            <Edit2 size={14} color="var(--accent-primary)" /> Edit Resident
          </button>
          <div style={{ height: 1, background: 'rgba(255,255,255,0.08)', margin: '4px 6px' }} />
          <button
            type="button"
            onClick={() => {
              const target = openMenu.resident;
              setOpenMenu(null);
              handleDeleteResident(target);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              width: '100%',
              padding: '9px 11px',
              borderRadius: 8,
              border: 'none',
              background: 'transparent',
              color: '#f87171',
              fontSize: '0.84rem',
              cursor: 'pointer',
              textAlign: 'left'
            }}
            className="table-row-hover"
          >
            <Trash2 size={14} /> Delete Resident
          </button>
        </div>
      )}

      <ResidentDetailModal
        candidateId={detailResident?.candidateId || detailResident?.id || null}
        initialResident={detailResident}
        onClose={() => setDetailResident(null)}
        onEdit={openEditModal}
        onDeleted={() => fetchCandidates()}
      />

    </div>
  );
}
