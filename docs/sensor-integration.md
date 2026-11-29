# Sensor Integration Guide

## Overview

The Smart Bus Crowd Management System receives passenger counting events from sensor gateways through a documented REST API. The system is designed to be hardware-agnostic.

## Event Ingestion API

### Endpoint
```
POST /api/v1/device/events
```

### Authentication
Include the device API key in the `X-API-Key` header:
```
X-API-Key: your-device-api-key
```

### Request Payload
```json
{
  "event_id": "device-generated-unique-id",
  "bus_id": "bus-id-from-existing-configuration",
  "sensor_id": "sensor-identifier",
  "gateway_id": "gateway-identifier",
  "event_type": "ENTRY",
  "quantity": 1,
  "event_timestamp": "2024-06-01T12:00:00Z",
  "sequence_number": 123,
  "is_simulated": false
}
```

### Field Descriptions

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `event_id` | string | ✅ | Unique event ID (for idempotency) |
| `bus_id` | string | ✅ | ID of the bus this event belongs to |
| `sensor_id` | string | required for real events | Sensor ID or identifier configured under the gateway |
| `gateway_id` | string | required for real events | Configured gateway identifier; its stored bus mapping must match `bus_id` |
| `event_type` | string | ✅ | `ENTRY` or `EXIT` |
| `quantity` | integer | ✅ | Number of passengers (1–100) |
| `event_timestamp` | ISO 8601 | ✅ | When the event occurred (device time) |
| `sequence_number` | integer | ❌ | Device sequence counter |
| `is_simulated` | boolean | ❌ | Legacy test-fixture marker; simulated events are excluded from live occupancy and analytics |

### Response
```json
{
  "status": "accepted",
  "event": { ... },
  "snapshot": {
    "current_occupancy": 15,
    "capacity": 50,
    "occupancy_percentage": 30.0,
    "crowd_level": "LOW"
  }
}
```

## Idempotency

Real (non-simulated) event requests must come from a recently heartbeat-confirmed gateway and name a sensor assigned to that gateway. The backend verifies the configured gateway-to-bus relationship before processing.

The `event_id` field ensures idempotent processing. If the same `event_id` is submitted more than once:
- The duplicate is recorded with `processing_status: "duplicate"`
- Occupancy is NOT updated again
- The current snapshot is returned

## Supported Sensor Types

The system does not prescribe a specific sensor. Potential candidates:

| Sensor Type | Mechanism | Notes |
|-------------|-----------|-------|
| IR Beam Break | Infrared beam across door | Simple, reliable for single-file |
| Time of Flight (ToF) | Distance measurement | Better for width coverage |
| Ultrasonic | Sound-based detection | Environmental interference possible |
| Stereo Vision | Camera-based counting | More accurate but raises privacy concerns |

### Limitations to Acknowledge

- **Simultaneous passengers**: Multiple people passing at once may not all be counted
- **Direction detection**: Entry vs exit relies on sensor placement and logic
- **Sensor drift**: Count errors accumulate over time
- **Calibration**: Each bus/door configuration may need tuning
- **Occlusion**: Large objects or groups can block sensors
- **Environmental factors**: Temperature, lighting, vibration may affect readings

## Real absolute counts from Arduino

For a simple absolute onboard count, use the association-aware serial receiver described in [Arduino hardware setup](arduino-hardware.md). It obtains the bus mapping from a persisted Gateway and does not accept a bus ID in the count request. Real ENTRY/EXIT events must also include the associated gateway identifier and must come from a recently confirmed connection.

The retired demo seed command creates no records. Automated test fixtures are isolated from the normal application database.
