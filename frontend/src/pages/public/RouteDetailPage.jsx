import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin } from 'lucide-react';
import { publicApi } from '../../services/api.js';
import { useApi } from '../../hooks/useApi.js';
import { LoadingSpinner, EmptyState, ErrorState } from '../../components/common/StatusStates.jsx';

function RouteShapePreview({ routeId, shapeId, stops }) {
  const { data, loading, error } = useApi(
    () => publicApi.getTransitRouteShape(routeId, shapeId),
    [routeId, shapeId]
  );

  if (loading) return <LoadingSpinner message="Loading feed route geometry..." />;
  if (error || !data?.points?.length) {
    return <p style={{ color: 'var(--color-text-muted)' }}>Route geometry is unavailable from the feed.</p>;
  }

  const validPoints = data.points.filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude));
  const validStops = stops.filter((stop) => Number.isFinite(stop.latitude) && Number.isFinite(stop.longitude));
  const allCoordinates = [...validPoints, ...validStops];
  if (validPoints.length < 2 || allCoordinates.length < 2) {
    return <p style={{ color: 'var(--color-text-muted)' }}>The feed does not contain enough geometry points to draw this shape.</p>;
  }

  const centerLatitude = allCoordinates.reduce((sum, point) => sum + point.latitude, 0) / allCoordinates.length;
  const longitudeScale = Math.cos((centerLatitude * Math.PI) / 180);
  const projectedPoints = validPoints.map((point) => ({
    ...point,
    x: point.longitude * longitudeScale,
    y: point.latitude,
  }));
  const projectedStops = validStops.map((stop) => ({
    ...stop,
    x: stop.longitude * longitudeScale,
    y: stop.latitude,
  }));
  const minX = Math.min(...allCoordinates.map((point) => point.longitude * longitudeScale));
  const maxX = Math.max(...allCoordinates.map((point) => point.longitude * longitudeScale));
  const minY = Math.min(...allCoordinates.map((point) => point.latitude));
  const maxY = Math.max(...allCoordinates.map((point) => point.latitude));
  const width = 720;
  const height = 320;
  const padding = 20;
  const spanX = maxX - minX || 0.000001;
  const spanY = maxY - minY || 0.000001;
  const scale = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY);
  const renderedWidth = spanX * scale;
  const renderedHeight = spanY * scale;
  const offsetX = (width - renderedWidth) / 2;
  const offsetY = (height - renderedHeight) / 2;
  const xy = (point) => ({
    x: offsetX + (point.x - minX) * scale,
    y: height - offsetY - (point.y - minY) * scale,
  });
  const line = projectedPoints.map((point) => {
    const position = xy(point);
    return `${position.x},${position.y}`;
  }).join(' ');

  return (
    <div style={{ marginTop: 'var(--space-md)' }}>
      <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-xs)' }}>
        Feed shape geometry · schematic without a street basemap · source: {data.feed.publisher_name || data.feed.source_name}
      </p>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Route shape ${shapeId} from the uploaded transit feed`}
        style={{ width: '100%', height: 'auto', minHeight: '180px', background: 'var(--color-background-subtle, #f7fafc)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}
      >
        <polyline points={line} fill="none" stroke="var(--color-primary)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        {projectedStops.map((stop, index) => {
          const position = xy(stop);
          const isEndpoint = index === 0 || index === projectedStops.length - 1;
          return <circle key={`${stop.stop_order}-${stop.stop_id}`} cx={position.x} cy={position.y} r={isEndpoint ? 5 : 3} fill="var(--color-secondary)" aria-label={`Stop ${stop.stop_order}: ${stop.name}`} />;
        })}
      </svg>
    </div>
  );
}

function RouteDetailPage() {
  const { routeId } = useParams();
  const [patternPage, setPatternPage] = useState(1);
  const [openShape, setOpenShape] = useState(null);
  const { data, loading, error, refetch } = useApi(
    () => publicApi.getTransitRoute(routeId, { pattern_page: patternPage, pattern_page_size: 10 }),
    [routeId, patternPage]
  );

  if (loading) return <LoadingSpinner message="Loading route details..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return <EmptyState title="Route unavailable" message="No route details are available." />;

  return (
    <div>
      <Link to="/routes" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginBottom: 'var(--space-lg)', color: 'var(--color-secondary)', fontSize: 'var(--text-sm)' }}>
        <ArrowLeft size={16} /> Back to routes
      </Link>

      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-xs)' }}>
        {data.route_short_name || data.route_long_name || data.id}
      </h1>
      {data.route_long_name && data.route_long_name !== data.route_short_name && (
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--space-lg)', fontSize: 'var(--text-sm)' }}>
          {data.route_long_name}
        </p>
      )}

      <div className="alert alert-info" style={{ marginBottom: 'var(--space-lg)' }}>
        Source: {data.feed.publisher_name || data.feed.source_name}; feed version {data.feed.feed_version || 'unspecified'}.
        The feed is community sourced, not an official BMTC publication. Its publisher reports that some stop timings may be inaccurate or interpolated.
        Times below are from a representative trip in the feed; they are scheduled values, not live arrivals.
        {data.feed.agency_timezone && <> Feed timezone: {data.feed.agency_timezone}.</>}
        {data.feed.license_name && <> License: {data.feed.license_name}.</>}
        {data.feed.source_url && <> <a href={data.feed.source_url} target="_blank" rel="noreferrer">Source details</a></>}
      </div>

      {data.patterns.length === 0 ? (
        <EmptyState title="No trip patterns" message="The feed has no trip patterns for this route." />
      ) : (
        <>
          {data.patterns.map((pattern) => (
            <section className="card" key={`${pattern.direction_id}-${pattern.headsign}-${pattern.shape_id || pattern.trip_id}`} style={{ marginBottom: 'var(--space-lg)' }}>
              <h2 className="card-title">
                {pattern.headsign || `Direction ${pattern.direction_id ?? 'unspecified'}`}
              </h2>
              <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-xs)', marginBottom: 'var(--space-sm)' }}>
                Direction {pattern.direction_id ?? 'unspecified'} · representative trip {pattern.trip_id}
              </p>
              {pattern.shape_id ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-expanded={openShape === pattern.trip_id}
                  onClick={() => setOpenShape((current) => current === pattern.trip_id ? null : pattern.trip_id)}
                >
                  {openShape === pattern.trip_id ? 'Hide route shape' : 'Show route shape'}
                </button>
              ) : <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-xs)' }}>No route geometry is provided for this pattern.</p>}
              {pattern.shape_id && openShape === pattern.trip_id && (
                <RouteShapePreview routeId={routeId} shapeId={pattern.shape_id} stops={pattern.stops} />
              )}
              {pattern.stops.length === 0 ? (
                <p style={{ color: 'var(--color-text-muted)' }}>No stop sequence is available for this trip.</p>
              ) : (
                <ol style={{ paddingLeft: '1.5rem', margin: 0 }}>
                  {pattern.stops.map((stop) => (
                    <li key={`${pattern.trip_id}-${stop.stop_order}`} style={{ padding: 'var(--space-sm) 0', borderBottom: '1px solid var(--color-border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', fontWeight: 600 }}>
                        <MapPin size={14} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
                        {stop.name}
                      </div>
                      <div style={{ marginLeft: '1.3rem', color: 'var(--color-text-muted)', fontSize: 'var(--text-xs)' }}>
                        Stop {stop.stop_order}
                        {stop.latitude != null && stop.longitude != null && ` · ${stop.latitude.toFixed(5)}, ${stop.longitude.toFixed(5)}`}
                        {(stop.scheduled_arrival || stop.scheduled_departure) && ` · scheduled ${stop.scheduled_arrival || stop.scheduled_departure}`}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ))}
          {data.total_pattern_pages > 1 && (
            <div className="pagination">
              <button disabled={patternPage <= 1} onClick={() => setPatternPage((value) => value - 1)}>Previous patterns</button>
              <span>Pattern page {data.pattern_page} of {data.total_pattern_pages} ({data.total_patterns} direction/shape groups)</span>
              <button disabled={patternPage >= data.total_pattern_pages} onClick={() => setPatternPage((value) => value + 1)}>Next patterns</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default RouteDetailPage;
