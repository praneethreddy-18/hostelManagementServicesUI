import { useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { QrCode, LogIn, Menu, X } from 'lucide-react';
import Logo from './components/Logo.tsx';
import HomePage from './pages/Home.tsx';
import RegisterPage from './pages/Register.tsx';
import LoginPage from './pages/Login.tsx';
import DashboardPage from './pages/Dashboard.tsx';

import ResidentPortalPage from './pages/ResidentPortal.tsx';
import PublicReceiptPage from './pages/PublicReceipt.tsx';
import PublicJoinPage from './pages/PublicJoin.tsx';
import { ToastProvider } from './components/ui/ToastProvider.tsx';
import { ConfirmProvider } from './components/ui/ConfirmDialog.tsx';

function Navigation() {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/resident') || location.pathname.startsWith('/receipt') || location.pathname.startsWith('/join')) {
    return null;
  }
  
  return (
    <nav style={{
      position: 'fixed',
      top: 0,
      width: '100%',
      zIndex: 50,
      padding: '16px 0',
      background: location.pathname === '/' && !mobileMenuOpen ? 'rgba(11, 17, 32, 0.45)' : 'rgba(15, 23, 42, 0.94)',
      backdropFilter: 'blur(12px)',
      borderBottom: location.pathname === '/' && !mobileMenuOpen ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(255, 255, 255, 0.1)',
      transition: 'all 0.3s ease'
    }}>
      <div className="app-nav-inner">
        <Link to="/" onClick={() => setMobileMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
          <Logo size={40} />
        </Link>
        
        <div className="app-nav-links">
          <Link to="/" style={{ color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.95rem' }} className="nav-link">Home</Link>
          <a href="/#features" style={{ color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.95rem' }} className="nav-link">Features</a>
          <a href="/#how-it-works" style={{ color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.95rem' }} className="nav-link">How It Works</a>
          <a href="/#pricing" style={{ color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.95rem' }} className="nav-link">Pricing</a>
          <Link to="/login" style={{ color: 'var(--text-secondary)', fontWeight: 500, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '5px' }} className="nav-link">
            <LogIn size={16} /> Sign In
          </Link>
          <Link to="/register" className="btn btn-primary animate-fade-in delay-200">
            <QrCode size={18} />
            Get Started
          </Link>
        </div>

        <button
          type="button"
          className="app-nav-mobile-btn"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileMenuOpen(prev => !prev)}
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="app-nav-drawer">
          <Link to="/" onClick={() => setMobileMenuOpen(false)} style={{ color: 'var(--text-primary)', fontWeight: 500, padding: '6px 0' }}>Home</Link>
          <a href="/#features" onClick={() => setMobileMenuOpen(false)} style={{ color: 'var(--text-secondary)', fontWeight: 500, padding: '6px 0' }}>Features</a>
          <a href="/#how-it-works" onClick={() => setMobileMenuOpen(false)} style={{ color: 'var(--text-secondary)', fontWeight: 500, padding: '6px 0' }}>How It Works</a>
          <a href="/#pricing" onClick={() => setMobileMenuOpen(false)} style={{ color: 'var(--text-secondary)', fontWeight: 500, padding: '6px 0' }}>Pricing</a>
          <div style={{ display: 'flex', gap: 10, paddingTop: 8 }}>
            <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="btn btn-glass" style={{ flex: 1 }}>
              <LogIn size={16} /> Sign In
            </Link>
            <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="btn btn-primary" style={{ flex: 1 }}>
              <QrCode size={16} /> Get Started
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <BrowserRouter>
          <Navigation />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin/dashboard" element={<DashboardPage />} />
            <Route path="/resident/portal" element={<ResidentPortalPage />} />
            <Route path="/receipt/:paymentId" element={<PublicReceiptPage />} />
            <Route path="/join/:hostelId" element={<PublicJoinPage />} />
          </Routes>
        </BrowserRouter>
      </ConfirmProvider>
    </ToastProvider>
  );
}

export default App;
