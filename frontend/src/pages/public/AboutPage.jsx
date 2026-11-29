import React from 'react';

function AboutPage() {
  return (
    <div style={{ maxWidth: '800px' }}>
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-lg)' }}>
        About Smart Bus Crowd Management
      </h1>

      <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--color-primary)', marginBottom: 'var(--space-md)' }}>
          What is this system?
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>
          The Smart Bus Crowd Management System is an academic prototype that estimates bus
          occupancy using sensor-based passenger counting. It records entry and exit events
          from sensors mounted at bus doors and calculates the estimated number of passengers
          on board.
        </p>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--color-primary)', marginBottom: 'var(--space-md)' }}>
          How does it work?
        </h2>
        <ul style={{ color: 'var(--color-text-secondary)', lineHeight: 1.8, paddingLeft: 'var(--space-lg)' }}>
          <li>Sensors (e.g., infrared beam, time-of-flight) are placed at bus entry/exit doors.</li>
          <li>When a passenger boards, the sensor registers an ENTRY event (+1).</li>
          <li>When a passenger exits, the sensor registers an EXIT event (−1).</li>
          <li>The system tracks the running total to estimate current occupancy.</li>
          <li>Occupancy percentage and crowd level are calculated from the bus capacity.</li>
        </ul>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--color-primary)', marginBottom: 'var(--space-md)' }}>
          Important limitations
        </h2>
        <div className="alert alert-warning">
          <ul style={{ lineHeight: 1.8, paddingLeft: 'var(--space-lg)' }}>
            <li>Occupancy is an <strong>estimate</strong>, not a precise count.</li>
            <li>Sensor accuracy depends on hardware quality, placement, and calibration.</li>
            <li>Errors can accumulate over time (sensor drift), requiring periodic reconciliation.</li>
            <li>Multiple passengers passing simultaneously may not all be detected.</li>
            <li>Counts and connection states are shown only after they are received from a configured hardware bridge.</li>
            <li>This is NOT an official government or transit authority system.</li>
          </ul>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--color-primary)', marginBottom: 'var(--space-md)' }}>
          Privacy
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>
          This system does not use cameras, facial recognition, or Wi-Fi device detection.
          It counts anonymous entry/exit events only. No personal data is collected from passengers.
          The sensors detect physical presence at the door — they do not identify individuals.
        </p>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--color-primary)', marginBottom: 'var(--space-md)' }}>
          Technology
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>
          Built with Python (FastAPI), React, and PostgreSQL.
          Sensor events are ingested through a documented REST API.
          The system is designed to be hardware-agnostic — various sensor types
          (IR beam, Time-of-Flight, ultrasonic) can be integrated through the
          standard event gateway.
        </p>
      </div>
    </div>
  );
}

export default AboutPage;
