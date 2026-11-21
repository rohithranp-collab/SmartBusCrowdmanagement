import React from 'react';

/**
 * Returns CSS class and label for a crowd level.
 */
export function getCrowdInfo(level) {
  const map = {
    LOW: { className: 'badge-low', label: 'Low', color: 'var(--crowd-low)' },
    MODERATE: { className: 'badge-moderate', label: 'Moderate', color: 'var(--crowd-moderate)' },
    HIGH: { className: 'badge-high', label: 'High', color: 'var(--crowd-high)' },
    VERY_HIGH: { className: 'badge-very-high', label: 'Very High', color: 'var(--crowd-very-high)' },
    OVER_CAPACITY: { className: 'badge-over-capacity', label: 'Over Capacity', color: 'var(--crowd-over-capacity)' },
    UNKNOWN: { className: 'badge-unknown', label: 'Unknown', color: 'var(--crowd-unknown)' },
  };
  return map[level] || map.UNKNOWN;
}

/**
 * Returns CSS class and label for data freshness.
 */
export function getFreshnessInfo(quality) {
  const map = {
    LIVE: { className: 'badge-live', label: 'Live', color: 'var(--fresh-live)' },
    DELAYED: { className: 'badge-delayed', label: 'Delayed', color: 'var(--fresh-delayed)' },
    STALE: { className: 'badge-stale', label: 'Stale', color: 'var(--fresh-stale)' },
    UNAVAILABLE: { className: 'badge-unavailable', label: 'Unavailable', color: 'var(--fresh-unavailable)' },
  };
  return map[quality] || map.UNAVAILABLE;
}

/**
 * Bar color for occupancy percentage.
 */
export function getOccupancyBarColor(percentage) {
  if (percentage > 100) return 'var(--crowd-over-capacity)';
  if (percentage > 90) return 'var(--crowd-very-high)';
  if (percentage > 70) return 'var(--crowd-high)';
  if (percentage > 40) return 'var(--crowd-moderate)';
  return 'var(--crowd-low)';
}

/**
 * Format a date string for display.
 */
export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString();
  } catch {
    return dateStr;
  }
}

/**
 * Time ago string.
 */
export function timeAgo(dateStr) {
  if (!dateStr) return 'No data';
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
