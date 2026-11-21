import React from 'react';
import { Link } from 'react-router-dom';
import { Bus, Map, Shield, BarChart3, Activity } from 'lucide-react';
import { publicApi } from '../../services/api.js';
import { useApi } from '../../hooks/useApi.js';
import OccupancyDisplay from '../../components/common/OccupancyDisplay.jsx';
import { LoadingSpinner, ErrorState } from '../../components/common/StatusStates.jsx';
import { getCrowdInfo } from '../../utils/helpers.js';

function HomePage() {
  const { data: occupancy, loading, error } = useApi(() => publicApi.getOccupancy());

  return (
    <div>
      {/* Hero */}
      <section style={{
        background: 'linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary-light) 100%)',
        color: 'white',
        padding: 'var(--space-2xl) var(--space-xl)',
        borderRadius: 'var(--radius-lg)',
        marginBottom: 'var(--space-xl)',
        textAlign: 'center',
      }}>
        <h1 style={{ fontSize: 'var(--text-3xl)', fontWeight: 700, marginBottom: 'var(--space-sm)' }}>
          Smart Bus Crowd Management
        </h1>
        <p style={{ fontSize: 'var(--text-lg)', opacity: 0.9, maxWidth: '700px', margin: '0 auto var(--space-lg)' }}>
          View estimated bus occupancy from sensor-based passenger counting.
          Plan your journey with real-time crowd information.
        </p>
        <Link to="/buses" className="btn" style={{
          background: 'white', color: 'var(--color-primary)', fontWeight: 700,
          padding: '0.75rem 2rem', fontSize: 'var(--text-base)',
        }}>
          View Bus Occupancy →
        </Link>
      </section>

      {/* Info Notice */}
      <div className="alert alert-info" style={{ marginBottom: 'var(--space-lg)' }}>
        <strong>About this data:</strong> Occupancy figures are estimates based on sensor-reported
        entry and exit events. Actual passenger counts may vary due to sensor limitations, calibration,
        and operational conditions. This is a prototype system — not official transit information.
      </div>

      {/* Features */}
      <div className="grid-3" style={{ marginBottom: 'var(--space-xl)' }}>
        {[
          { icon: Activity, title: 'Live Occupancy', desc: 'See estimated crowd levels updated from sensor events.' },
          { icon: Map, title: 'Route Information', desc: 'Browse bus routes and stops in the demo network.' },
          { icon: Shield, title: 'Privacy Focused', desc: 'No cameras or personal devices tracked. Only anonymous counts.' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>
            <Icon size={36} style={{ color: 'var(--color-primary)', marginBottom: 'var(--space-sm)' }} />
            <h3 style={{ marginBottom: 'var(--space-sm)', color: 'var(--color-primary)' }}>{title}</h3>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)' }}>{desc}</p>
          </div>
        ))}
      </div>

      {/* Live Occupancy Preview */}
      <section>
        <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-md)' }}>
          Current Bus Occupancy
        </h2>

        {loading && <LoadingSpinner message="Fetching occupancy data..." />}
        {error && <ErrorState message={error} />}

        {!loading && !error && occupancy && (
          <div className="grid-2">
            {occupancy.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)' }}>No occupancy data available yet.</p>
            ) : (
              occupancy.slice(0, 6).map((occ) => (
                <Link key={occ.bus_id} to={`/buses/${occ.bus_id}`} style={{ textDecoration: 'none' }}>
                  <div className="card" style={{ cursor: 'pointer' }}>
                    <div style={{ marginBottom: 'var(--space-sm)' }}>
                      <strong style={{ color: 'var(--color-primary)' }}>
                        {occ.bus_display_name || occ.bus_registration}
                      </strong>
                    </div>
                    <OccupancyDisplay occupancy={occ} />
                  </div>
                </Link>
              ))
            )}
          </div>
        )}

        {!loading && occupancy && occupancy.length > 6 && (
          <div style={{ textAlign: 'center', marginTop: 'var(--space-lg)' }}>
            <Link to="/buses" className="btn btn-primary">View All Buses</Link>
          </div>
        )}
      </section>

      {/* Legend */}
      <section style={{ marginTop: 'var(--space-xl)' }}>
        <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, marginBottom: 'var(--space-md)', color: 'var(--color-primary)' }}>
          Crowd Level Guide
        </h3>
        <div style={{ display: 'flex', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
          {['LOW', 'MODERATE', 'HIGH', 'VERY_HIGH', 'OVER_CAPACITY'].map((level) => {
            const info = getCrowdInfo(level);
            return (
              <div key={level} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
                <span className={`badge ${info.className}`}>{info.label}</span>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                  {level === 'LOW' && '0–40%'}
                  {level === 'MODERATE' && '41–70%'}
                  {level === 'HIGH' && '71–90%'}
                  {level === 'VERY_HIGH' && '91–100%'}
                  {level === 'OVER_CAPACITY' && '>100%'}
                </span>
              </div>
            );
          })}
        </div>
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 'var(--space-sm)' }}>
          These are prototype classification thresholds, not official transport standards.
        </p>
      </section>
    </div>
  );
}

export default HomePage;
