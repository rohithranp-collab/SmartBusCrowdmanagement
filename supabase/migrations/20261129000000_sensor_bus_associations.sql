-- Persist local serial bridge configuration and preserve the gateway on readings.
ALTER TABLE gateways ADD COLUMN IF NOT EXISTS serial_port VARCHAR(100);
ALTER TABLE gateways ADD COLUMN IF NOT EXISTS baud_rate INTEGER;
ALTER TABLE gateways ADD COLUMN IF NOT EXISTS last_error TEXT;
ALTER TABLE gateways ADD COLUMN IF NOT EXISTS last_count INTEGER;
ALTER TABLE gateways ADD COLUMN IF NOT EXISTS last_count_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE occupancy_readings
    ADD COLUMN IF NOT EXISTS gateway_id VARCHAR(50)
    REFERENCES gateways(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS ix_occupancy_readings_gateway_id
    ON occupancy_readings (gateway_id);
