
"""
Nattoguard AI Revenue System V2
Prediction API schemas.

Defines validated request and response contracts
for the calibrated purchase-intent model.
"""

from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
)


class PredictionRequest(BaseModel):
    """Input schema for a customer browsing session."""

    model_config = ConfigDict(
        extra="forbid",
        strict=True
    )

    # Browsing activity
    Administrative: int = Field(ge=0)
    Administrative_Duration: float = Field(
        ge=0, allow_inf_nan=False
    )

    Informational: int = Field(ge=0)
    Informational_Duration: float = Field(
        ge=0, allow_inf_nan=False
    )

    ProductRelated: int = Field(ge=0)
    ProductRelated_Duration: float = Field(
        ge=0, allow_inf_nan=False
    )

    # Session context
    SpecialDay: float = Field(
        ge=0, le=1, allow_inf_nan=False
    )

    Month: Literal[
        "Feb", "Mar", "May", "June", "Jul",
        "Aug", "Sep", "Oct", "Nov", "Dec"
    ]

    OperatingSystems: int = Field(ge=1)
    Browser: int = Field(ge=1)
    Region: int = Field(ge=1)
    TrafficType: int = Field(ge=1)

    VisitorType: Literal[
        "Returning_Visitor",
        "New_Visitor",
        "Other"
    ]

    Weekend: bool


class PredictionResponse(BaseModel):
    """Output schema for the ML prediction service."""

    model_version: str

    purchase_probability: float = Field(
        ge=0, le=1, allow_inf_nan=False
    )

    decision_threshold: float = Field(
        ge=0, le=1, allow_inf_nan=False
    )

    flagged_for_review: bool



# =====================================================
# Step 3.6C — Combined Analysis Response Schemas
# =====================================================

class SegmentationResponse(BaseModel):
    """Behavioral segmentation output."""

    model_version: Literal["v2"]

    cluster_id: int = Field(
        ge=0,
        le=2
    )

    behavior_segment: Literal[
        "Low Engagement Browsers",
        "Moderate Engagement Browsers",
        "High Engagement Browsers"
    ]

    segment_type: Literal["browsing_engagement"]


class DecisionResponse(BaseModel):
    """Experimental business recommendation."""

    priority: Literal[
        "P1 - Priority Review",
        "P2 - Engagement Review",
        "P3 - Education Candidate",
        "P4 - General Awareness"
    ]

    suggested_action: str = Field(
        min_length=1
    )

    chatbot_route: Literal[
        "checkout_support",
        "product_information",
        "product_faq",
        "general_awareness"
    ]

    rationale: str = Field(
        min_length=1
    )

    policy_version: Literal["v2-experimental-1"]

    recommendation_status: Literal["experimental"]

    requires_human_review: bool


class AnalysisResponse(BaseModel):
    """Complete AI decision-support response."""

    model_version: Literal["v2"]

    purchase_prediction: PredictionResponse

    segmentation: SegmentationResponse

    decision: DecisionResponse
