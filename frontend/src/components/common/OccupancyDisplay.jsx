import React from 'react';
import { getCrowdInfo, getFreshnessInfo, getOccupancyBarColor, timeAgo } from '../../utils/helpers.js';

/**
 * Displays occupancy information for a bus.
 */
function OccupancyDisplay({ occupancy, compact = false }) {
  if (!occupancy) {
    return <span className="badge badge-unavailable">No passenger count data available</span>;
  }

  if (occupancy.data_quality === 'UNAVAILABLE' || occupancy.is_simulated) {
    return <span className="badge badge-unavailable">No passenger count data available</span>;
  }

  const crowd = getCrowdInfo(occupancy.crowd_level);
  const freshness = getFreshnessInfo(occupancy.data_quality);
  const barColor = getOccupancyBarColor(occupancy.occupancy_percentage);

  if (compact) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span className={`badge ${crowd.className}`}>{crowd.label}</span>
        <span className={`badge ${freshness.className}`}>{freshness.label}</span>
        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
          {occupancy.current_occupancy}/{occupancy.capacity}
        </span>
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: 'var(--space-md)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-sm)' }}>
        <div>
          <span style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--color-primary)' }}>
            {occupancy.current_occupancy}
          </span>
          <span style={{ fontSize: 'var(--text-lg)', color: 'var(--color-text-muted)' }}>
            {' / '}{occupancy.capacity}
          </span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span className={`badge ${crowd.className}`} style={{ marginBottom: '0.25rem', display: 'block' }}>
            {crowd.label}
          </span>
          <span className={`badge ${freshness.className}`}>
            {freshness.label}
          </span>
        </div>
      </div>

      <div className="occupancy-bar">
        <div
          className="occupancy-bar-fill"
          style={{
            width: `${Math.min(occupancy.occupancy_percentage, 100)}%`,
            backgroundColor: barColor,
          }}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 'var(--space-xs)' }}>
        <span>{occupancy.occupancy_percentage.toFixed(1)}% occupied</span>
        <span>Updated: {timeAgo(occupancy.last_event_at || occupancy.updated_at)}</span>
      </div>

    </div>
  );
}

export default OccupancyDisplay;
