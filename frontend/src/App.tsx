import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { QrCode, LogIn } from 'lucide-react';
import Logo from './components/Logo.tsx';
import HomePage from './pages/Home.tsx';
import RegisterPage from './pages/Register.tsx';
import LoginPage from './pages/Login.tsx';
import DashboardPage from './pages/Dashboard.tsx';

import ResidentPortalPage from './pages/ResidentPortal.tsx';
import PublicReceiptPage from './pages/PublicReceipt.tsx';

function Navigation() {
  const location = useLocation();
  
  if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/resident') || location.pathname.startsWith('/receipt')) {
    return null;
  }
  
  return (
    <nav style={{
      position: 'fixed',
      top: 0,
      width: '100%',
      zIndex: 50,
      padding: '20px 0',
      background: location.pathname === '/' ? 'transparent' : 'rgba(15, 23, 42, 0.9)',
      backdropFilter: 'blur(12px)',
      borderBottom: location.pathname === '/' ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
      transition: 'all 0.3s ease'
    }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 24px' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
          <Logo size={42} />
        </Link>
        
        <div style={{ display: 'flex', gap: '26px', alignItems: 'center' }}>
          <Link to="/" style={{ color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.95rem' }} className="nav-link">Home</Link>
          <a href="#features" style={{ color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.95rem' }} className="nav-link">Features</a>
          <a href="#how-it-works" style={{ color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.95rem' }} className="nav-link">How It Works</a>
          <a href="#pricing" style={{ color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.95rem' }} className="nav-link">Pricing</a>
          <Link to="/login" style={{ color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '5px' }} className="nav-link">
            <LogIn size={16} /> Sign In
          </Link>
          <Link to="/register" className="btn btn-primary animate-fade-in delay-200">
            <QrCode size={18} />
            Get Started
          </Link>
        </div>
      </div>
    </nav>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Navigation />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/dashboard" element={<DashboardPage />} />
        <Route path="/resident/portal" element={<ResidentPortalPage />} />
        <Route path="/receipt/:paymentId" element={<PublicReceiptPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
