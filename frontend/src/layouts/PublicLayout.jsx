import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Bus, Map, Info, LayoutDashboard, LocateFixed, TrendingUp } from 'lucide-react';

function PublicLayout() {
  const location = useLocation();

  const navLinks = [
    { to: '/', label: 'Home', icon: LayoutDashboard },
    { to: '/buses', label: 'Buses', icon: Bus },
    { to: '/routes', label: 'Routes', icon: Map },
    { to: '/live-map', label: 'Live Map', icon: LocateFixed },
    { to: '/predictions', label: 'Predictions', icon: TrendingUp },
    { to: '/about', label: 'About', icon: Info },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{
        background: 'var(--color-primary)',
        color: 'var(--color-text-inverse)',
        height: 'var(--header-height)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 var(--space-lg)',
        boxShadow: 'var(--shadow-md)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', color: 'white', textDecoration: 'none' }}>
            <Bus size={28} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 'var(--text-lg)', lineHeight: 1.2 }}>Smart Bus</div>
              <div style={{ fontSize: 'var(--text-xs)', opacity: 0.8 }}>Crowd Management</div>
            </div>
          </Link>

          <nav style={{ display: 'flex', gap: 'var(--space-xs)' }}>
            {navLinks.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.3rem',
                  padding: '0.5rem 0.75rem',
                  color: 'white',
                  textDecoration: 'none',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 'var(--text-sm)',
                  fontWeight: location.pathname === to ? 700 : 400,
                  backgroundColor: location.pathname === to ? 'rgba(255,255,255,0.15)' : 'transparent',
                }}
              >
                <Icon size={16} />
                <span className="nav-label">{label}</span>
              </Link>
            ))}
            <Link
              to="/admin/login"
              style={{
                padding: '0.5rem 0.75rem',
                color: 'white',
                textDecoration: 'none',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--text-sm)',
                border: '1px solid rgba(255,255,255,0.3)',
                marginLeft: 'var(--space-sm)',
              }}
            >
              Admin
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ flex: 1, padding: 'var(--space-xl) 0' }}>
        <div className="container">
          <Outlet />
        </div>
      </main>

      {/* Footer */}
      <footer style={{
        background: 'var(--color-primary-dark)',
        color: 'rgba(255,255,255,0.7)',
        padding: 'var(--space-lg) 0',
        fontSize: 'var(--text-xs)',
        textAlign: 'center',
      }}>
        <div className="container">
          <p>Smart Bus Crowd Management System</p>
          <p style={{ marginTop: 'var(--space-xs)', opacity: 0.6 }}>
            Occupancy data shown is an estimate based on sensor events. Not official transit information.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default PublicLayout;
