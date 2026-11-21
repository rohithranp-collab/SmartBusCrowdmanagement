import React from 'react';

/**
 * Reusable loading spinner.
 */
export function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div className="loading-container">
      <div className="spinner" />
      <p>{message}</p>
    </div>
  );
}

/**
 * Reusable empty state.
 */
export function EmptyState({ title = 'No data', message = 'Nothing to display.' }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}

/**
 * Reusable error state.
 */
export function ErrorState({ message = 'Something went wrong', onRetry }) {
  return (
    <div className="error-state">
      <h3>Error</h3>
      <p>{message}</p>
      {onRetry && (
        <button className="btn btn-secondary" onClick={onRetry} style={{ marginTop: 'var(--space-md)' }}>
          Retry
        </button>
      )}
    </div>
  );
}
