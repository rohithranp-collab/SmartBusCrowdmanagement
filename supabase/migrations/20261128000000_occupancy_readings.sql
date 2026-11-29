-- Timestamped history for absolute onboard occupancy reports.
-- The current value remains in occupancy_snapshots.
CREATE TABLE IF NOT EXISTS occupancy_readings (
    id VARCHAR(50) PRIMARY KEY,
    bus_id VARCHAR(50) NOT NULL REFERENCES buses(id) ON DELETE CASCADE,
    passenger_count INTEGER NOT NULL CHECK (passenger_count >= 0),
    recorded_at TIMESTAMP WITH TIME ZONE NOT NULL,
    source VARCHAR(100) NOT NULL DEFAULT 'serial'
);

CREATE INDEX IF NOT EXISTS ix_occupancy_readings_bus_id ON occupancy_readings (bus_id);
CREATE INDEX IF NOT EXISTS ix_occupancy_readings_recorded_at ON occupancy_readings (recorded_at);
