
"""
Nattoguard AI Revenue System V2

FastAPI backend for:
- Purchase-intent prediction
- Behavioral customer segmentation
- Explainable business decision support
"""

import os

from fastapi.middleware.cors import CORSMiddleware

from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request

from nattoguard.inference import NattoguardPredictor
from nattoguard.segmentation import NattoguardSegmenter
from nattoguard.decision_engine import NattoguardDecisionEngine

from nattoguard.schemas import (
    PredictionRequest,
    PredictionResponse,
    AnalysisResponse
)


import secrets

from fastapi import Depends, HTTPException
from fastapi.security import APIKeyHeader


logger = logging.getLogger(__name__)


# =====================================================
# 1. Application Lifespan
# =====================================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    # Fail closed if production authentication
    # is missing or inadequately configured.
    environment = os.getenv(
        "NATTOGUARD_ENV", "development"
    ).lower()

    configured_key = os.getenv(
        "NATTOGUARD_API_KEY", ""
    )

    if environment == "production":
        if len(configured_key) < 32:
            raise RuntimeError(
                "Production requires NATTOGUARD_API_KEY "
                "with at least 32 characters."
            )


    logger.info("Initializing Nattoguard AI services")

    # Load trusted artifacts once at startup
    predictor = NattoguardPredictor()
    segmenter = NattoguardSegmenter()

    # Verify the API input contract
    api_features = set(
        PredictionRequest.model_fields
    )

    model_features = set(
        predictor.feature_names
    )

    if api_features != model_features:
        raise RuntimeError(
            "API request schema does not match "
            "the prediction model feature schema."
        )

    # Verify shared features
    if not set(segmenter.feature_names).issubset(
        predictor.feature_names
    ):
        raise RuntimeError(
            "Segmentation features are incompatible "
            "with the prediction input schema."
        )

    # Reuse already-loaded model objects
    decision_engine = NattoguardDecisionEngine(
        predictor=predictor,
        segmenter=segmenter
    )

    app.state.predictor = predictor
    app.state.segmenter = segmenter
    app.state.decision_engine = decision_engine

    logger.info("Nattoguard AI services initialized")

    try:
        yield
    finally:
        app.state.decision_engine = None
        app.state.segmenter = None
        app.state.predictor = None

        logger.info("Nattoguard services shut down")


# =====================================================
# 2. FastAPI Application
# =====================================================

app = FastAPI(
    title="Nattoguard AI Revenue System",
    description=(
        "ML-powered decision support for "
        "e-commerce purchase-intent prediction, "
        "customer segmentation, and experimental "
        "marketing recommendations."
    ),
    version="2.0.0",
    lifespan=lifespan
)



# =====================================================
# Configurable CORS Setup
# =====================================================

def configure_cors(
    application: FastAPI,
    origins_raw: str | None = None
):
    """Configure an explicit browser-origin allowlist."""

    if origins_raw is None:
        origins_raw = os.getenv(
            "NATTOGUARD_ALLOWED_ORIGINS", ""
        )

    allowed_origins = [
        origin.strip().rstrip("/")
        for origin in origins_raw.split(",")
        if origin.strip()
    ]

    if "*" in allowed_origins:
        raise ValueError(
            "Wildcard CORS origins are not permitted."
        )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"]
    )


# Configure CORS for the actual application
configure_cors(app)



# =====================================================
# Step 3.11A — API Key Authentication
# =====================================================

api_key_header = APIKeyHeader(
    name="X-API-Key",
    auto_error=False
)


def require_api_key(
    provided_key: str | None = Depends(api_key_header)
) -> None:
    """
    Protect ML endpoints with an optional
    service-to-service API key.

    Development without a configured key remains
    compatible with existing local tests.
    """

    configured_key = os.getenv(
        "NATTOGUARD_API_KEY", ""
    )

    environment = os.getenv(
        "NATTOGUARD_ENV", "development"
    ).lower()

    if not configured_key:
        if environment == "production":
            raise HTTPException(
                status_code=503,
                detail="API authentication is not configured."
            )
        return

    if not provided_key or not secrets.compare_digest(
        provided_key,
        configured_key
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid or missing API key."
        )


# =====================================================
# 3. Health Endpoint
# =====================================================

@app.get(
    "/health",
    tags=["System"],
    summary="API Health Check"
)
def health_check():

    return {
        "status": "healthy",
        "service": "nattoguard-api",
        "version": "v2"
    }


# =====================================================
# 4. Purchase Prediction Endpoint
# =====================================================


@app.post(
    "/predict",
    response_model=PredictionResponse,
    tags=["Machine Learning"],
    summary="Predict Customer Purchase Intent",
    dependencies=[Depends(require_api_key)]
)

def predict_purchase_intent(
    session: PredictionRequest,
    request: Request
):

    predictor = request.app.state.predictor

    result = predictor.predict(
        session.model_dump()
    )

    return result


# =====================================================
# 5. Combined AI Analysis Endpoint
# =====================================================


@app.post(
    "/analyze",
    response_model=AnalysisResponse,
    tags=["AI Decision Support"],
    summary="Analyze Customer Session",
    dependencies=[Depends(require_api_key)]
)

def analyze_customer_session(
    session: PredictionRequest,
    request: Request
):
    """
    Analyze a session using both fitted ML models.

    Returns:
    - Calibrated purchase probability
    - Browsing engagement segment
    - Experimental decision priority
    - Suggested action and rationale

    Recommendations require human review.
    """

    engine = request.app.state.decision_engine

    session_data = session.model_dump()

    result = engine.analyze(session_data)

    return result
