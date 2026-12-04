
"""
Nattoguard AI Revenue System V2
Combined AI Decision Engine.

Combines calibrated purchase-intent predictions
with behavioral customer segmentation.

Marketing recommendations are experimental,
rule-based suggestions for human review.
"""

from nattoguard.inference import NattoguardPredictor
from nattoguard.segmentation import NattoguardSegmenter


class NattoguardDecisionEngine:
    """Orchestrate prediction, segmentation and decisions."""

    POLICY_VERSION = "v2-experimental-1"

    def __init__(
        self,
        predictor=None,
        segmenter=None,
        project_root=None
    ):
        # Dependency injection allows isolated testing.
        self.predictor = (
            predictor
            if predictor is not None
            else NattoguardPredictor(
                project_root=project_root
            )
        )

        self.segmenter = (
            segmenter
            if segmenter is not None
            else NattoguardSegmenter(
                project_root=project_root
            )
        )

        # The segmentation inputs must be available
        # within the prediction model's input contract.
        if not set(self.segmenter.feature_names).issubset(
            self.predictor.feature_names
        ):
            raise ValueError(
                "Segmentation features are not compatible "
                "with the prediction input schema."
            )

    @staticmethod
    def _assign_decision(flagged, behavior_segment):
        """
        Apply transparent, provisional marketing rules.

        These rules do not establish campaign uplift
        or justify automatically contacting customers.
        """

        valid_segments = {
            "Low Engagement Browsers",
            "Moderate Engagement Browsers",
            "High Engagement Browsers"
        }

        if behavior_segment not in valid_segments:
            raise ValueError(
                f"Unsupported segment: {behavior_segment}"
            )

        high_engagement = (
            behavior_segment == "High Engagement Browsers"
        )

        # P1: Flagged and highly engaged
        if flagged and high_engagement:
            return {
                "priority": "P1 - Priority Review",
                "suggested_action": (
                    "Review whether optional checkout "
                    "assistance would be appropriate."
                ),
                "chatbot_route": "checkout_support",
                "rationale": (
                    "The purchase-intent score meets the "
                    "provisional review threshold, and "
                    "the session shows high engagement."
                )
            }

        # P2: Flagged with other engagement levels
        if flagged:
            return {
                "priority": "P2 - Engagement Review",
                "suggested_action": (
                    "Consider offering relevant product "
                    "information or answering questions."
                ),
                "chatbot_route": "product_information",
                "rationale": (
                    "The purchase-intent score meets the "
                    "provisional review threshold, while "
                    "engagement is not in the highest group."
                )
            }

        # P3: Not flagged, but some engagement
        if behavior_segment in {
            "Moderate Engagement Browsers",
            "High Engagement Browsers"
        }:
            return {
                "priority": "P3 - Education Candidate",
                "suggested_action": (
                    "Offer access to product FAQs and "
                    "educational information."
                ),
                "chatbot_route": "product_faq",
                "rationale": (
                    "The purchase-intent score is below "
                    "the review threshold, but browsing "
                    "activity shows moderate or high "
                    "engagement."
                )
            }

        # P4: Lower score and lower engagement
        return {
            "priority": "P4 - General Awareness",
            "suggested_action": (
                "Provide general product information "
                "when requested."
            ),
            "chatbot_route": "general_awareness",
            "rationale": (
                "The purchase-intent score is below "
                "the review threshold and the session "
                "has lower browsing engagement."
            )
        }

    def analyze(self, session):
        """
        Analyze a customer browsing session.

        Returns both ML outputs and an explainable,
        experimental marketing recommendation.
        """

        # 1. Purchase-intent prediction
        prediction = self.predictor.predict(session)

        # 2. Behavioral segmentation
        segmentation = self.segmenter.predict(session)

        # 3. Check model version compatibility
        if (
            prediction["model_version"]
            != segmentation["model_version"]
        ):
            raise ValueError(
                "Prediction and segmentation "
                "model versions do not match."
            )

        # 4. Apply the decision policy
        decision = self._assign_decision(
            flagged=prediction["flagged_for_review"],
            behavior_segment=segmentation[
                "behavior_segment"
            ]
        )

        decision.update({
            "policy_version": self.POLICY_VERSION,
            "recommendation_status": "experimental",
            "requires_human_review": True
        })

        # 5. Structured output
        return {
            "model_version": "v2",
            "purchase_prediction": prediction,
            "segmentation": segmentation,
            "decision": decision
        }
