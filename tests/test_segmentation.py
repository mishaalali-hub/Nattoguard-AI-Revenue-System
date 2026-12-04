
"""
Nattoguard AI Revenue System V2
Automated segmentation service tests.
"""

from pathlib import Path
import shutil

import pandas as pd
import pytest

from nattoguard.segmentation import NattoguardSegmenter

PROJECT_ROOT = Path(__file__).resolve().parents[1]

DATA_PATH = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "online_shoppers_cleaned.csv"
)

# ==========================================
# Fixtures
# ==========================================

@pytest.fixture(scope="module")
def segmenter():
    return NattoguardSegmenter(
        project_root=PROJECT_ROOT
    )

@pytest.fixture(scope="module")
def session():
    df = pd.read_csv(DATA_PATH)
    assert not df.empty
    return df.iloc[0].to_dict()

# ==========================================
# 1. Model initialization
# ==========================================

def test_model_loading(segmenter):
    assert segmenter.model is not None
    assert len(segmenter.feature_names) == 6
    assert segmenter.model.named_steps[
        "kmeans"
    ].n_clusters == 3
    assert len(segmenter.cluster_to_segment) == 3

# ==========================================
# 2. Valid prediction response
# ==========================================

def test_valid_segmentation(segmenter, session):
    result = segmenter.predict(session)

    assert result["model_version"] == "v2"
    assert result["cluster_id"] in {0, 1, 2}

    assert result["behavior_segment"] in {
        "Low Engagement Browsers",
        "Moderate Engagement Browsers",
        "High Engagement Browsers"
    }

    assert result["segment_type"] == "browsing_engagement"

# ==========================================
# 3. Prediction matches fitted pipeline
# ==========================================

def test_prediction_matches_pipeline(segmenter, session):

    features = pd.DataFrame(
        [{
            feature: session[feature]
            for feature in segmenter.feature_names
        }],
        columns=segmenter.feature_names
    )

    expected = int(
        segmenter.model.predict(features)[0]
    )

    result = segmenter.predict(session)

    assert result["cluster_id"] == expected
    assert result["behavior_segment"] == (
        segmenter.cluster_to_segment[expected]
    )

# ==========================================
# 4. Prediction consistency
# ==========================================

def test_prediction_consistency(segmenter, session):
    first = segmenter.predict(session)
    second = segmenter.predict(session)

    assert first == second

# ==========================================
# 5. Missing feature
# ==========================================

def test_missing_feature(segmenter, session):
    invalid = session.copy()
    invalid.pop("ProductRelated")

    with pytest.raises(
        ValueError,
        match="Missing behavioral features"
    ):
        segmenter.predict(invalid)

# ==========================================
# 6. Negative browsing duration
# ==========================================

def test_negative_duration(segmenter, session):
    invalid = session.copy()
    invalid["ProductRelated_Duration"] = -100

    with pytest.raises(
        ValueError,
        match="cannot be negative"
    ):
        segmenter.predict(invalid)

# ==========================================
# 7. Infinite numerical value
# ==========================================

def test_nonfinite_value(segmenter, session):
    invalid = session.copy()
    invalid["ProductRelated_Duration"] = float("inf")

    with pytest.raises(
        ValueError,
        match="must be finite"
    ):
        segmenter.predict(invalid)

# ==========================================
# 8. Fractional page count
# ==========================================

def test_fractional_page_count(segmenter, session):
    invalid = session.copy()
    invalid["ProductRelated"] = 4.5

    with pytest.raises(
        ValueError,
        match="must be an integer"
    ):
        segmenter.predict(invalid)

# ==========================================
# 9. Nonnumeric input
# ==========================================

def test_invalid_numeric_input(segmenter, session):
    invalid = session.copy()
    invalid["Administrative_Duration"] = "invalid"

    with pytest.raises(
        ValueError,
        match="must be numeric"
    ):
        segmenter.predict(invalid)

# ==========================================
# 10. Artifact integrity
# ==========================================

def test_modified_artifact_rejected(tmp_path):

    source = PROJECT_ROOT / "models" / "v2"
    destination = tmp_path / "models" / "v2"

    destination.mkdir(parents=True)

    shutil.copy2(
        source / "behavior_segment_metadata.json",
        destination / "behavior_segment_metadata.json"
    )

    model_path = (
        destination /
        "nattoguard_behavior_kmeans.joblib"
    )

    shutil.copy2(
        source / "nattoguard_behavior_kmeans.joblib",
        model_path
    )

    # Alter only the temporary artifact
    with model_path.open("ab") as file:
        file.write(b"modified")

    with pytest.raises(
        ValueError,
        match="checksum mismatch"
    ):
        NattoguardSegmenter(
            project_root=tmp_path
        )