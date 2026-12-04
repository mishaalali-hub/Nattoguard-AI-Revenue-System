
"""
Nattoguard AI Revenue System V2
Automated Combined Decision Engine Tests.

Tests:
- Four marketing priority rules
- ML orchestration
- Deterministic recommendations
- Invalid inputs and model incompatibility
- Real XGBoost + K-Means integration
"""

from pathlib import Path
from unittest.mock import Mock

import pandas as pd
import pytest

from nattoguard.decision_engine import (
    NattoguardDecisionEngine
)


PROJECT_ROOT = Path(__file__).resolve().parents[1]

DATA_PATH = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "online_shoppers_cleaned.csv"
)


# ==========================================
# Test helpers
# ==========================================

def make_engine(
    flagged=False,
    segment="Low Engagement Browsers",
    prediction_version="v2",
    segment_version="v2"
):
    """Create an engine with controlled ML responses."""

    predictor = Mock()
    predictor.feature_names = [
        "Administrative",
        "ProductRelated"
    ]

    predictor.predict.return_value = {
        "model_version": prediction_version,
        "purchase_probability": (
            0.31 if flagged else 0.11
        ),
        "decision_threshold": 0.20,
        "flagged_for_review": flagged
    }

    segmenter = Mock()
    segmenter.feature_names = [
        "ProductRelated"
    ]

    segmenter.predict.return_value = {
        "model_version": segment_version,
        "cluster_id": 0,
        "behavior_segment": segment,
        "segment_type": "browsing_engagement"
    }

    engine = NattoguardDecisionEngine(
        predictor=predictor,
        segmenter=segmenter
    )

    return engine, predictor, segmenter


@pytest.fixture
def session():
    return {
        "Administrative": 0,
        "ProductRelated": 5
    }


# ==========================================
# Tests 1-6 — Decision policy branches
# ==========================================

@pytest.mark.parametrize(
    "flagged, segment, expected_priority, expected_route",
    [
        (
            True,
            "High Engagement Browsers",
            "P1 - Priority Review",
            "checkout_support"
        ),
        (
            True,
            "Moderate Engagement Browsers",
            "P2 - Engagement Review",
            "product_information"
        ),
        (
            True,
            "Low Engagement Browsers",
            "P2 - Engagement Review",
            "product_information"
        ),
        (
            False,
            "High Engagement Browsers",
            "P3 - Education Candidate",
            "product_faq"
        ),
        (
            False,
            "Moderate Engagement Browsers",
            "P3 - Education Candidate",
            "product_faq"
        ),
        (
            False,
            "Low Engagement Browsers",
            "P4 - General Awareness",
            "general_awareness"
        )
    ]
)
def test_decision_policy(
    session,
    flagged,
    segment,
    expected_priority,
    expected_route
):
    engine, _, _ = make_engine(
        flagged=flagged,
        segment=segment
    )

    result = engine.analyze(session)

    assert (
        result["decision"]["priority"]
        == expected_priority
    )

    assert (
        result["decision"]["chatbot_route"]
        == expected_route
    )


# ==========================================
# Test 7 — Response structure and safeguards
# ==========================================

def test_response_contract(session):

    engine, _, _ = make_engine()

    result = engine.analyze(session)

    assert set(result) == {
        "model_version",
        "purchase_prediction",
        "segmentation",
        "decision"
    }

    assert result["model_version"] == "v2"

    decision = result["decision"]

    assert decision["policy_version"] == (
        "v2-experimental-1"
    )

    assert decision["recommendation_status"] == (
        "experimental"
    )

    assert decision["requires_human_review"] is True

    assert isinstance(decision["rationale"], str)
    assert len(decision["rationale"]) > 0


# ==========================================
# Test 8 — Both models receive the same input
# ==========================================

def test_both_models_called(session):

    engine, predictor, segmenter = make_engine()

    engine.analyze(session)

    predictor.predict.assert_called_once_with(
        session
    )

    segmenter.predict.assert_called_once_with(
        session
    )


# ==========================================
# Test 9 — Deterministic results
# ==========================================

def test_deterministic_response(session):

    engine, _, _ = make_engine(
        flagged=True,
        segment="High Engagement Browsers"
    )

    first = engine.analyze(session)
    second = engine.analyze(session)

    assert first == second


# ==========================================
# Test 10 — Unknown behavioral segment
# ==========================================

def test_unknown_segment_rejected(session):

    engine, _, _ = make_engine(
        segment="Unknown Segment"
    )

    with pytest.raises(
        ValueError,
        match="Unsupported segment"
    ):
        engine.analyze(session)


# ==========================================
# Test 11 — Model version compatibility
# ==========================================

def test_model_version_mismatch(session):

    engine, _, _ = make_engine(
        prediction_version="v2",
        segment_version="v1"
    )

    with pytest.raises(
        ValueError,
        match="versions do not match"
    ):
        engine.analyze(session)


# ==========================================
# Test 12 — Feature contract compatibility
# ==========================================

def test_incompatible_features_rejected():

    engine, predictor, segmenter = make_engine()

    segmenter.feature_names = [
        "UnknownFeature"
    ]

    with pytest.raises(
        ValueError,
        match="not compatible"
    ):
        NattoguardDecisionEngine(
            predictor=predictor,
            segmenter=segmenter
        )


# ==========================================
# Test 13 — Validation errors propagate
# ==========================================

def test_invalid_input_propagates(session):

    engine, predictor, segmenter = make_engine()

    predictor.predict.side_effect = ValueError(
        "Missing features: ['Month']"
    )

    with pytest.raises(
        ValueError,
        match="Missing features"
    ):
        engine.analyze(session)

    segmenter.predict.assert_not_called()


# ==========================================
# Test 14 — Real ML model integration
# ==========================================

def test_real_model_integration():

    # Load both actual saved V2 model artifacts
    engine = NattoguardDecisionEngine(
        project_root=PROJECT_ROOT
    )

    df = pd.read_csv(DATA_PATH)
    assert not df.empty

    row = df.iloc[0].to_dict()

    # The prediction model defines the full input
    session_data = {
        name: row[name]
        for name in engine.predictor.feature_names
    }

    result = engine.analyze(session_data)

    probability = result[
        "purchase_prediction"
    ]["purchase_probability"]

    segment = result[
        "segmentation"
    ]["behavior_segment"]

    decision = result["decision"]

    assert 0.0 <= probability <= 1.0

    assert segment in {
        "Low Engagement Browsers",
        "Moderate Engagement Browsers",
        "High Engagement Browsers"
    }

    assert decision["priority"].startswith("P")
    assert decision["requires_human_review"] is True

    assert result["model_version"] == "v2"
