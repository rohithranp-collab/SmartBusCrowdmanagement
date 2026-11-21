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
  "bus_id": "bus-identifier",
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
| `sensor_id` | string | ❌ | ID of the specific sensor |
| `gateway_id` | string | ❌ | ID of the gateway device |
| `event_type` | string | ✅ | `ENTRY` or `EXIT` |
| `quantity` | integer | ✅ | Number of passengers (1–100) |
| `event_timestamp` | ISO 8601 | ✅ | When the event occurred (device time) |
| `sequence_number` | integer | ❌ | Device sequence counter |
| `is_simulated` | boolean | ❌ | Mark as simulation data (default: false) |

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

## Testing Without Hardware

1. Use the demo seed data to create buses
2. Submit events via the API:

```bash
curl -X POST http://localhost:8000/api/v1/device/events \
  -H "Content-Type: application/json" \
  -H "X-API-Key: dev-device-key-123" \
  -d '{
    "event_id": "test-001",
    "bus_id": "bus-demo-001",
    "event_type": "ENTRY",
    "quantity": 5,
    "event_timestamp": "2024-06-01T12:00:00Z",
    "is_simulated": true
  }'
```
