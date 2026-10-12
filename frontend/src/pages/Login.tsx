import { API_BASE_URL } from '../config/api';
import { useState } from 'react';
import { Mail, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/Auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to login');
      }

      localStorage.setItem('token', data.accessToken);
      localStorage.setItem('userRole', data.role);
      
      // Redirect based on role
      if (data.role === 'Admin' || data.role === 'SuperAdmin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/resident/portal');
      }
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
      <div style={{ position: 'fixed', top: '-10%', left: '-5%', width: 500, height: 500, background: 'var(--accent-primary)', filter: 'blur(200px)', opacity: 0.15, borderRadius: '50%', zIndex: -1 }} />
      <div style={{ position: 'fixed', bottom: '-10%', right: '-5%', width: 600, height: 600, background: 'var(--accent-secondary)', filter: 'blur(150px)', opacity: 0.15, borderRadius: '50%', zIndex: -1 }} />

      <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: 450, padding: 50, borderRadius: 24 }}>
        
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
            <Logo size={52} subtitle="Management Portal" />
          </div>
          <h2 style={{ fontSize: '2rem', marginBottom: 8 }}>Welcome Back</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Sign in to access your administrative portal</p>
        </div>

        {error && (
          <div style={{ padding: 16, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: 12, marginBottom: 24, border: '1px solid rgba(239, 68, 68, 0.2)', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div className="input-group">
            <label>Email Address</label>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', top: 14, left: 16, color: 'var(--text-secondary)' }}><Mail size={20} /></div>
              <input 
                type="email" 
                className="input-field" 
                placeholder="admin@hostelio.com" 
                style={{ paddingLeft: 48 }} 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
              />
            </div>
          </div>
          
          <div className="input-group" style={{ marginBottom: 30 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <label>Password</label>
            </div>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', top: 14, left: 16, color: 'var(--text-secondary)' }}><Lock size={20} /></div>
              <input 
                type="password" 
                className="input-field" 
                placeholder="••••••••" 
                style={{ paddingLeft: 48 }} 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '16px', fontSize: '1.1rem' }} disabled={loading}>
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
