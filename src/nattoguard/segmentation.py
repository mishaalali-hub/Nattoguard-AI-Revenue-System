
"""
Nattoguard AI Revenue System V2

Reusable customer behavioral segmentation service.

Loads the fitted log-transformed K-Means pipeline
and assigns browsing engagement segments.
"""

from pathlib import Path
from collections.abc import Mapping
from numbers import Real

import hashlib
import json
import math

import joblib
import numpy as np
import pandas as pd


class NattoguardSegmenter:
    """Predict browsing engagement segments."""

    def __init__(self, project_root=None):

        self.project_root = (
            Path(project_root)
            if project_root is not None
            else Path(__file__).resolve().parents[2]
        )

        model_dir = (
            self.project_root / "models" / "v2"
        )

        model_path = (
            model_dir /
            "nattoguard_behavior_kmeans.joblib"
        )

        metadata_path = (
            model_dir /
            "behavior_segment_metadata.json"
        )

        # 1. Verify required files

        if not model_path.is_file():
            raise FileNotFoundError(
                f"Segmentation model missing: {model_path}"
            )

        if not metadata_path.is_file():
            raise FileNotFoundError(
                f"Segmentation metadata missing: {metadata_path}"
            )

        # 2. Load metadata

        with metadata_path.open(
            "r",
            encoding="utf-8"
        ) as file:
            metadata = json.load(file)

        # 3. Verify artifact integrity

        actual_hash = hashlib.sha256(
            model_path.read_bytes()
        ).hexdigest()

        if actual_hash != metadata["artifact_sha256"]:
            raise ValueError(
                "Segmentation artifact checksum mismatch."
            )

        # Only load trusted, locally generated artifacts
        artifact = joblib.load(model_path)

        # 4. Restore fitted pipeline

        self.model = artifact["model"]

        self.feature_names = list(
            metadata["feature_names"]
        )

        self.cluster_to_segment = {
            int(key): value
            for key, value in (
                metadata["cluster_to_segment"].items()
            )
        }

        if artifact["feature_names"] != self.feature_names:
            raise ValueError(
                "Segmentation feature metadata mismatch."
            )

        if (
            artifact["cluster_to_segment"]
            != self.cluster_to_segment
        ):
            raise ValueError(
                "Segmentation label mapping mismatch."
            )

        if len(self.feature_names) != 6:
            raise ValueError(
                "Expected exactly six behavioral features."
            )

        if self.model.named_steps["kmeans"].n_clusters != 3:
            raise ValueError(
                "Expected a three-cluster segmentation model."
            )

    # =========================================
    # Input validation
    # =========================================

    def _validate_input(self, session):

        if not isinstance(session, Mapping):
            raise TypeError(
                "Session must be a dictionary."
            )

        missing = [
            feature
            for feature in self.feature_names
            if feature not in session
        ]

        if missing:
            raise ValueError(
                f"Missing behavioral features: {missing}"
            )

        validated = {}

        count_features = {
            "Administrative",
            "Informational",
            "ProductRelated"
        }

        for feature in self.feature_names:

            value = session[feature]

            if (
                isinstance(value, (bool, np.bool_))
                or not isinstance(value, (Real, np.number))
            ):
                raise ValueError(
                    f"{feature} must be numeric."
                )

            try:
                numeric_value = float(value)
            except (TypeError, ValueError, OverflowError):
                raise ValueError(
                    f"{feature} must be numeric."
                ) from None

            if not math.isfinite(numeric_value):
                raise ValueError(
                    f"{feature} must be finite."
                )

            if numeric_value < 0:
                raise ValueError(
                    f"{feature} cannot be negative."
                )

            if feature in count_features:

                if not numeric_value.is_integer():
                    raise ValueError(
                        f"{feature} must be an integer."
                    )

                numeric_value = int(numeric_value)

            validated[feature] = numeric_value

        return pd.DataFrame(
            [validated],
            columns=self.feature_names
        )

    # =========================================
    # Behavioral segmentation
    # =========================================

    def predict(self, session):
        """Return the predicted engagement segment."""

        features = self._validate_input(session)

        cluster_id = int(
            self.model.predict(features)[0]
        )

        segment = self.cluster_to_segment.get(
            cluster_id
        )

        if segment is None:
            raise ValueError(
                f"Unknown cluster ID: {cluster_id}"
            )

        return {
            "model_version": "v2",
            "cluster_id": cluster_id,
            "behavior_segment": segment,
            "segment_type": "browsing_engagement"
        }
