import pytest

from hardware.serial_receiver import parse_count, post_count


@pytest.mark.parametrize("line, expected", [("25", 25), ('{"count": 25}', 25), (' { "count" : 0 }\n', 0)])
def test_parse_supported_serial_formats(line, expected):
    assert parse_count(line) == expected


@pytest.mark.parametrize("line", ["", "hello", "-1", "1.5", "true", '{"count": -1}', '{"other": 3}'])
def test_parse_rejects_invalid_serial_data(line):
    with pytest.raises(ValueError):
        parse_count(line)


def test_post_count_sends_gateway_identifier_and_api_key():
    class Response:
        def raise_for_status(self):
            return None

    class Session:
        def post(self, url, **kwargs):
            self.request = (url, kwargs)
            return Response()

    session = Session()
    post_count(session, "http://localhost:8000/", "secret", "gateway-abc", 25)
    url, kwargs = session.request
    assert url == "http://localhost:8000/api/v1/device/occupancy"
    assert kwargs["headers"]["X-API-Key"] == "secret"
    assert kwargs["json"]["gateway_identifier"] == "gateway-abc"
    assert "bus_id" not in kwargs["json"]
    assert kwargs["json"]["passenger_count"] == 25


def test_post_count_propagates_backend_failure_for_retry():
    class Response:
        def raise_for_status(self):
            raise RuntimeError("backend unavailable")

    class Session:
        def post(self, *_args, **_kwargs):
            return Response()

    with pytest.raises(RuntimeError, match="backend unavailable"):
        post_count(Session(), "http://localhost:8000", "secret", "gateway-abc", 25)
