
"""
Nattoguard AI Revenue System V2
Automated inference tests.
"""

from pathlib import Path
import shutil

import numpy as np
import pandas as pd
import pytest

from nattoguard.inference import NattoguardPredictor


PROJECT_ROOT = Path(__file__).resolve().parents[1]

DATA_PATH = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "online_shoppers_cleaned.csv"
)


@pytest.fixture(scope="module")
def predictor():
    return NattoguardPredictor(
        project_root=PROJECT_ROOT
    )


@pytest.fixture(scope="module")
def session(predictor):
    df = pd.read_csv(DATA_PATH)
    assert not df.empty

    return df.iloc[0][
        predictor.feature_names
    ].to_dict()


# Test 1: Model loads correctly
def test_model_loading(predictor):
    assert predictor.model is not None
    assert len(predictor.feature_names) == 14
    assert predictor.threshold == 0.20


# Test 2: Valid predictions
def test_valid_prediction(predictor, session):
    result = predictor.predict(session)

    assert result["model_version"] == "v2"
    assert 0 <= result["purchase_probability"] <= 1
    assert isinstance(
        result["flagged_for_review"], bool
    )

    assert result["flagged_for_review"] == (
        result["purchase_probability"]
        >= predictor.threshold
    )


# Test 3: Reproducible predictions
def test_prediction_consistency(predictor, session):
    first = predictor.predict(session)
    second = predictor.predict(session)

    assert np.isclose(
        first["purchase_probability"],
        second["purchase_probability"],
        rtol=0,
        atol=1e-12
    )


# Test 4: Missing feature rejected
def test_missing_feature(predictor, session):
    invalid = session.copy()
    invalid.pop(predictor.feature_names[0])

    with pytest.raises(ValueError, match="Missing features"):
        predictor.predict(invalid)


# Test 5: Unexpected feature rejected
def test_extra_feature(predictor, session):
    invalid = session.copy()
    invalid["UnknownFeature"] = 123

    with pytest.raises(ValueError, match="Unexpected features"):
        predictor.predict(invalid)


# Test 6: Invalid numeric input rejected
def test_invalid_numeric(predictor, session):
    invalid = session.copy()
    invalid["ProductRelated"] = "invalid"

    with pytest.raises(ValueError, match="must be numeric"):
        predictor.predict(invalid)


# Test 7: Infinite numeric input rejected
def test_infinite_value(predictor, session):
    invalid = session.copy()
    invalid["ProductRelated"] = float("inf")

    with pytest.raises(ValueError, match="must be finite"):
        predictor.predict(invalid)


# Test 8: Corrupted artifact rejected
def test_artifact_integrity(tmp_path):
    source = PROJECT_ROOT / "models" / "v2"
    destination = tmp_path / "models" / "v2"

    destination.mkdir(parents=True)

    shutil.copy2(
        source / "model_metadata.json",
        destination / "model_metadata.json"
    )

    model_path = destination / (
        "nattoguard_calibrated_xgboost.joblib"
    )

    shutil.copy2(
        source / "nattoguard_calibrated_xgboost.joblib",
        model_path
    )

    # Modify temporary copy, not the original artifact
    with model_path.open("ab") as f:
        f.write(b"modified")

    with pytest.raises(ValueError, match="checksum mismatch"):
        NattoguardPredictor(project_root=tmp_path)
