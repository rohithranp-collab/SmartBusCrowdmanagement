# Final Stage: Upload Data and Connect Live Sources

Use this checklist when you are ready to connect actual buses, sensors, live positions, or historical occupancy. **Do not create sample records to fill gaps.** Upload data files for review before integration; the live and prediction features stay unavailable until their sources are validated.

## 1. Upload the data package for review

Upload the following source files to the project conversation or workspace. Keep the original files unchanged and include the source name, download date, license/usage terms, covered dates/area, and known limitations in a short note.

| Goal | Upload or provide |
|---|---|
| Bus and capacity setup | A CSV/XLSX/JSON file with stable fleet or bus ID, registration number, and verified passenger capacity. Include route assignment if known. |
| Live vehicle map | Provider/API documentation, feed format (prefer GTFS Realtime Vehicle Positions when authorized), bus ID mapping, timestamp/time-zone details, update frequency, coverage, and terms. **Do not put API keys, passwords, or private certificates in the file.** Supply secrets separately through a secure configuration step when requested. |
| Real sensor counts | Hardware model and firmware, the Arduino sketch or device protocol documentation, an example of the actual device's output format with any personal data removed, sensor and gateway identifiers, entry/exit or absolute-count semantics, and the bus mapping. Provide the serial port and baud rate during local setup; do not include device/API secrets in a data file. |
| Historical analytics/predictions | CSV/JSON/Parquet with stable bus ID, timestamp including timezone, occupancy count or entry/exit quantity, event type, and source/device ID. Include a bus ID-to-capacity mapping and the data source, covered dates, sampling frequency, gaps, and reset/correction rules. |
| Replacement or updated route network | GTFS ZIP or equivalent source files, plus publisher, source URL, retrieval date/version, license, service period, and known accuracy issues. The uploaded community GTFS is already imported in the local SQLite database; do not re-upload it unless replacing/updating it. |

Never upload credentials, private keys, personal passenger information, or identifiable journey histories. If the dataset contains personal data, remove or aggregate it before upload.

## 2. Review and validate before connecting

The integration review will check file structure, source/usage terms, ID consistency, timezone handling, date coverage, duplicate records, impossible counts, and whether bus capacities and device assignments can be resolved. Ambiguous rows will be reported for correction; they will not be guessed or silently imported. Prediction sufficiency will be assessed from the actual history rather than a made-up minimum.

## 3. Configure local backend and frontend

Follow [the Windows project setup guide](setup.md) to install dependencies, configure the backend, initialize the database, create the first administrator, and run the API and frontend. Use a dedicated database with adequate free space. The imported GTFS database is about 1.2 GB; the previous remote PostgreSQL attempt stopped on a disk-space error, and its GTFS migration state could not be confirmed through the current backend connection. Confirm the intended database target and its capacity before trying that import again.

## 4. Register actual buses and connect sensors

1. Sign in to the admin UI and add each real bus with its verified capacity.
2. Use Bus Management to associate the physical gateway/sensor, bus, serial port, and baud rate.
3. On the computer physically connected to the Arduino, configure `ARDUINO_GATEWAY_ID`, `DEVICE_API_KEY`, and `BUS_API_URL` in `backend/.env`.
4. Install backend requirements on that computer and start the bridge with `python -m hardware.serial_receiver` from `backend/`.
5. Confirm its heartbeat and a real count in the UI before treating occupancy as live.

See [Arduino connection walkthrough](arduino-hardware.md) and [sensor API/protocol contract](sensor-integration.md) for wiring expectations, payload semantics, and troubleshooting. The bridge currently accepts a non-negative absolute onboard count as a plain integer line or JSON `{"count": 12}`. It does not infer passenger entry/exit from raw beam edges; that firmware protocol must be agreed and implemented if the device emits events instead.

## 5. Enable the remaining features after source integration

- **Live Map:** configure the authorized location feed and map each provider vehicle ID to a registered bus. Verify timestamps and staleness handling before exposing current positions.
- **Predictions:** import only validated real history, assess coverage and data quality, and compare a proposed model against held-out real records before showing results.
- Keep either feature unavailable if its source is missing, stale, unlicensed, or cannot be mapped reliably.

The [data handoff checklist](data-handoff.md) describes each source field and current limitation in more detail.
