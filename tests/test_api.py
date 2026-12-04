
"""
Nattoguard AI Revenue System V2
FastAPI Integration and Regression Tests.

Covers:
- Health and OpenAPI documentation
- Real model predictions
- Combined AI decision analysis
- Consistency across endpoints
- Input validation and HTTP error responses
"""

import pytest
from fastapi.testclient import TestClient

from nattoguard.api import app
from nattoguard.schemas import PredictionRequest


# =============================================
# Test fixtures
# =============================================

@pytest.fixture(scope="module")
def client():
    """Start and stop the application lifespan."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def valid_session():
    """Illustrative customer browsing session."""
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
        "Weekend": False
    }


# =============================================
# 1. Health endpoint
# =============================================

def test_health(client):
    response = client.get("/health")

    assert response.status_code == 200

    body = response.json()
    assert body["status"] == "healthy"
    assert body["service"] == "nattoguard-api"


# =============================================
# 2. API documentation
# =============================================

def test_openapi_routes(client):
    response = client.get("/openapi.json")

    assert response.status_code == 200

    paths = response.json()["paths"]

    assert "/health" in paths
    assert "/predict" in paths
    assert "/analyze" in paths

    assert "post" in paths["/predict"]
    assert "post" in paths["/analyze"]


# =============================================
# 3. Purchase prediction endpoint
# =============================================

def test_predict_response(client, valid_session):
    response = client.post(
        "/predict",
        json=valid_session
    )

    assert response.status_code == 200, response.text

    result = response.json()

    assert set(result) == {
        "model_version",
        "purchase_probability",
        "decision_threshold",
        "flagged_for_review"
    }

    assert result["model_version"] == "v2"
    assert 0 <= result["purchase_probability"] <= 1
    assert result["decision_threshold"] == 0.20

    assert result["flagged_for_review"] == (
        result["purchase_probability"] >= 0.20
    )


# =============================================
# 4. Combined analysis endpoint
# =============================================

def test_analyze_response(client, valid_session):
    response = client.post(
        "/analyze",
        json=valid_session
    )

    assert response.status_code == 200, response.text

    result = response.json()

    assert set(result) == {
        "model_version",
        "purchase_prediction",
        "segmentation",
        "decision"
    }

    assert result["model_version"] == "v2"

    assert result["segmentation"]["behavior_segment"] in {
        "Low Engagement Browsers",
        "Moderate Engagement Browsers",
        "High Engagement Browsers"
    }

    decision = result["decision"]

    assert decision["priority"].startswith("P")
    assert decision["recommendation_status"] == (
        "experimental"
    )
    assert decision["requires_human_review"] is True
    assert len(decision["rationale"]) > 0


# =============================================
# 5. Agreement between API endpoints
# =============================================

def test_predict_analyze_agreement(
    client, valid_session
):
    prediction = client.post(
        "/predict",
        json=valid_session
    )

    analysis = client.post(
        "/analyze",
        json=valid_session
    )

    assert prediction.status_code == 200
    assert analysis.status_code == 200

    assert prediction.json() == (
        analysis.json()["purchase_prediction"]
    )


# =============================================
# 6. API and direct engine consistency
# =============================================

def test_direct_engine_consistency(
    client, valid_session
):
    response = client.post(
        "/analyze",
        json=valid_session
    )

    assert response.status_code == 200

    # Match the exact schema-normalized input
    validated_session = (
        PredictionRequest.model_validate(
            valid_session
        ).model_dump()
    )

    direct_result = (
        app.state.decision_engine.analyze(
            validated_session
        )
    )

    api_result = response.json()

    assert api_result[
        "purchase_prediction"
    ]["purchase_probability"] == pytest.approx(
        direct_result[
            "purchase_prediction"
        ]["purchase_probability"],
        abs=1e-12
    )

    assert (
        api_result["segmentation"]
        == direct_result["segmentation"]
    )

    assert (
        api_result["decision"]
        == direct_result["decision"]
    )


# =============================================
# 7. Deterministic API responses
# =============================================

def test_repeatable_analysis(client, valid_session):
    first = client.post(
        "/analyze",
        json=valid_session
    )

    second = client.post(
        "/analyze",
        json=valid_session
    )

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json() == second.json()


# =============================================
# 8-19. Invalid request cases
# Six scenarios tested on BOTH endpoints
# =============================================

@pytest.mark.parametrize(
    "endpoint",
    ["/predict", "/analyze"]
)
@pytest.mark.parametrize(
    "case",
    [
        "missing_feature",
        "unexpected_feature",
        "negative_count",
        "negative_duration",
        "invalid_month",
        "invalid_boolean"
    ]
)
def test_invalid_requests(
    client,
    valid_session,
    endpoint,
    case
):
    payload = valid_session.copy()

    if case == "missing_feature":
        payload.pop("ProductRelated")

    elif case == "unexpected_feature":
        payload["UnknownFeature"] = 123

    elif case == "negative_count":
        payload["ProductRelated"] = -5

    elif case == "negative_duration":
        payload["ProductRelated_Duration"] = -10.0

    elif case == "invalid_month":
        payload["Month"] = "InvalidMonth"

    elif case == "invalid_boolean":
        payload["Weekend"] = "not-a-boolean"

    response = client.post(
        endpoint,
        json=payload
    )

    assert response.status_code == 422, response.text
    assert "detail" in response.json()
