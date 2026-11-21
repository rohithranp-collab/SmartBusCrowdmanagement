"""
Tests for the occupancy business logic.
"""

import pytest
from app.services.occupancy_service import classify_crowd, calculate_freshness
from datetime import datetime, timezone, timedelta


class TestClassifyCrowd:
    """Test crowd classification logic."""

    def test_low_at_zero(self):
        assert classify_crowd(0, 50) == "LOW"

    def test_low_at_boundary(self):
        assert classify_crowd(20, 50) == "LOW"  # 40%

    def test_moderate(self):
        assert classify_crowd(25, 50) == "MODERATE"  # 50%

    def test_exact_40_percent_is_low(self):
        assert classify_crowd(40, 100) == "LOW"

    def test_moderate_upper_boundary(self):
        assert classify_crowd(35, 50) == "MODERATE"  # 70%

    def test_exact_70_percent_is_moderate(self):
        assert classify_crowd(70, 100) == "MODERATE"

    def test_high(self):
        assert classify_crowd(40, 50) == "HIGH"  # 80%

    def test_high_upper_boundary(self):
        assert classify_crowd(45, 50) == "HIGH"  # 90%

    def test_exact_90_percent_is_high(self):
        assert classify_crowd(90, 100) == "HIGH"

    def test_very_high(self):
        assert classify_crowd(48, 50) == "VERY_HIGH"  # 96%

    def test_very_high_at_capacity(self):
        assert classify_crowd(50, 50) == "VERY_HIGH"  # 100%

    def test_over_capacity(self):
        assert classify_crowd(55, 50) == "OVER_CAPACITY"  # 110%

    def test_zero_capacity_returns_unknown(self):
        assert classify_crowd(10, 0) == "UNKNOWN"

    def test_negative_capacity_returns_unknown(self):
        assert classify_crowd(10, -5) == "UNKNOWN"

    def test_negative_occupancy_returns_unknown(self):
        assert classify_crowd(-1, 50) == "UNKNOWN"


class TestCalculateFreshness:
    """Test data freshness calculation."""

    def test_none_returns_unavailable(self):
        assert calculate_freshness(None) == "UNAVAILABLE"

    def test_live_within_30_seconds(self):
        recent = datetime.now(timezone.utc) - timedelta(seconds=10)
        assert calculate_freshness(recent) == "LIVE"

    def test_delayed_between_30_and_60(self):
        recent = datetime.now(timezone.utc) - timedelta(seconds=45)
        assert calculate_freshness(recent) == "DELAYED"

    def test_stale_between_60_and_180(self):
        recent = datetime.now(timezone.utc) - timedelta(seconds=120)
        assert calculate_freshness(recent) == "STALE"

    def test_unavailable_beyond_180(self):
        old = datetime.now(timezone.utc) - timedelta(seconds=300)
        assert calculate_freshness(old) == "UNAVAILABLE"

    def test_exact_30_is_live(self):
        # Use 29s to avoid boundary race condition during test execution
        at_boundary = datetime.now(timezone.utc) - timedelta(seconds=29)
        assert calculate_freshness(at_boundary) == "LIVE"

    def test_naive_datetime_treated_as_utc(self):
        """Naive datetime should still work (treated as UTC)."""
        recent = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(seconds=5)
        result = calculate_freshness(recent)
        assert result == "LIVE"
