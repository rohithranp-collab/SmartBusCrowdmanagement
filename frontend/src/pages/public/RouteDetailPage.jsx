import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { publicApi } from '../../services/api.js';
import { useApi } from '../../hooks/useApi.js';
import { LoadingSpinner, ErrorState } from '../../components/common/StatusStates.jsx';
import { ArrowLeft, MapPin } from 'lucide-react';

function RouteDetailPage() {
  const { routeId } = useParams();
  const { data: route, loading, error } = useApi(() => publicApi.getRoute(routeId), [routeId]);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} />;
  if (!route) return <ErrorState message="Route not found" />;

  return (
    <div>
      <Link to="/routes" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginBottom: 'var(--space-lg)', color: 'var(--color-secondary)', fontSize: 'var(--text-sm)' }}>
        <ArrowLeft size={16} /> Back to routes
      </Link>

      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-xs)' }}>
        {route.name}
      </h1>
      <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--space-lg)', fontSize: 'var(--text-sm)' }}>
        Route #{route.route_number}
        {route.description && ` — ${route.description}`}
      </p>

      <div className="card">
        <h2 className="card-title">Stops on this route</h2>
        {route.stops?.length === 0 ? (
          <p style={{ color: 'var(--color-text-muted)' }}>No stops assigned to this route.</p>
        ) : (
          <div>
            {route.stops?.map((rs, idx) => (
              <div key={idx} style={{
                display: 'flex', alignItems: 'center', gap: 'var(--space-md)',
                padding: 'var(--space-md) 0',
                borderBottom: idx < route.stops.length - 1 ? '1px solid var(--color-border)' : 'none',
              }}>
                <div style={{
                  width: 32, height: 32,
                  borderRadius: '50%',
                  background: 'var(--color-primary)',
                  color: 'white',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 'var(--text-sm)', fontWeight: 700, flexShrink: 0,
                }}>
                  {rs.stop_order}
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>
                    <MapPin size={14} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                    {rs.stop?.name || 'Unknown Stop'}
                  </div>
                  {rs.stop?.latitude && rs.stop?.longitude && (
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                      {rs.stop.latitude.toFixed(4)}, {rs.stop.longitude.toFixed(4)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default RouteDetailPage;
