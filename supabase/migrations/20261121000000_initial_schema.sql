-- Initial PostgreSQL schema generated from the SQLAlchemy models. Apply once to an empty Supabase project.\n\n
CREATE TABLE admin_users (
	id VARCHAR(50) NOT NULL, 
	email VARCHAR(255) NOT NULL, 
	hashed_password VARCHAR(255) NOT NULL, 
	display_name VARCHAR(100) NOT NULL, 
	role VARCHAR(20) NOT NULL, 
	is_enabled BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id)
)

;\n\n
CREATE TABLE audit_logs (
	id VARCHAR(50) NOT NULL, 
	actor VARCHAR(100) NOT NULL, 
	action VARCHAR(100) NOT NULL, 
	entity_type VARCHAR(50), 
	entity_id VARCHAR(50), 
	details TEXT, 
	timestamp TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id)
)

;\n\n
CREATE TABLE buses (
	id VARCHAR(50) NOT NULL, 
	registration_number VARCHAR(50) NOT NULL, 
	fleet_number VARCHAR(50), 
	display_name VARCHAR(100), 
	capacity INTEGER NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	vehicle_type VARCHAR(50), 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_bus_capacity_positive CHECK (capacity > 0)
)

;\n\n
CREATE TABLE routes (
	id VARCHAR(50) NOT NULL, 
	route_number VARCHAR(50) NOT NULL, 
	name VARCHAR(150) NOT NULL, 
	description TEXT, 
	is_active BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id)
)

;\n\n
CREATE TABLE stops (
	id VARCHAR(50) NOT NULL, 
	name VARCHAR(150) NOT NULL, 
	latitude FLOAT, 
	longitude FLOAT, 
	description TEXT, 
	is_active BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id)
)

;\n\n
CREATE TABLE alerts (
	id VARCHAR(50) NOT NULL, 
	alert_type VARCHAR(50) NOT NULL, 
	severity VARCHAR(20) NOT NULL, 
	bus_id VARCHAR(50), 
	title VARCHAR(200) NOT NULL, 
	details TEXT, 
	is_acknowledged BOOLEAN NOT NULL, 
	acknowledged_by VARCHAR(50), 
	acknowledged_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(bus_id) REFERENCES buses (id) ON DELETE SET NULL
)

;\n\n
CREATE TABLE bus_route_assignments (
	id VARCHAR(50) NOT NULL, 
	bus_id VARCHAR(50) NOT NULL, 
	route_id VARCHAR(50) NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	assigned_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	unassigned_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(bus_id) REFERENCES buses (id) ON DELETE CASCADE, 
	FOREIGN KEY(route_id) REFERENCES routes (id) ON DELETE CASCADE
)

;\n\n
CREATE TABLE gateways (
	id VARCHAR(50) NOT NULL, 
	gateway_identifier VARCHAR(100) NOT NULL, 
	bus_id VARCHAR(50), 
	status VARCHAR(20) NOT NULL, 
	last_seen_at TIMESTAMP WITH TIME ZONE, 
	firmware_version VARCHAR(50), 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(bus_id) REFERENCES buses (id) ON DELETE SET NULL
)

;\n\n
CREATE TABLE occupancy_events (
	id VARCHAR(50) NOT NULL, 
	event_id VARCHAR(100) NOT NULL, 
	bus_id VARCHAR(50) NOT NULL, 
	sensor_id VARCHAR(100), 
	gateway_id VARCHAR(100), 
	event_type VARCHAR(10) NOT NULL, 
	quantity INTEGER NOT NULL, 
	event_timestamp TIMESTAMP WITH TIME ZONE NOT NULL, 
	server_timestamp TIMESTAMP WITH TIME ZONE NOT NULL, 
	sequence_number INTEGER, 
	processing_status VARCHAR(20) NOT NULL, 
	rejection_reason TEXT, 
	is_simulated BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_event_quantity_positive CHECK (quantity > 0), 
	CONSTRAINT ck_event_type_valid CHECK (event_type IN ('ENTRY', 'EXIT')), 
	FOREIGN KEY(bus_id) REFERENCES buses (id)
)

;\n\n
CREATE TABLE occupancy_snapshots (
	id VARCHAR(50) NOT NULL, 
	bus_id VARCHAR(50) NOT NULL, 
	current_occupancy INTEGER NOT NULL, 
	capacity INTEGER NOT NULL, 
	occupancy_percentage FLOAT NOT NULL, 
	crowd_level VARCHAR(20) NOT NULL, 
	last_event_at TIMESTAMP WITH TIME ZONE, 
	data_quality VARCHAR(20) NOT NULL, 
	is_simulated BOOLEAN NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_snapshot_occupancy_nonneg CHECK (current_occupancy >= 0), 
	CONSTRAINT ck_snapshot_capacity_positive CHECK (capacity > 0), 
	UNIQUE (bus_id), 
	FOREIGN KEY(bus_id) REFERENCES buses (id) ON DELETE CASCADE
)

;\n\n
CREATE TABLE route_stops (
	id VARCHAR(50) NOT NULL, 
	route_id VARCHAR(50) NOT NULL, 
	stop_id VARCHAR(50) NOT NULL, 
	stop_order INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_route_stop_order UNIQUE (route_id, stop_order), 
	CONSTRAINT uq_route_stop_pair UNIQUE (route_id, stop_id), 
	FOREIGN KEY(route_id) REFERENCES routes (id) ON DELETE CASCADE, 
	FOREIGN KEY(stop_id) REFERENCES stops (id) ON DELETE CASCADE
)

;\n\n
CREATE TABLE sensors (
	id VARCHAR(50) NOT NULL, 
	sensor_identifier VARCHAR(100) NOT NULL, 
	gateway_id VARCHAR(50) NOT NULL, 
	sensor_type VARCHAR(50) NOT NULL, 
	position VARCHAR(20) NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	last_seen_at TIMESTAMP WITH TIME ZONE, 
	config_metadata TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(gateway_id) REFERENCES gateways (id) ON DELETE CASCADE
)

;\n\nCREATE UNIQUE INDEX ix_admin_users_email ON admin_users (email);\n\nCREATE UNIQUE INDEX ix_buses_registration_number ON buses (registration_number);\n\nCREATE UNIQUE INDEX ix_routes_route_number ON routes (route_number);\n\nCREATE INDEX ix_stops_name ON stops (name);\n\nCREATE UNIQUE INDEX ix_gateways_gateway_identifier ON gateways (gateway_identifier);\n\nCREATE UNIQUE INDEX ix_occupancy_events_event_id ON occupancy_events (event_id);\n\nCREATE INDEX ix_occupancy_events_bus_time ON occupancy_events (bus_id, server_timestamp);\n\nCREATE UNIQUE INDEX ix_sensors_sensor_identifier ON sensors (sensor_identifier);\n