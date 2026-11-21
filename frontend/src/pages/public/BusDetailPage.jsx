import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { publicApi } from '../../services/api.js';
import { useAutoRefresh } from '../../hooks/useApi.js';
import OccupancyDisplay from '../../components/common/OccupancyDisplay.jsx';
import { LoadingSpinner, ErrorState } from '../../components/common/StatusStates.jsx';
import { ArrowLeft } from 'lucide-react';

function BusDetailPage() {
  const { busId } = useParams();

  const { data: bus, loading: busLoading, error: busError } = useAutoRefresh(
    () => publicApi.getBus(busId), 60000, [busId]
  );
  const { data: occupancy, loading: occLoading } = useAutoRefresh(
    () => publicApi.getBusOccupancy(busId), 15000, [busId]
  );

  if (busLoading) return <LoadingSpinner />;
  if (busError) return <ErrorState message={busError} />;
  if (!bus) return <ErrorState message="Bus not found" />;

  return (
    <div>
      <Link to="/buses" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginBottom: 'var(--space-lg)', color: 'var(--color-secondary)', fontSize: 'var(--text-sm)' }}>
        <ArrowLeft size={16} /> Back to buses
      </Link>

      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-xs)' }}>
        {bus.display_name || bus.registration_number}
      </h1>
      <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--space-lg)', fontSize: 'var(--text-sm)' }}>
        Registration: {bus.registration_number}
        {bus.fleet_number && ` • Fleet: ${bus.fleet_number}`}
        {bus.vehicle_type && ` • Type: ${bus.vehicle_type}`}
      </p>

      <div className="grid-2">
        {/* Occupancy */}
        <div>
          <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--color-primary)', marginBottom: 'var(--space-md)' }}>
            Current Occupancy
          </h2>
          {occLoading && !occupancy ? (
            <LoadingSpinner message="Loading occupancy..." />
          ) : (
            <OccupancyDisplay occupancy={occupancy} />
          )}
          <div className="alert alert-info" style={{ marginTop: 'var(--space-md)' }}>
            Occupancy is an estimate based on reported sensor events. Actual passenger count may differ.
            Data refreshes automatically every 15 seconds.
          </div>
        </div>

        {/* Bus Details */}
        <div className="card">
          <h3 className="card-title">Bus Details</h3>
          <table style={{ width: '100%', fontSize: 'var(--text-sm)' }}>
            <tbody>
              {[
                ['Registration', bus.registration_number],
                ['Fleet Number', bus.fleet_number || '—'],
                ['Display Name', bus.display_name || '—'],
                ['Vehicle Type', bus.vehicle_type || 'Standard'],
                ['Capacity', `${bus.capacity} passengers`],
                ['Status', bus.is_active ? 'Active' : 'Inactive'],
              ].map(([label, value]) => (
                <tr key={label}>
                  <td style={{ padding: '0.5rem 0', fontWeight: 600, color: 'var(--color-text-secondary)', width: '40%' }}>{label}</td>
                  <td style={{ padding: '0.5rem 0' }}>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default BusDetailPage;
