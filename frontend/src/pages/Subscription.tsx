import { API_BASE_URL } from '../config/api';
import { useEffect, useState } from 'react';
import { 
  Zap, 
  Crown, 
  Check, 
  Building2, 
  BedDouble, 
  CheckCircle2, 
  Clock, 
  ShieldCheck,
  X
} from 'lucide-react';

export default function Subscription() {
  const [stats, setStats] = useState<any>({
    totalHostels: 1,
    totalBeds: 24,
    totalCandidates: 8
  });
  
  // Current Active Subscription plan state
  const [currentPlan, setCurrentPlan] = useState<'starter' | 'growth' | 'enterprise'>('growth');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedPlanToUpgrade, setSelectedPlanToUpgrade] = useState<'starter' | 'growth' | 'enterprise'>('growth');
  const [upgradeSuccess, setUpgradeSuccess] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API_BASE_URL}/api/Dashboard/stats`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (data) setStats(data);
      })
      .catch(err => console.error(err));
  }, []);

  const planConfigs = {
    starter: {
      name: 'Starter Plan',
      price: billingCycle === 'annual' ? 799 : 999,
      maxHostels: 1,
      maxBeds: 35,
      features: [
        '1 Hostel Property',
        'Up to 35 Beds Capacity',
        'Bed & Room Floor Manager',
        'Facilities & Terms Engine',
        'Monthly Rent Tracker'
      ]
    },
    growth: {
      name: 'Growth Pro Plan',
      price: billingCycle === 'annual' ? 1999 : 2499,
      maxHostels: 3,
      maxBeds: 150,
      features: [
        'Up to 3 Hostel Branches',
        'Up to 150 Beds Capacity',
        'Dedicated Resident Portals',
        'Automated WhatsApp Invoices & PDF Receipts',
        'Maintenance & Complaints Ticketing',
        'Priority Customer Support'
      ]
    },
    enterprise: {
      name: 'Enterprise Chain',
      price: billingCycle === 'annual' ? 3999 : 4999,
      maxHostels: 999,
      maxBeds: 9999,
      features: [
        'Unlimited Hostel Branches',
        'Unlimited Beds Capacity',
        'Daily Food/Mess Attendance Tracking',
        'Operating Expense & Profit Tracker',
        'Custom Hostel Branding',
        'Dedicated Account Manager'
      ]
    }
  };

  const activeConfig = planConfigs[currentPlan];

  // Usage percentages
  const hostelsUsed = stats.totalHostels || 1;
  const hostelsMax = activeConfig.maxHostels === 999 ? 'Unlimited' : activeConfig.maxHostels;
  const hostelPercent = activeConfig.maxHostels === 999 ? 10 : Math.min(100, Math.round((hostelsUsed / activeConfig.maxHostels) * 100));

  const bedsUsed = stats.totalBeds || 0;
  const bedsMax = activeConfig.maxBeds === 9999 ? 'Unlimited' : activeConfig.maxBeds;
  const bedPercent = activeConfig.maxBeds === 9999 ? 15 : Math.min(100, Math.round((bedsUsed / activeConfig.maxBeds) * 100));

  const handleConfirmUpgrade = () => {
    setCurrentPlan(selectedPlanToUpgrade);
    setUpgradeSuccess(true);
    setTimeout(() => {
      setUpgradeSuccess(false);
      setShowUpgradeModal(false);
    }, 1800);
  };

  return (
    <div style={{ padding: '40px 60px' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 36 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600, marginBottom: 10 }}>
            SAAS ACCOUNT & BILLING
          </div>
          <h1 style={{ fontSize: '2rem', marginBottom: 6 }}>Subscription & Plan Management</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Monitor your hostel quotas, live bed usage meters, and manage your Hostelio subscription.
          </p>
        </div>

        <button 
          className="btn btn-primary" 
          onClick={() => setShowUpgradeModal(true)}
          style={{ padding: '12px 24px', display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <Zap size={18} /> Upgrade Plan
        </button>
      </div>

      {/* Current Active Plan Overview Card */}
      <div className="glass-panel" style={{ padding: 32, borderRadius: 20, marginBottom: 36, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, right: 0, width: 300, height: 300, background: 'var(--accent-primary)', filter: 'blur(130px)', opacity: 0.15, borderRadius: '50%', pointerEvents: 'none' }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20, marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Crown size={28} color="#fff" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{activeConfig.name}</h2>
                <span style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', padding: '3px 10px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600 }}>
                  Active Subscription
                </span>
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 4 }}>
                Renews automatically on <strong>November 11, 2026</strong> • Billed {billingCycle}
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ display: 'inline-flex', gap: 6, marginBottom: 8, background: 'rgba(255,255,255,0.05)', padding: 4, borderRadius: 100 }}>
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                style={{
                  background: billingCycle === 'monthly' ? 'var(--gradient-primary)' : 'transparent',
                  color: billingCycle === 'monthly' ? '#fff' : 'var(--text-secondary)',
                  border: 'none',
                  padding: '4px 12px',
                  borderRadius: 100,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                style={{
                  background: billingCycle === 'annual' ? 'var(--gradient-primary)' : 'transparent',
                  color: billingCycle === 'annual' ? '#fff' : 'var(--text-secondary)',
                  border: 'none',
                  padding: '4px 12px',
                  borderRadius: 100,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Annual (-20%)
              </button>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>₹{activeConfig.price}<span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>/mo</span></div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Includes all core PG modules</div>
          </div>
        </div>

        {/* Live Resource Meters */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 24 }}>
          
          {/* Hostel Meter */}
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: 20, borderRadius: 14, border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={16} color="var(--accent-primary)" /> Hostels / Branches Quota
              </span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                {hostelsUsed} / {hostelsMax}
              </span>
            </div>
            <div style={{ width: '100%', height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 100, overflow: 'hidden' }}>
              <div style={{ width: `${hostelPercent}%`, height: '100%', background: 'var(--gradient-primary)', borderRadius: 100, transition: 'width 0.4s' }} />
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 8 }}>
              {activeConfig.maxHostels === 999 ? 'Unlimited properties enabled' : `${activeConfig.maxHostels - hostelsUsed} hostel slot(s) remaining`}
            </div>
          </div>

          {/* Beds Meter */}
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: 20, borderRadius: 14, border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <BedDouble size={16} color="#10b981" /> Total Bed Capacity Quota
              </span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                {bedsUsed} / {bedsMax}
              </span>
            </div>
            <div style={{ width: '100%', height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 100, overflow: 'hidden' }}>
              <div style={{ width: `${bedPercent}%`, height: '100%', background: '#10b981', borderRadius: 100, transition: 'width 0.4s' }} />
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 8 }}>
              {activeConfig.maxBeds === 9999 ? 'Unlimited capacity enabled' : `${activeConfig.maxBeds - bedsUsed} bed slot(s) available`}
            </div>
          </div>

          {/* WhatsApp / Messaging quota */}
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: 20, borderRadius: 14, border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Zap size={16} color="#25D366" /> WhatsApp Invoices Sent
              </span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                48 / 500
              </span>
            </div>
            <div style={{ width: '100%', height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 100, overflow: 'hidden' }}>
              <div style={{ width: '10%', height: '100%', background: '#25D366', borderRadius: 100 }} />
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 8 }}>
              Resets on the 1st of every month
            </div>
          </div>

        </div>
      </div>

      {/* Plan Comparison & Upgrade Cards */}
      <div style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 8 }}>Available Hostelio Subscription Tiers</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
          Select a higher tier to add more properties, expand bed capacity, or unlock complaint ticketing & mess attendance.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
        
        {/* Starter Plan */}
        <div className="glass-panel" style={{ padding: 28, borderRadius: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: currentPlan === 'starter' ? '2px solid var(--accent-primary)' : '1px solid rgba(255,255,255,0.08)' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h4 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Starter</h4>
              {currentPlan === 'starter' && (
                <span style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', padding: '2px 8px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700 }}>
                  CURRENT PLAN
                </span>
              )}
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: 16 }}>
              ₹999 <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>/ month</span>
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0', display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> 1 Hostel Branch</li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> Up to 35 Beds capacity</li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> Bed & Room Floor Manager</li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> Dynamic Facilities & Terms Engine</li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> Monthly Rent Tracker</li>
            </ul>
          </div>

          <button 
            disabled={currentPlan === 'starter'}
            onClick={() => { setSelectedPlanToUpgrade('starter'); setShowUpgradeModal(true); }}
            className={currentPlan === 'starter' ? 'btn-glass' : 'btn btn-primary'}
            style={{ width: '100%', justifyContent: 'center', padding: '10px' }}
          >
            {currentPlan === 'starter' ? 'Current Active Tier' : 'Switch to Starter'}
          </button>
        </div>

        {/* Growth Pro Plan */}
        <div className="glass-panel" style={{ padding: 28, borderRadius: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: currentPlan === 'growth' ? '2px solid var(--accent-primary)' : '1px solid rgba(255,255,255,0.08)' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h4 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Zap size={18} color="#f59e0b" /> Growth Pro
              </h4>
              {currentPlan === 'growth' && (
                <span style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', padding: '2px 8px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700 }}>
                  CURRENT PLAN
                </span>
              )}
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: 16 }}>
              ₹2,499 <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>/ month</span>
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0', display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> <strong>Up to 3 Hostel Branches</strong></li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> <strong>Up to 150 Beds capacity</strong></li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> Dedicated Resident Portals</li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> Automated WhatsApp Invoices & PDF Receipts</li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> Maintenance & Complaint Ticketing</li>
            </ul>
          </div>

          <button 
            disabled={currentPlan === 'growth'}
            onClick={() => { setSelectedPlanToUpgrade('growth'); setShowUpgradeModal(true); }}
            className={currentPlan === 'growth' ? 'btn-glass' : 'btn btn-primary'}
            style={{ width: '100%', justifyContent: 'center', padding: '10px' }}
          >
            {currentPlan === 'growth' ? 'Current Active Tier' : 'Upgrade to Growth Pro'}
          </button>
        </div>

        {/* Enterprise Chain Plan */}
        <div className="glass-panel" style={{ padding: 28, borderRadius: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: currentPlan === 'enterprise' ? '2px solid var(--accent-primary)' : '1px solid rgba(255,255,255,0.08)' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h4 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Crown size={18} color="#eab308" /> Enterprise Chain
              </h4>
              {currentPlan === 'enterprise' && (
                <span style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', padding: '2px 8px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700 }}>
                  CURRENT PLAN
                </span>
              )}
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: 16 }}>
              ₹4,999 <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>/ month</span>
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0', display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> <strong>Unlimited Hostels & Buildings</strong></li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> <strong>Unlimited Beds Capacity</strong></li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> Daily Food/Mess Attendance System</li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> Operating Expense & Profit Tracker</li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="#10b981" /> Dedicated Account Manager</li>
            </ul>
          </div>

          <button 
            disabled={currentPlan === 'enterprise'}
            onClick={() => { setSelectedPlanToUpgrade('enterprise'); setShowUpgradeModal(true); }}
            className={currentPlan === 'enterprise' ? 'btn-glass' : 'btn btn-primary'}
            style={{ width: '100%', justifyContent: 'center', padding: '10px' }}
          >
            {currentPlan === 'enterprise' ? 'Current Active Tier' : 'Upgrade to Enterprise'}
          </button>
        </div>

      </div>

      {/* Upgrade / Checkout Modal */}
      {showUpgradeModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel animate-fade-in" style={{ width: 540, padding: 36, borderRadius: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShieldCheck size={22} color="#fff" />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Confirm Subscription Change</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Hostelio B2B SaaS Cloud</div>
                </div>
              </div>
              <button onClick={() => setShowUpgradeModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {upgradeSuccess ? (
              <div style={{ padding: '36px 20px', textAlign: 'center' }}>
                <CheckCircle2 size={54} color="#10b981" style={{ margin: '0 auto 16px' }} />
                <h4 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: 8 }}>Subscription Updated!</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Your Hostelio account has been successfully upgraded to the <strong>{planConfigs[selectedPlanToUpgrade].name}</strong>.
                </p>
              </div>
            ) : (
              <div>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: 20, borderRadius: 14, marginBottom: 20, border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Selected Tier:</span>
                    <strong style={{ fontSize: '0.95rem' }}>{planConfigs[selectedPlanToUpgrade].name}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Billing Frequency:</span>
                    <span>Monthly Recurring</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 10, marginTop: 10 }}>
                    <span style={{ fontWeight: 600 }}>Amount Due Today:</span>
                    <strong style={{ fontSize: '1.2rem', color: '#10b981' }}>₹{planConfigs[selectedPlanToUpgrade].price}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, background: 'rgba(99,102,241,0.1)', borderRadius: 10, marginBottom: 24, fontSize: '0.8rem', color: 'var(--accent-primary)' }}>
                  <Clock size={16} /> Instant activation. Your new quotas for hostels and beds will reflect immediately.
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <button type="button" className="btn btn-glass" style={{ flex: 1 }} onClick={() => setShowUpgradeModal(false)}>
                    Cancel
                  </button>
                  <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleConfirmUpgrade}>
                    Confirm & Activate
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
