"""Read-only structural validator for an uploaded GTFS Schedule ZIP."""

import argparse
import csv
import hashlib
import io
import json
import zipfile
from collections import Counter
from pathlib import Path


REQUIRED_COLUMNS = {
    "agency.txt": {"agency_name", "agency_url", "agency_timezone"},
    "routes.txt": {"route_id", "route_type"},
    "stops.txt": {"stop_id", "stop_name", "stop_lat", "stop_lon"},
    "trips.txt": {"route_id", "service_id", "trip_id"},
    "stop_times.txt": {
        "trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence"
    },
    "calendar.txt": {
        "service_id", "monday", "tuesday", "wednesday", "thursday",
        "friday", "saturday", "sunday", "start_date", "end_date"
    },
    "calendar_dates.txt": {"service_id", "date", "exception_type"},
    "shapes.txt": {"shape_id", "shape_pt_lat", "shape_pt_lon", "shape_pt_sequence"},
}


class FeedError(Exception):
    pass


def rows_from_zip(archive: zipfile.ZipFile, filename: str):
    """Read a GTFS CSV from the ZIP root without extracting the archive."""
    try:
        member = archive.getinfo(filename)
    except KeyError:
        return None, None
    stream = io.TextIOWrapper(archive.open(member), encoding="utf-8-sig", newline="")
    reader = csv.DictReader(stream)
    if not reader.fieldnames:
        stream.close()
        raise FeedError(f"{filename} is empty or has no header")
    missing = REQUIRED_COLUMNS.get(filename, set()) - set(reader.fieldnames)
    if missing:
        stream.close()
        raise FeedError(f"{filename} is missing columns: {', '.join(sorted(missing))}")
    return stream, reader


def read_table(archive, filename, id_column=None):
    stream, reader = rows_from_zip(archive, filename)
    if reader is None:
        return [], set()
    records = []
    ids = set()
    duplicate_ids = 0
    try:
        for row in reader:
            records.append(row)
            if id_column:
                identifier = (row.get(id_column) or "").strip()
                if identifier in ids:
                    duplicate_ids += 1
                ids.add(identifier)
    finally:
        stream.close()
    if duplicate_ids:
        raise FeedError(f"{filename} has {duplicate_ids} duplicate {id_column} values")
    return records, ids


def main(path: Path) -> int:
    if not path.is_file():
        raise FeedError(f"File not found: {path}")

    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)

    report = {
        "file": path.name,
        "sha256": digest.hexdigest(),
        "structural_validation": "failed",
        "files": {},
        "warnings": [],
        "errors": [],
    }

    try:
        with zipfile.ZipFile(path) as archive:
            corrupt_member = archive.testzip()
            if corrupt_member:
                raise FeedError(f"Corrupt ZIP member: {corrupt_member}")

            members = {Path(name).name for name in archive.namelist() if not name.endswith("/")}
            for required in ("agency.txt", "routes.txt", "stops.txt", "trips.txt", "stop_times.txt"):
                if required not in members:
                    raise FeedError(f"Required file missing: {required}")
            if not ({"calendar.txt", "calendar_dates.txt"} & members):
                raise FeedError("At least one of calendar.txt or calendar_dates.txt is required")

            for name in sorted(members & REQUIRED_COLUMNS.keys()):
                stream, reader = rows_from_zip(archive, name)
                if reader is None:
                    continue
                count = 0
                for _ in reader:
                    count += 1
                stream.close()
                report["files"][name] = count

            agency, _ = read_table(archive, "agency.txt")
            feed_info, _ = read_table(archive, "feed_info.txt")
            attributions, _ = read_table(archive, "attributions.txt")
            routes, route_ids = read_table(archive, "routes.txt", "route_id")
            stops, stop_ids = read_table(archive, "stops.txt", "stop_id")
            trips, trip_ids = read_table(archive, "trips.txt", "trip_id")
            calendar, service_ids = read_table(archive, "calendar.txt", "service_id")
            calendar_dates, exception_ids = read_table(archive, "calendar_dates.txt")

            report["agency"] = [row.get("agency_name") for row in agency]
            report["feed_info"] = feed_info[0] if feed_info else None
            report["attributions"] = attributions

            duplicate_short_names = Counter(
                row.get("route_short_name", "") for row in routes
                if row.get("route_short_name")
            )
            report["repeated_route_short_name_values"] = sum(
                count > 1 for count in duplicate_short_names.values()
            )

            if len(agency) == 0:
                raise FeedError("agency.txt has no agency records")
            if not route_ids or not stop_ids or not trip_ids:
                raise FeedError("Routes, stops, and trips must each contain records")

            known_services = service_ids | {
                (row.get("service_id") or "").strip() for row in calendar_dates
            }
            trip_route_ids = set()
            trip_service_ids = set()
            trip_shape_ids = set()
            invalid_trip_refs = 0
            for trip in trips:
                route_id = (trip.get("route_id") or "").strip()
                service_id = (trip.get("service_id") or "").strip()
                if route_id not in route_ids:
                    invalid_trip_refs += 1
                if service_id not in known_services:
                    invalid_trip_refs += 1
                trip_route_ids.add(route_id)
                trip_service_ids.add(service_id)
                if trip.get("shape_id"):
                    trip_shape_ids.add(trip["shape_id"])
            if invalid_trip_refs:
                raise FeedError(f"Trips contain {invalid_trip_refs} missing route/service references")

            invalid_coordinates = 0
            for stop in stops:
                try:
                    latitude = float(stop["stop_lat"])
                    longitude = float(stop["stop_lon"])
                    invalid_coordinates += not (-90 <= latitude <= 90 and -180 <= longitude <= 180)
                except (TypeError, ValueError):
                    invalid_coordinates += 1
            if invalid_coordinates:
                raise FeedError(f"stops.txt contains {invalid_coordinates} invalid coordinates")

            missing_trip_refs = 0
            missing_stop_refs = 0
            invalid_sequences = 0
            stream, stop_times = rows_from_zip(archive, "stop_times.txt")
            try:
                for row in stop_times:
                    missing_trip_refs += (row.get("trip_id") or "") not in trip_ids
                    missing_stop_refs += (row.get("stop_id") or "") not in stop_ids
                    try:
                        invalid_sequences += int(row.get("stop_sequence", "")) < 0
                    except ValueError:
                        invalid_sequences += 1
            finally:
                stream.close()
            if missing_trip_refs or missing_stop_refs or invalid_sequences:
                raise FeedError(
                    "stop_times.txt has invalid references/sequences: "
                    f"{missing_trip_refs} trip refs, {missing_stop_refs} stop refs, "
                    f"{invalid_sequences} sequences"
                )

            shape_ids = set()
            invalid_shapes = 0
            if "shapes.txt" in members:
                stream, shape_rows = rows_from_zip(archive, "shapes.txt")
                try:
                    for row in shape_rows:
                        shape_ids.add(row.get("shape_id", ""))
                        try:
                            lat = float(row["shape_pt_lat"])
                            lon = float(row["shape_pt_lon"])
                            int(row["shape_pt_sequence"])
                            invalid_shapes += not (-90 <= lat <= 90 and -180 <= lon <= 180)
                        except (TypeError, ValueError):
                            invalid_shapes += 1
                finally:
                    stream.close()
            missing_shapes = len(trip_shape_ids - shape_ids)
            if invalid_shapes:
                raise FeedError(f"shapes.txt contains {invalid_shapes} invalid shape points")
            if missing_shapes:
                report["warnings"].append(f"{missing_shapes} trip shape IDs have no shape points")

            if not calendar and not calendar_dates:
                raise FeedError("Calendar files contain no service records")
            if calendar_dates and not calendar:
                report["warnings"].append("calendar_dates.txt is present without calendar.txt")
            report["service_ids_without_trip"] = len(known_services - trip_service_ids)
            report["trips_referencing_missing_shapes"] = missing_shapes
            report["structural_validation"] = "passed"

    except (zipfile.BadZipFile, FeedError, csv.Error, UnicodeError) as exc:
        report["errors"].append(str(exc))

    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["structural_validation"] == "passed" else 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("gtfs_zip", type=Path, help="Path to a GTFS Schedule ZIP file")
    try:
        raise SystemExit(main(parser.parse_args().gtfs_zip))
    except FeedError as error:
        print(json.dumps({"structural_validation": "failed", "errors": [str(error)]}, indent=2))
        raise SystemExit(1)
