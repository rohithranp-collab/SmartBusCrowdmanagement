-- Store imported GTFS feeds independently from manually managed prototype routes.
-- Existing bus routes and sensor assignments are not changed by this migration.

CREATE TABLE IF NOT EXISTS transit_feed_imports (
    id VARCHAR(40) PRIMARY KEY,
    file_name VARCHAR(255) NOT NULL,
    sha256 VARCHAR(64) NOT NULL UNIQUE,
    publisher_name VARCHAR(200),
    publisher_url TEXT,
    source_name VARCHAR(200) NOT NULL,
    source_url TEXT NOT NULL,
    license_name VARCHAR(100) NOT NULL,
    feed_version VARCHAR(100),
    feed_start_date VARCHAR(8),
    feed_end_date VARCHAR(8),
    agency_timezone VARCHAR(100),
    imported_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    data_quality_note TEXT
);
CREATE INDEX IF NOT EXISTS ix_transit_feed_imports_sha256
    ON transit_feed_imports (sha256);

CREATE TABLE IF NOT EXISTS transit_feed_attributions (
    feed_id VARCHAR(40) NOT NULL REFERENCES transit_feed_imports(id) ON DELETE CASCADE,
    attribution_id VARCHAR(100) NOT NULL,
    organization_name VARCHAR(200),
    is_producer BOOLEAN,
    is_operator BOOLEAN,
    is_authority BOOLEAN,
    attribution_url TEXT,
    PRIMARY KEY (feed_id, attribution_id)
);

CREATE TABLE IF NOT EXISTS transit_feed_routes (
    feed_id VARCHAR(40) NOT NULL REFERENCES transit_feed_imports(id) ON DELETE CASCADE,
    gtfs_route_id VARCHAR(100) NOT NULL,
    agency_id VARCHAR(100),
    route_short_name VARCHAR(100),
    route_long_name VARCHAR(255),
    route_desc TEXT,
    route_type INTEGER NOT NULL,
    route_url TEXT,
    PRIMARY KEY (feed_id, gtfs_route_id)
);
CREATE INDEX IF NOT EXISTS ix_transit_feed_routes_route_short_name
    ON transit_feed_routes (route_short_name);

CREATE TABLE IF NOT EXISTS transit_feed_stops (
    feed_id VARCHAR(40) NOT NULL REFERENCES transit_feed_imports(id) ON DELETE CASCADE,
    gtfs_stop_id VARCHAR(100) NOT NULL,
    stop_code VARCHAR(100),
    stop_name VARCHAR(255) NOT NULL,
    stop_desc TEXT,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    zone_id VARCHAR(100),
    stop_url TEXT,
    location_type INTEGER,
    parent_station VARCHAR(100),
    platform_code VARCHAR(100),
    wheelchair_boarding INTEGER,
    PRIMARY KEY (feed_id, gtfs_stop_id)
);
CREATE INDEX IF NOT EXISTS ix_transit_feed_stops_stop_name
    ON transit_feed_stops (stop_name);

CREATE TABLE IF NOT EXISTS transit_feed_trips (
    feed_id VARCHAR(40) NOT NULL REFERENCES transit_feed_imports(id) ON DELETE CASCADE,
    gtfs_trip_id VARCHAR(100) NOT NULL,
    gtfs_route_id VARCHAR(100) NOT NULL,
    service_id VARCHAR(100) NOT NULL,
    trip_headsign VARCHAR(255),
    trip_short_name VARCHAR(100),
    direction_id INTEGER,
    shape_id VARCHAR(100),
    wheelchair_accessible INTEGER,
    bikes_allowed INTEGER,
    PRIMARY KEY (feed_id, gtfs_trip_id),
    FOREIGN KEY (feed_id, gtfs_route_id)
        REFERENCES transit_feed_routes(feed_id, gtfs_route_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_transit_feed_trips_shape_id
    ON transit_feed_trips (shape_id);

CREATE TABLE IF NOT EXISTS transit_feed_calendars (
    feed_id VARCHAR(40) NOT NULL REFERENCES transit_feed_imports(id) ON DELETE CASCADE,
    service_id VARCHAR(100) NOT NULL,
    monday BOOLEAN NOT NULL,
    tuesday BOOLEAN NOT NULL,
    wednesday BOOLEAN NOT NULL,
    thursday BOOLEAN NOT NULL,
    friday BOOLEAN NOT NULL,
    saturday BOOLEAN NOT NULL,
    sunday BOOLEAN NOT NULL,
    start_date VARCHAR(8) NOT NULL,
    end_date VARCHAR(8) NOT NULL,
    PRIMARY KEY (feed_id, service_id)
);

CREATE TABLE IF NOT EXISTS transit_feed_calendar_dates (
    feed_id VARCHAR(40) NOT NULL REFERENCES transit_feed_imports(id) ON DELETE CASCADE,
    service_id VARCHAR(100) NOT NULL,
    service_date VARCHAR(8) NOT NULL,
    exception_type INTEGER NOT NULL,
    PRIMARY KEY (feed_id, service_id, service_date)
);

CREATE TABLE IF NOT EXISTS transit_feed_stop_times (
    feed_id VARCHAR(40) NOT NULL,
    gtfs_trip_id VARCHAR(100) NOT NULL,
    stop_sequence INTEGER NOT NULL,
    gtfs_stop_id VARCHAR(100) NOT NULL,
    arrival_time VARCHAR(20),
    departure_time VARCHAR(20),
    shape_dist_traveled DOUBLE PRECISION,
    timepoint INTEGER,
    PRIMARY KEY (feed_id, gtfs_trip_id, stop_sequence),
    FOREIGN KEY (feed_id, gtfs_trip_id)
        REFERENCES transit_feed_trips(feed_id, gtfs_trip_id) ON DELETE CASCADE,
    FOREIGN KEY (feed_id, gtfs_stop_id)
        REFERENCES transit_feed_stops(feed_id, gtfs_stop_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_transit_feed_stop_times_stop
    ON transit_feed_stop_times (feed_id, gtfs_stop_id);

CREATE TABLE IF NOT EXISTS transit_feed_shape_points (
    feed_id VARCHAR(40) NOT NULL REFERENCES transit_feed_imports(id) ON DELETE CASCADE,
    shape_id VARCHAR(100) NOT NULL,
    point_sequence INTEGER NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    shape_dist_traveled DOUBLE PRECISION,
    PRIMARY KEY (feed_id, shape_id, point_sequence)
);
