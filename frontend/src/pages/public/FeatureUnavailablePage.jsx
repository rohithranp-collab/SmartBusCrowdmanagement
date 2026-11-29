import React from 'react';

function FeatureUnavailablePage({ title, requirement }) {
  return (
    <section className="card" style={{ maxWidth: '760px', margin: '0 auto', textAlign: 'center', padding: 'var(--space-2xl)' }}>
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-md)' }}>
        {title}
      </h1>
      <p style={{ fontSize: 'var(--text-lg)', fontWeight: 600, marginBottom: 'var(--space-sm)' }}>
        This feature will be available soon.
      </p>
      <p style={{ color: 'var(--color-text-secondary)' }}>{requirement}</p>
    </section>
  );
}

export default FeatureUnavailablePage;
