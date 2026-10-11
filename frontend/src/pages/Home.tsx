import { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowRight, 
  Building2, 
  BedDouble, 
  FileText, 
  ShieldCheck, 
  Sparkles, 
  CheckCircle2, 
  Users, 
  MessageSquare, 
  Smartphone, 
  Lock, 
  LogIn,
  Check,
  Zap,
  Crown
} from 'lucide-react';

export default function Home() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  const saasFeatures = [
    {
      icon: <Building2 size={26} color="var(--accent-primary)" />,
      title: 'Multi-Hostel & Branch Management',
      description: 'Manage multiple hostel buildings, license records, and branch locations from a centralized, unified cloud dashboard.'
    },
    {
      icon: <BedDouble size={26} color="#10b981" />,
      title: 'Smart Room & Bed Allocation',
      description: 'Dynamic floor plans and occupancy tracking. Allocated beds remain securely hidden until a resident vacates.'
    },
    {
      icon: <MessageSquare size={26} color="#25D366" />,
      title: 'WhatsApp Billing & Receipts',
      description: 'Distribute payment reminders and verified receipts with hostel branding directly to residents on WhatsApp.'
    },
    {
      icon: <FileText size={26} color="var(--accent-secondary)" />,
      title: 'Admin Amenities & Rules Engine',
      description: 'Admins author custom facilities and terms of stay, dynamically delivered to their verified residents.'
    },
    {
      icon: <Smartphone size={26} color="#38bdf8" />,
      title: 'Dedicated Resident Portal',
      description: 'Residents log in to access room details, official house rules, payment statuses, and downloadable rent receipts.'
    },
    {
      icon: <Lock size={26} color="#f59e0b" />,
      title: 'Strict Multi-Tenant Privacy',
      description: 'Complete data security. No hostel details are exposed publicly—every tenant and resident has private, authenticated access.'
    }
  ];

  const steps = [
    {
      step: '01',
      title: 'Register as Hostel Admin',
      description: 'Create your owner account, add your hostel name, license credentials, and address in minutes.'
    },
    {
      step: '02',
      title: 'Configure Inventory & Rules',
      description: 'Set up floors, rooms, beds, and author your property’s complimentary amenities and official house rules.'
    },
    {
      step: '03',
      title: 'Onboard Residents',
      description: 'Allocate beds with occupancy protection, track move-in dates, and securely generate resident credentials.'
    },
    {
      step: '04',
      title: 'Automate Rent & Receipts',
      description: 'Track dues, collect payments, and send branded payment receipts straight to residents via WhatsApp.'
    }
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Hero Section */}
      <section style={{
        position: 'relative',
        minHeight: '92vh',
        display: 'flex',
        alignItems: 'center',
        paddingTop: 120,
        paddingBottom: 80,
        overflow: 'hidden'
      }}>
        {/* Background Overlay */}
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundImage: 'url("/hero.png")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'brightness(0.3)',
          zIndex: -1
        }} />
        
        {/* Decorative Gradients */}
        <div style={{ position: 'absolute', top: '10%', left: '-8%', width: 550, height: 550, background: 'var(--accent-primary)', filter: 'blur(170px)', opacity: 0.35, borderRadius: '50%', zIndex: -1 }} />
        <div style={{ position: 'absolute', bottom: '-10%', right: '-5%', width: 650, height: 650, background: 'var(--accent-secondary)', filter: 'blur(230px)', opacity: 0.25, borderRadius: '50%', zIndex: -1 }} />

        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', width: '100%', zIndex: 1 }}>
          <div style={{ maxWidth: 760 }}>
            <div className="glass-panel animate-fade-in" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 16px', borderRadius: 100, marginBottom: 24 }}>
              <Sparkles size={16} color="#10b981" />
              <span style={{ fontSize: '0.85rem', fontWeight: 600, letterSpacing: 0.8, textTransform: 'uppercase' }}>
                Multi-Tenant Cloud SaaS Platform
              </span>
            </div>
            
            <h1 className="animate-fade-in delay-100" style={{ fontSize: '3.6rem', lineHeight: 1.15, marginBottom: 24, textShadow: '0 4px 20px rgba(0,0,0,0.5)', fontWeight: 800 }}>
              The Modern Operating System for <span className="text-gradient">Hostels & PGs</span>
            </h1>
            
            <p className="animate-fade-in delay-200" style={{ fontSize: '1.2rem', color: 'var(--text-secondary)', marginBottom: 36, maxWidth: 660, lineHeight: 1.65 }}>
              A complete cloud management solution designed for hostel owners and administrators. Seamlessly organize rooms & beds, automate WhatsApp billing, publish house rules, and empower residents with dedicated self-service portals.
            </p>
            
            <div className="animate-fade-in delay-300" style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
              <Link to="/register" className="btn btn-primary" style={{ padding: '14px 30px', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                Get Started as Admin
                <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn btn-glass" style={{ padding: '14px 28px', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <LogIn size={18} />
                Portal Login
              </Link>
            </div>

            {/* Metrics highlight */}
            <div className="animate-fade-in delay-400" style={{ display: 'flex', gap: 32, marginTop: 48, paddingTop: 24, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <div>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fff' }}>100% Cloud</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Multi-Tenant Architecture</div>
              </div>
              <div>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#10b981' }}>Instant Sync</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>WhatsApp Invoices</div>
              </div>
              <div>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--accent-primary)' }}>Secure Isolation</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Private Owner Data</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SaaS Feature Highlights */}
      <section id="features" style={{ padding: '100px 24px', background: 'rgba(255,255,255,0.01)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 60 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 14px', borderRadius: 100, background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', fontSize: '0.85rem', fontWeight: 600, marginBottom: 14 }}>
              ENTERPRISE CAPABILITIES
            </div>
            <h2 style={{ fontSize: '2.6rem', marginBottom: 14 }}>
              Everything You Need to <span className="text-gradient">Scale Your Hostels</span>
            </h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: 620, margin: '0 auto', fontSize: '1.05rem' }}>
              Built from the ground up to replace outdated spreadsheets and manual registers with intelligent automation.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24 }}>
            {saasFeatures.map((feat, index) => (
              <div 
                key={index}
                className="glass-panel"
                style={{
                  padding: 32,
                  borderRadius: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16,
                  transition: 'transform 0.2s ease, border-color 0.2s ease'
                }}
              >
                <div style={{
                  width: 54,
                  height: 54,
                  borderRadius: 14,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {feat.icon}
                </div>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: 8 }}>{feat.title}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6 }}>{feat.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" style={{ padding: '90px 24px', background: 'rgba(0,0,0,0.25)', borderTop: '1px solid rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 60 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 14px', borderRadius: 100, background: 'rgba(16,185,129,0.1)', color: '#10b981', fontSize: '0.85rem', fontWeight: 600, marginBottom: 14 }}>
              WORKFLOW SIMPLIFIED
            </div>
            <h2 style={{ fontSize: '2.5rem', marginBottom: 14 }}>
              How <span className="text-gradient">Hostelio</span> Operates
            </h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: 620, margin: '0 auto' }}>
              Four simple steps to digitize your hostel chain from onboarding to monthly collections.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 24 }}>
            {steps.map((st, i) => (
              <div 
                key={i} 
                className="glass-panel" 
                style={{ 
                  padding: 28, 
                  borderRadius: 14, 
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12
                }}
              >
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-primary)', opacity: 0.6 }}>
                  {st.step}
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 600 }}>{st.title}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.55 }}>
                  {st.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role-Based Portal Access Callout */}
      <section style={{ padding: '80px 24px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
          
          {/* Admin card */}
          <div className="glass-panel" style={{ padding: 36, borderRadius: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(99,102,241,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)', marginBottom: 18 }}>
                <Building2 size={24} />
              </div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 8 }}>For Hostel Owners & Admins</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6, marginBottom: 20 }}>
                Gain 360-degree control over all your properties. Add buildings, manage floor layouts, author amenities and house rules, track revenue, and dispatch receipts.
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0', display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10b981" /> Real-time occupancy analytics</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10b981" /> Dedicated Facilities & Rules authoring</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10b981" /> Automated WhatsApp rent alerts</li>
              </ul>
            </div>
            <Link to="/register" className="btn btn-primary" style={{ padding: '12px 20px', textAlign: 'center', justifyContent: 'center' }}>
              Register as Owner
            </Link>
          </div>

          {/* Resident card */}
          <div className="glass-panel" style={{ padding: 36, borderRadius: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(16,185,129,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981', marginBottom: 18 }}>
                <Users size={24} />
              </div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 8 }}>For Hostel Residents</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6, marginBottom: 20 }}>
                Onboarded by your hostel? Log in to your private portal to view your assigned room, check complimentary amenities, review official hostel terms, and download receipts.
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0', display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10b981" /> View your specific hostel’s rules & amenities</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10b981" /> Track rent dues and pay online</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={16} color="#10b981" /> Download verified payment receipts</li>
              </ul>
            </div>
            <Link to="/login" className="btn btn-glass" style={{ padding: '12px 20px', textAlign: 'center', justifyContent: 'center' }}>
              Resident Sign In
            </Link>
          </div>

        </div>
      </section>

      {/* SaaS Pricing Plans Section */}
      <section id="pricing" style={{ padding: '100px 24px', background: 'rgba(255,255,255,0.01)', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 14px', borderRadius: 100, background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)', fontSize: '0.85rem', fontWeight: 600, marginBottom: 14 }}>
              TRANSPARENT SAAS PRICING
            </div>
            <h2 style={{ fontSize: '2.7rem', marginBottom: 14 }}>
              Plans That Pay for <span className="text-gradient">Themselves</span>
            </h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: 620, margin: '0 auto', fontSize: '1.05rem', lineHeight: 1.6 }}>
              Prevent lost rents, save 15+ hours weekly on manual registers, and impress residents with digital receipts. Cancel anytime.
            </p>

            {/* Monthly / Annual Toggle */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, marginTop: 32, background: 'rgba(255,255,255,0.03)', padding: '6px 10px', borderRadius: 100, border: '1px solid rgba(255,255,255,0.08)' }}>
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                style={{
                  background: billingCycle === 'monthly' ? 'var(--gradient-primary)' : 'transparent',
                  color: billingCycle === 'monthly' ? '#fff' : 'var(--text-secondary)',
                  border: 'none',
                  padding: '8px 20px',
                  borderRadius: 100,
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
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
                  padding: '8px 20px',
                  borderRadius: 100,
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  transition: 'all 0.2s'
                }}
              >
                <span>Annual Billing</span>
                <span style={{ background: '#10b981', color: '#fff', fontSize: '0.72rem', padding: '2px 8px', borderRadius: 100, fontWeight: 700 }}>
                  SAVE 20%
                </span>
              </button>
            </div>
          </div>

          {/* Pricing Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 28, alignItems: 'stretch' }}>
            
            {/* Starter Plan */}
            <div className="glass-panel" style={{ padding: 36, borderRadius: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: 700 }}>Starter</h3>
                  <span style={{ fontSize: '0.8rem', padding: '4px 10px', borderRadius: 100, background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
                    Single PG / Hostel
                  </span>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', minHeight: 40, marginBottom: 20 }}>
                  Ideal for independent hostel owners getting started with digital room & rent management.
                </p>

                <div style={{ marginBottom: 28 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontSize: '2.6rem', fontWeight: 800 }}>
                      ₹{billingCycle === 'annual' ? '799' : '999'}
                    </span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>/ month</span>
                  </div>
                  {billingCycle === 'annual' && (
                    <div style={{ fontSize: '0.78rem', color: '#10b981', marginTop: 4 }}>Billed annually (₹9,588 / yr)</div>
                  )}
                </div>

                <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 20, marginBottom: 28 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 14 }}>
                    Includes:
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.9rem' }}>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> 1 Hostel Branch</li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> Up to 35 Beds capacity</li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> Bed & Room Floor Manager</li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> Dynamic Facilities & Terms Engine</li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> Monthly Rent Tracker & Dues</li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> Basic WhatsApp Notifications</li>
                  </ul>
                </div>
              </div>

              <Link to="/register" className="btn btn-glass" style={{ width: '100%', textAlign: 'center', justifyContent: 'center', padding: '12px' }}>
                Start Starter Plan
              </Link>
            </div>

            {/* Growth / Pro Plan (Featured) */}
            <div className="glass-panel" style={{ 
              padding: 36, 
              borderRadius: 20, 
              display: 'flex', 
              flexDirection: 'column', 
              justifyContent: 'space-between',
              position: 'relative',
              border: '2px solid var(--accent-primary)',
              background: 'linear-gradient(180deg, rgba(99,102,241,0.08) 0%, rgba(15,23,42,0.8) 100%)',
              boxShadow: '0 20px 40px rgba(99,102,241,0.15)'
            }}>
              <div style={{ position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)', background: 'var(--gradient-primary)', color: '#fff', padding: '4px 16px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700, letterSpacing: 0.5 }}>
                MOST POPULAR FOR GROWING PGS
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, marginTop: 4 }}>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Zap size={18} color="#f59e0b" /> Growth Pro
                  </h3>
                  <span style={{ fontSize: '0.8rem', padding: '4px 10px', borderRadius: 100, background: 'rgba(99,102,241,0.2)', color: 'var(--accent-primary)', fontWeight: 600 }}>
                    Up to 3 Hostels
                  </span>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', minHeight: 40, marginBottom: 20 }}>
                  For expanding hostels that want automated collections, WhatsApp receipts, and resident satisfaction.
                </p>

                <div style={{ marginBottom: 28 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontSize: '2.6rem', fontWeight: 800 }}>
                      ₹{billingCycle === 'annual' ? '1,999' : '2,499'}
                    </span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>/ month</span>
                  </div>
                  {billingCycle === 'annual' && (
                    <div style={{ fontSize: '0.78rem', color: '#10b981', marginTop: 4 }}>Billed annually (₹23,988 / yr - Save ₹6,000)</div>
                  )}
                </div>

                <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 20, marginBottom: 28 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 14 }}>
                    Everything in Starter, plus:
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.9rem' }}>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> <strong>Up to 3 Hostel Branches</strong></li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> <strong>Up to 150 Beds capacity</strong></li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> <strong>Dedicated Resident Portals</strong></li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> <strong>Automated WhatsApp Billing & PDF Receipts</strong></li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> <strong>Maintenance & Complaints Ticketing</strong></li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> Priority WhatsApp & Call Support</li>
                  </ul>
                </div>
              </div>

              <Link to="/register" className="btn btn-primary" style={{ width: '100%', textAlign: 'center', justifyContent: 'center', padding: '12px' }}>
                Start Growth Pro Plan
              </Link>
            </div>

            {/* Enterprise Chain Plan */}
            <div className="glass-panel" style={{ padding: 36, borderRadius: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Crown size={18} color="#eab308" /> Enterprise Chain
                  </h3>
                  <span style={{ fontSize: '0.8rem', padding: '4px 10px', borderRadius: 100, background: 'rgba(234,179,8,0.1)', color: '#eab308', fontWeight: 600 }}>
                    Unlimited
                  </span>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', minHeight: 40, marginBottom: 20 }}>
                  For large hostel chains and multi-building co-living operators requiring total automation.
                </p>

                <div style={{ marginBottom: 28 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontSize: '2.6rem', fontWeight: 800 }}>
                      ₹{billingCycle === 'annual' ? '3,999' : '4,999'}
                    </span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>/ month</span>
                  </div>
                  {billingCycle === 'annual' && (
                    <div style={{ fontSize: '0.78rem', color: '#10b981', marginTop: 4 }}>Billed annually (₹47,988 / yr)</div>
                  )}
                </div>

                <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 20, marginBottom: 28 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 14 }}>
                    Everything in Growth, plus:
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.9rem' }}>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> <strong>Unlimited Hostels & Buildings</strong></li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> <strong>Unlimited Beds Capacity</strong></li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> Food / Mess Daily Attendance Tracking</li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> Hostel Operating Expense & Net Profit P&L</li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> Custom Hostel Branding on Receipts</li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Check size={16} color="#10b981" /> Dedicated Account Manager</li>
                  </ul>
                </div>
              </div>

              <Link to="/register" className="btn btn-glass" style={{ width: '100%', textAlign: 'center', justifyContent: 'center', padding: '12px' }}>
                Contact for Enterprise
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section style={{ padding: '60px 24px 100px' }}>
        <div className="glass-panel" style={{ maxWidth: 1000, margin: '0 auto', padding: '50px 40px', borderRadius: 20, textAlign: 'center', background: 'radial-gradient(circle at center, rgba(99,102,241,0.15) 0%, rgba(15,23,42,0.6) 100%)' }}>
          <h2 style={{ fontSize: '2.4rem', marginBottom: 14 }}>Ready to Transform Your Hostel Business?</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: 540, margin: '0 auto 30px', fontSize: '1.05rem' }}>
            Join modern hostel operators running their daily operations effortlessly with Hostelio SaaS.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap' }}>
            <Link to="/register" className="btn btn-primary" style={{ padding: '14px 32px' }}>
              Get Started Now
            </Link>
            <Link to="/login" className="btn btn-glass" style={{ padding: '14px 28px' }}>
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: '36px 24px', borderTop: '1px solid rgba(255,255,255,0.06)', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} color="var(--accent-primary)" />
            <span style={{ fontWeight: 600, color: '#fff' }}>Hostelio SaaS Platform</span>
            <span>• Cloud Property Management</span>
          </div>
          <div>
            © {new Date().getFullYear()} Hostelio Technologies. All rights reserved.
          </div>
        </div>
      </footer>

    </div>
  );
}
