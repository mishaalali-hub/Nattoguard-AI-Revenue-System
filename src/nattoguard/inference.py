
"""
Nattoguard AI Revenue System V2
Reusable, validated machine learning inference.
"""

from pathlib import Path
from collections.abc import Mapping
import hashlib
import json
import math

import joblib
import pandas as pd


class NattoguardPredictor:
    """Load and serve the calibrated purchase-intent model."""

    def __init__(self, project_root=None):

        self.project_root = (
            Path(project_root)
            if project_root is not None
            else Path(__file__).resolve().parents[2]
        )

        model_dir = self.project_root / "models" / "v2"

        model_path = (
            model_dir / "nattoguard_calibrated_xgboost.joblib"
        )

        metadata_path = model_dir / "model_metadata.json"

        if not model_path.is_file():
            raise FileNotFoundError(
                f"Model artifact not found: {model_path}"
            )

        if not metadata_path.is_file():
            raise FileNotFoundError(
                f"Model metadata not found: {metadata_path}"
            )

        with metadata_path.open(
            "r", encoding="utf-8"
        ) as file:
            self.metadata = json.load(file)

        # Verify the model checksum before loading
        actual_hash = hashlib.sha256(
            model_path.read_bytes()
        ).hexdigest()

        if actual_hash != self.metadata["model_sha256"]:
            raise ValueError(
                "Model artifact checksum mismatch."
            )

        # Load only trusted, locally generated model files
        artifact = joblib.load(model_path)

        self.model = artifact["model"]
        self.feature_names = list(
            self.metadata["feature_names"]
        )
        self.input_schema = self.metadata["input_schema"]
        self.threshold = float(
            self.metadata["classification_threshold"]
        )

        if artifact["feature_names"] != self.feature_names:
            raise ValueError(
                "Model feature metadata mismatch."
            )

        if artifact["threshold"] != self.threshold:
            raise ValueError(
                "Model threshold mismatch."
            )

        if list(self.model.classes_) != [0, 1]:
            raise ValueError(
                "Unexpected model class ordering."
            )

    def _validate_input(self, session):
        """Validate the required 14 session features."""

        if not isinstance(session, Mapping):
            raise TypeError(
                "Session input must be a dictionary."
            )

        expected = set(self.feature_names)
        provided = set(session.keys())

        missing = expected - provided
        extra = provided - expected

        if missing:
            raise ValueError(
                f"Missing features: {sorted(missing)}"
            )

        if extra:
            raise ValueError(
                f"Unexpected features: {sorted(extra)}"
            )

        validated = {}

        for feature in self.feature_names:

            value = session[feature]
            dtype = self.input_schema[feature]

            if value is None or isinstance(
                value, (list, tuple, dict)
            ):
                raise ValueError(
                    f"Invalid value for {feature}"
                )

            if dtype in ("bool", "boolean"):

                if isinstance(value, str):
                    if value.lower() == "true":
                        value = True
                    elif value.lower() == "false":
                        value = False
                    else:
                        raise ValueError(
                            f"{feature} must be boolean."
                        )
                elif value not in (True, False, 0, 1):
                    raise ValueError(
                        f"{feature} must be boolean."
                    )

                validated[feature] = bool(value)

            elif dtype.startswith(
                ("int", "uint", "float")
            ):

                if isinstance(value, bool):
                    raise ValueError(
                        f"{feature} must be numeric."
                    )

                try:
                    numeric_value = float(value)
                except (TypeError, ValueError):
                    raise ValueError(
                        f"{feature} must be numeric."
                    ) from None

                if not math.isfinite(numeric_value):
                    raise ValueError(
                        f"{feature} must be finite."
                    )

                if dtype.startswith(("int", "uint")):
                    if not numeric_value.is_integer():
                        raise ValueError(
                            f"{feature} must be an integer."
                        )

                    numeric_value = int(numeric_value)

                validated[feature] = numeric_value

            else:
                if not isinstance(value, str):
                    raise ValueError(
                        f"{feature} must be a string."
                    )

                validated[feature] = value

        return pd.DataFrame(
            [validated],
            columns=self.feature_names
        )

    def predict(self, session):
        """Generate a calibrated purchase-intent prediction."""

        features = self._validate_input(session)

        probability = float(
            self.model.predict_proba(features)[0, 1]
        )

        return {
            "model_version": "v2",
            "purchase_probability": probability,
            "decision_threshold": self.threshold,
            "flagged_for_review": bool(
                probability >= self.threshold
            )
        }
