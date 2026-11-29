import React from 'react';
import { adminApi } from '../../services/api.js';
import { useApi } from '../../hooks/useApi.js';
import { LoadingSpinner, ErrorState } from '../../components/common/StatusStates.jsx';
import { getCrowdInfo } from '../../utils/helpers.js';
import { Bus, Map, MapPin, Cpu, AlertTriangle, Activity, Radio } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const CROWD_COLORS = {
  LOW: '#38a169',
  MODERATE: '#d69e2e',
  HIGH: '#dd6b20',
  VERY_HIGH: '#e53e3e',
  OVER_CAPACITY: '#9b2c2c',
  UNKNOWN: '#a0aec0',
};

function DashboardPage() {
  const { data: overview, loading, error, refetch } = useApi(() => adminApi.getOverview());
  const { data: snapshots, error: snapshotError, refetch: refetchSnapshots } = useApi(() => adminApi.getSnapshots());
  const { data: alerts, loading: alertsLoading, error: alertsError, refetch: refetchAlerts } = useApi(() => adminApi.getAlerts({ is_acknowledged: false, page_size: 5 }));

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!overview) return null;

  // Stat cards
  const stats = [
    { label: 'Total Buses', value: overview.total_buses, icon: Bus, color: '#3182ce' },
    { label: 'Active Buses', value: overview.active_buses, icon: Bus, color: '#38a169' },
    { label: 'Routes', value: overview.total_routes, icon: Map, color: '#d69e2e' },
    { label: 'Stops', value: overview.total_stops, icon: MapPin, color: '#805ad5' },
    { label: 'Gateways', value: overview.total_gateways, icon: Radio, color: '#2b6cb0' },
    { label: 'Sensors', value: overview.total_sensors, icon: Cpu, color: '#319795' },
    { label: 'Total Events', value: overview.total_events, icon: Activity, color: '#4a5568' },
    { label: 'Open Alerts', value: overview.unacknowledged_alerts, icon: AlertTriangle, color: overview.unacknowledged_alerts > 0 ? '#e53e3e' : '#38a169' },
  ];

  // Pie chart data
  const crowdData = Object.entries(overview.crowd_distribution || {})
    .filter(([, v]) => v > 0)
    .map(([level, count]) => ({ name: getCrowdInfo(level).label, value: count, color: CROWD_COLORS[level] || '#aaa' }));

  return (
    <div>
      {/* Stats Grid */}
      <div className="grid-4" style={{ marginBottom: 'var(--space-xl)' }}>
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
            <div style={{
              width: 48, height: 48, borderRadius: 'var(--radius-md)',
              background: `${color}15`, color,
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <Icon size={24} />
            </div>
            <div>
              <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--color-primary)' }}>{value}</div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {overview.total_buses === 0 && <div className="alert alert-info">No buses have been registered yet. Add a bus to get started.</div>}
      {snapshotError && <div className="alert alert-danger">Could not load occupancy data. <button className="btn btn-secondary btn-sm" onClick={refetchSnapshots}>Retry</button></div>}
      {alertsError && <div className="alert alert-danger">Could not load alerts. <button className="btn btn-secondary btn-sm" onClick={refetchAlerts}>Retry</button></div>}

      <div className="grid-2" style={{ marginBottom: 'var(--space-xl)' }}>
        {/* Crowd Distribution */}
        <div className="card">
          <h3 className="card-title">Crowd Distribution</h3>
          {crowdData.length === 0 ? (
            <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: 'var(--space-xl)' }}>
              No occupancy data available
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={crowdData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, value }) => `${name}: ${value}`}>
                  {crowdData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Recent Alerts */}
        <div className="card">
          <h3 className="card-title">Unacknowledged Alerts</h3>
          {alertsLoading ? <p style={{ color: 'var(--color-text-muted)' }}>Loading alerts…</p> : !alerts?.items?.length ? (
            <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: 'var(--space-xl)' }}>
              No pending alerts ✓
            </p>
          ) : (
            <div>
              {alerts.items.map((alert) => (
                <div key={alert.id} style={{
                  padding: 'var(--space-sm) 0',
                  borderBottom: '1px solid var(--color-border)',
                  display: 'flex', alignItems: 'center', gap: 'var(--space-sm)',
                }}>
                  <AlertTriangle size={16} style={{
                    color: alert.severity === 'critical' ? 'var(--color-danger)' : alert.severity === 'high' ? '#dd6b20' : 'var(--color-warning)',
                  }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>{alert.title}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                      {new Date(alert.created_at).toLocaleString()} • {alert.severity}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bus Occupancy Table */}
      {snapshots && snapshots.length > 0 && (
        <div className="card">
          <h3 className="card-title">Current Bus Occupancy</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Bus</th>
                  <th>Occupancy</th>
                  <th>Capacity</th>
                  <th>Percentage</th>
                  <th>Level</th>
                  <th>Data Quality</th>
                </tr>
              </thead>
              <tbody>
                {snapshots.map((s) => {
                  const crowd = getCrowdInfo(s.crowd_level);
                  return (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 600 }}>{s.bus_id.substring(0, 15)}</td>
                      <td>{s.data_quality === 'UNAVAILABLE' ? 'No data' : s.current_occupancy}</td>
                      <td>{s.capacity}</td>
                      <td>{s.data_quality === 'UNAVAILABLE' ? '—' : `${s.occupancy_percentage.toFixed(1)}%`}</td>
                      <td>{s.data_quality === 'UNAVAILABLE' ? '—' : <span className={`badge ${crowd.className}`}>{crowd.label}</span>}</td>
                      <td><span className={`badge badge-${s.data_quality.toLowerCase()}`}>{s.data_quality}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
