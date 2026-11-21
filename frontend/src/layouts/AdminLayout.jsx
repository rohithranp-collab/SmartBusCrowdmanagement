import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import {
  LayoutDashboard, Bus, Map, MapPin, Cpu, Activity, Link2,
  AlertTriangle, BarChart3, LogOut, Menu, X,
} from 'lucide-react';

function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/buses', label: 'Buses', icon: Bus },
    { to: '/admin/routes', label: 'Routes', icon: Map },
    { to: '/admin/assignments', label: 'Bus-route assignments', icon: Link2 },
    { to: '/admin/stops', label: 'Stops', icon: MapPin },
    { to: '/admin/sensors', label: 'Sensors & Gateways', icon: Cpu },
    { to: '/admin/events', label: 'Occupancy Events', icon: Activity },
    { to: '/admin/alerts', label: 'Alerts', icon: AlertTriangle },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside style={{
        width: sidebarOpen ? 'var(--sidebar-width)' : '60px',
        background: 'var(--color-bg-sidebar)',
        color: 'var(--color-text-inverse)',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.2s',
        overflow: 'hidden',
        flexShrink: 0,
      }}>
        {/* Sidebar Header */}
        <div style={{
          padding: 'var(--space-md)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          minHeight: 'var(--header-height)',
        }}>
          {sidebarOpen && (
            <div>
              <div style={{ fontWeight: 700, fontSize: 'var(--text-base)' }}>Admin Panel</div>
              <div style={{ fontSize: 'var(--text-xs)', opacity: 0.6 }}>Smart Bus</div>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '4px' }}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Nav Items */}
        <nav style={{ flex: 1, padding: 'var(--space-sm)' }}>
          {navItems.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                style={{
                  display: 'flex', alignItems: 'center', gap: 'var(--space-sm)',
                  padding: '0.625rem 0.75rem',
                  color: 'white',
                  textDecoration: 'none',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 'var(--text-sm)',
                  backgroundColor: active ? 'rgba(255,255,255,0.15)' : 'transparent',
                  fontWeight: active ? 600 : 400,
                  marginBottom: '2px',
                  whiteSpace: 'nowrap',
                }}
                title={label}
              >
                <Icon size={18} />
                {sidebarOpen && <span>{label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User / Logout */}
        <div style={{
          padding: 'var(--space-md)',
          borderTop: '1px solid rgba(255,255,255,0.1)',
        }}>
          {sidebarOpen && user && (
            <div style={{ fontSize: 'var(--text-xs)', marginBottom: 'var(--space-sm)', opacity: 0.7 }}>
              {user.display_name}
            </div>
          )}
          <button
            onClick={handleLogout}
            style={{
              display: 'flex', alignItems: 'center', gap: 'var(--space-sm)',
              width: '100%',
              padding: '0.5rem 0.75rem',
              background: 'rgba(255,255,255,0.1)',
              color: 'white',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              fontSize: 'var(--text-sm)',
            }}
          >
            <LogOut size={16} />
            {sidebarOpen && <span>Logout</span>}
          </button>
          {sidebarOpen && (
            <Link to="/" style={{ display: 'block', marginTop: 'var(--space-sm)', fontSize: 'var(--text-xs)', color: 'rgba(255,255,255,0.5)', textDecoration: 'none' }}>
              ← Back to public site
            </Link>
          )}
        </div>
      </aside>

      {/* Main Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'auto' }}>
        {/* Top bar */}
        <header style={{
          height: 'var(--header-height)',
          background: 'var(--color-bg-white)',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 var(--space-lg)',
          boxShadow: 'var(--shadow-sm)',
        }}>
          <h1 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--color-primary)' }}>
            {navItems.find(n => n.to === location.pathname)?.label || 'Admin'}
          </h1>
        </header>

        {/* Content */}
        <main style={{ flex: 1, padding: 'var(--space-lg)', background: 'var(--color-bg)' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
