
"""
Nattoguard V2
API Authentication Regression Tests
"""

import pytest
from fastapi.testclient import TestClient

from nattoguard.api import app


@pytest.fixture
def valid_session():
    return {
        "Administrative": 0,
        "Administrative_Duration": 0.0,
        "Informational": 0,
        "Informational_Duration": 0.0,
        "ProductRelated": 5,
        "ProductRelated_Duration": 240.0,
        "SpecialDay": 0.0,
        "Month": "Feb",
        "OperatingSystems": 1,
        "Browser": 1,
        "Region": 1,
        "TrafficType": 1,
        "VisitorType": "Returning_Visitor",
        "Weekend": False,
    }


@pytest.fixture(autouse=True)
def development_environment(monkeypatch):
    monkeypatch.setenv(
        "NATTOGUARD_ENV", "development"
    )
    monkeypatch.delenv(
        "NATTOGUARD_API_KEY", raising=False
    )


# 1-2: Missing credentials must be rejected

@pytest.mark.parametrize(
    "endpoint", ["/predict", "/analyze"]
)
def test_missing_key_rejected(
    monkeypatch, valid_session, endpoint
):
    monkeypatch.setenv(
        "NATTOGUARD_API_KEY", "test-secret-key"
    )

    with TestClient(app) as client:
        response = client.post(
            endpoint, json=valid_session
        )

    assert response.status_code == 401


# 3-4: Invalid credentials must be rejected

@pytest.mark.parametrize(
    "endpoint", ["/predict", "/analyze"]
)
def test_invalid_key_rejected(
    monkeypatch, valid_session, endpoint
):
    monkeypatch.setenv(
        "NATTOGUARD_API_KEY", "test-secret-key"
    )

    with TestClient(app) as client:
        response = client.post(
            endpoint,
            json=valid_session,
            headers={"X-API-Key": "wrong-key"}
        )

    assert response.status_code == 401


# 5-6: Valid credentials must work

@pytest.mark.parametrize(
    "endpoint", ["/predict", "/analyze"]
)
def test_valid_key_accepted(
    monkeypatch, valid_session, endpoint
):
    monkeypatch.setenv(
        "NATTOGUARD_API_KEY", "test-secret-key"
    )

    with TestClient(app) as client:
        response = client.post(
            endpoint,
            json=valid_session,
            headers={"X-API-Key": "test-secret-key"}
        )

    assert response.status_code == 200, response.text


# 7: Health endpoint remains public

def test_health_without_key(monkeypatch):
    monkeypatch.setenv(
        "NATTOGUARD_API_KEY", "test-secret-key"
    )

    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 200


# 8: Production cannot start without a key

def test_production_requires_key(monkeypatch):
    monkeypatch.setenv(
        "NATTOGUARD_ENV", "production"
    )
    monkeypatch.delenv(
        "NATTOGUARD_API_KEY", raising=False
    )

    with pytest.raises(
        RuntimeError,
        match="Production requires"
    ):
        with TestClient(app):
            pass
