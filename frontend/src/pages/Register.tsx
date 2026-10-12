import { API_BASE_URL } from '../config/api';
import { useState } from 'react';
import { User, Mail, Phone, Lock, Scan, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Register() {
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      setStep(2);
      return;
    }

    setError('');
    setLoading(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/Auth/register-admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, phoneNumber, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to register');
      }

      alert('Admin registered successfully! You can now log in.');
      navigate('/login');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '120px 24px 60px',
      position: 'relative'
    }}>
      {/* Background elements */}
      <div style={{ position: 'fixed', top: '-10%', right: '-5%', width: 600, height: 600, background: 'var(--accent-primary)', filter: 'blur(200px)', opacity: 0.15, borderRadius: '50%', zIndex: -1 }} />
      <div style={{ position: 'fixed', bottom: '-10%', left: '-5%', width: 500, height: 500, background: 'var(--accent-secondary)', filter: 'blur(150px)', opacity: 0.15, borderRadius: '50%', zIndex: -1 }} />

      <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: 1000, display: 'flex', overflow: 'hidden', borderRadius: 24 }}>
        
        {/* Left Side - Info */}
        <div style={{ flex: 1, padding: 60, background: 'rgba(255,255,255,0.02)', borderRight: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-primary)', borderRadius: 100, marginBottom: 30, fontWeight: 600 }}>
              <Scan size={18} />
              <span>Admin Onboarding</span>
            </div>
            <h2 style={{ fontSize: '2.5rem', marginBottom: 20 }}>Welcome to <br/>Hostel<span className="text-gradient">io</span></h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', lineHeight: 1.7 }}>
              Create an Admin account to manage hostels, assign beds, and oversee resident workflows.
            </p>
          </div>
          
          <div style={{ display: 'flex', gap: 20, marginTop: 40 }}>
            <div style={{ flex: 1, height: 4, background: step >= 1 ? 'var(--gradient-primary)' : 'rgba(255,255,255,0.1)', borderRadius: 4, transition: 'var(--transition-smooth)' }} />
            <div style={{ flex: 1, height: 4, background: step >= 2 ? 'var(--gradient-primary)' : 'rgba(255,255,255,0.1)', borderRadius: 4, transition: 'var(--transition-smooth)' }} />
          </div>
        </div>

        {/* Right Side - Form */}
        <div style={{ flex: 1, padding: 60 }}>
          <h3 style={{ fontSize: '1.5rem', marginBottom: 30 }}>{step === 1 ? 'Personal Information' : 'Security Details'}</h3>
          
          {error && (
            <div style={{ padding: 16, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: 12, marginBottom: 24, border: '1px solid rgba(239, 68, 68, 0.2)', fontSize: '0.9rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleRegister}>
            
            {step === 1 ? (
              <div className="animate-fade-in">
                <div className="input-group">
                  <label>Full Name</label>
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', top: 14, left: 16, color: 'var(--text-secondary)' }}><User size={20} /></div>
                    <input type="text" className="input-field" placeholder="John Doe" style={{ paddingLeft: 48 }} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                  </div>
                </div>
                
                <div className="input-group">
                  <label>Phone Number</label>
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', top: 14, left: 16, color: 'var(--text-secondary)' }}><Phone size={20} /></div>
                    <input type="tel" className="input-field" placeholder="+1 (555) 000-0000" style={{ paddingLeft: 48 }} value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} required />
                  </div>
                </div>
              </div>
            ) : (
              <div className="animate-fade-in">
                <div className="input-group">
                  <label>Email Address</label>
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', top: 14, left: 16, color: 'var(--text-secondary)' }}><Mail size={20} /></div>
                    <input type="email" className="input-field" placeholder="admin@hostelio.com" style={{ paddingLeft: 48 }} value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </div>
                </div>
                
                <div className="input-group">
                  <label>Password</label>
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', top: 14, left: 16, color: 'var(--text-secondary)' }}><Lock size={20} /></div>
                    <input type="password" className="input-field" placeholder="••••••••" style={{ paddingLeft: 48 }} value={password} onChange={(e) => setPassword(e.target.value)} required />
                  </div>
                </div>
              </div>
            )}

            <div style={{ marginTop: 40, display: 'flex', justifyContent: step === 2 ? 'space-between' : 'flex-end' }}>
              {step === 2 && (
                <button type="button" className="btn btn-glass" onClick={() => setStep(1)}>Back</button>
              )}
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {step === 1 ? 'Continue' : (loading ? 'Registering...' : 'Create Admin')}
                {step === 1 && <ChevronRight size={20} />}
              </button>
            </div>
            
          </form>
        </div>
      </div>
    </div>
  );
}
