
"""
Nattoguard AI Revenue System V2
Automated CORS security regression tests.
"""

import pytest

from fastapi import FastAPI
from fastapi.testclient import TestClient

from nattoguard.api import configure_cors


@pytest.fixture
def client():
    """Create an isolated application for CORS testing."""

    test_app = FastAPI()

    configure_cors(
        test_app,
        origins_raw="http://localhost:3000"
    )

    @test_app.post("/analyze")
    def analyze():
        return {"status": "ok"}

    with TestClient(test_app) as test_client:
        yield test_client


def preflight(client, origin, method="POST"):
    """Submit a browser-style CORS preflight request."""

    return client.options(
        "/analyze",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": method,
            "Access-Control-Request-Headers": "content-type"
        }
    )


# Test 1 — Approved frontend origin

def test_approved_origin(client):

    response = preflight(
        client,
        "http://localhost:3000"
    )

    assert response.status_code == 200

    assert response.headers[
        "access-control-allow-origin"
    ] == "http://localhost:3000"


# Test 2 — Unapproved browser origin

def test_unapproved_origin(client):

    response = preflight(
        client,
        "https://unapproved.example"
    )

    assert response.status_code == 400

    assert (
        "access-control-allow-origin"
        not in response.headers
    )


# Test 3 — Disallowed HTTP method

def test_disallowed_method(client):

    response = preflight(
        client,
        "http://localhost:3000",
        method="DELETE"
    )

    assert response.status_code == 400


# Test 4 — Wildcard origin rejection

def test_wildcard_origin_rejected():

    test_app = FastAPI()

    with pytest.raises(
        ValueError,
        match="Wildcard CORS origins"
    ):
        configure_cors(
            test_app,
            origins_raw="*"
        )
