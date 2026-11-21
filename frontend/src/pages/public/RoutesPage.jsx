import React from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../../services/api.js';
import { useApi } from '../../hooks/useApi.js';
import { LoadingSpinner, EmptyState, ErrorState } from '../../components/common/StatusStates.jsx';
import { Map } from 'lucide-react';

function RoutesPage() {
  const { data, loading, error, refetch } = useApi(() => publicApi.getRoutes({ page_size: 50 }));

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div>
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-md)' }}>
        Bus Routes
      </h1>
      <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--space-lg)', fontSize: 'var(--text-sm)' }}>
        Browse available bus routes. All data shown is demo/prototype data.
      </p>

      {data?.items?.length === 0 ? (
        <EmptyState title="No routes" message="No routes are currently available." />
      ) : (
        <div className="grid-2">
          {data?.items?.map((route) => (
            <Link key={route.id} to={`/routes/${route.id}`} style={{ textDecoration: 'none' }}>
              <div className="card" style={{ cursor: 'pointer' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', marginBottom: 'var(--space-sm)' }}>
                  <Map size={20} style={{ color: 'var(--color-primary)' }} />
                  <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--color-primary)' }}>
                    {route.name}
                  </h3>
                </div>
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-xs)' }}>
                  Route #{route.route_number}
                </p>
                {route.description && (
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
                    {route.description}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default RoutesPage;
