# Nattoguard AI Revenue System

AI-powered customer intent prediction, customer segmentation, decision engine, and chatbot prototype for Nattoguard business optimization.

## Project Overview

This project demonstrates how AI tools can support business efficiency and growth using Nattoguard, a gastrointestinal health supplement, as the reference product.

The solution combines data analysis, machine learning, customer segmentation, a business decision engine, supplement-specific insight routing, and a Streamlit chatbot prototype.

Rather than using AI only as a content generation tool, this project shows how AI can support real business decisions by turning customer behavior into campaign priorities, marketing recommendations, and product-aware chatbot guidance.


## Project Status

**V2 — Tested ML Backend**

Nattoguard V2 extends the original prototype with
a modular machine learning and decision-support backend.

Current V2 capabilities:

- Calibrated XGBoost purchase-intent prediction
- K-Means behavioral customer segmentation
- Explainable rule-based marketing recommendations
- FastAPI endpoints: `/health`, `/predict`, and `/analyze`
- Pydantic input validation
- Saved model artifacts with SHA-256 integrity verification
- 51 automated tests passing locally

The original Streamlit chatbot remains available as
the V1 prototype.

The Next.js frontend, CI/CD automation, and Docker
deployment are planned development stages.

## Model Documentation

The V2 machine learning components are documented
through individual model cards.

- [Purchase Intent Prediction V2](docs/models/purchase_intent_v2.md)
- [Behavioral Segmentation V2](docs/models/behavior_segmentation_v2.md)

These model cards cover:

- Intended use and limitations
- Dataset and preprocessing
- Model development and evaluation
- Reproducibility and artifact integrity
- Risks and future validation requirements

The models are development prototypes trained on
public e-commerce data, not real Nattoguard customers.


## Business Objective

The project aims to help a business:

* Understand customer browsing behavior
* Predict customer purchase intent
* Segment customers into behavior-based groups
* Recommend campaign priorities and marketing channels
* Provide product-aware chatbot guidance
* Support customer service automation
* Improve marketing and conversion decision-making


## Key Business Areas Covered

The project explores the following potential
business applications.

| Business Area | Implemented Capability | Status |
|---|---|---|
| Conversion Analysis | Calibrated purchase-intent estimation | V2 implemented |
| Customer Analytics | Behavioral engagement segmentation | V2 implemented |
| Marketing Decision Support | Explainable priority recommendations | V2 experimental |
| Customer Guidance | Rule-based Streamlit chatbot | V1 prototype |
| Interactive Dashboard | Customer analysis and visualization | Planned |
| Campaign Automation | Integration with business marketing systems | Not implemented |

The implemented system provides analytical
outputs and advisory recommendations.

It does not automatically contact customers,
execute marketing campaigns, or demonstrate
measured commercial uplift.

## Main Features

Nattoguard AI Revenue System V2 provides a modular machine learning backend for customer behavior analysis and experimental business decision support. It extends the original V1 exploratory analysis and Streamlit chatbot prototype.

### 1. Data Understanding and Exploratory Analysis

The project uses the Online Shoppers Purchasing Intention Dataset to investigate browsing behavior and purchasing outcomes.

Exploratory analysis covers:

- Purchase and non-purchase distributions
- Administrative, informational, and product-related browsing activity
- Session duration and engagement patterns
- Contextual features and visitor characteristics
- Feature relationships with the purchase outcome

The cleaned dataset contains 12,205 browsing sessions, with 9,764 development observations and 2,441 reserved holdout observations.

### 2. Calibrated Purchase-Intent Prediction

The V2 prediction component uses an XGBoost classifier with sigmoid probability calibration.

Logistic Regression, Random Forest, and XGBoost were compared during development. The selected V2 model uses 14 input features and excludes PageValues, BounceRates, and ExitRates because their availability at inference time was not sufficiently verified.

Key reserved holdout results:

- ROC-AUC: 0.7671
- Average Precision: 0.3372
- F1-score: 0.4113
- Recall: 0.6309
- Brier Score: 0.1166

The classification threshold is 0.20, selected using development classification performance rather than marketing profitability.

### 3. Behavioral Customer Segmentation

V2 implements K-Means clustering using six behavioral features, log1p transformation, and standard scaling.

The selected three-cluster configuration produces:

- **Low Engagement Browsers:** 47.4%
- **Moderate Engagement Browsers:** 34.2%
- **High Engagement Browsers:** 18.4%

The segmentation achieved a development silhouette score of 0.4245 and mean resampling Adjusted Rand Index of 0.9982.

These groups describe session engagement patterns rather than actual customer value or purchasing likelihood.

### 4. Explainable Business Decision Engine

The decision engine combines calibrated purchase-intent predictions with behavioral segmentation.

It generates four experimental priority categories:

- P1 — Priority Review
- P2 — Engagement Review
- P3 — Education Candidate
- P4 — General Awareness

Each analysis includes a suggested action, chatbot route, human-readable rationale, policy version, and human-review requirement.

These are transparent, rule-based recommendations. They are not autonomous marketing decisions, and no revenue uplift has been established.

### 5. FastAPI Backend and Automated Testing

V2 exposes the trained models through a modular FastAPI application.

The backend provides three endpoints:

- `GET /health` — Application health check
- `POST /predict` — Calibrated purchase-intent prediction
- `POST /analyze` — Combined prediction, segmentation, and decision analysis

Pydantic schemas validate incoming session data and structure API responses.

The application also includes saved model artifacts, metadata, and SHA-256 integrity checks.

A local automated regression suite has passed 51 tests covering model inference, segmentation, business decision rules, input validation, and API integration.

### 6. Original Streamlit Chatbot Prototype (V1)

The original project retains a Streamlit-based demonstration featuring customer intent information, campaign recommendations, and supplement-oriented response routing.

Its chatbot uses structured, rule-based responses rather than a large language model.

V1 and V2 should be treated as distinct development stages. The original Streamlit interface has not yet been migrated to the V2 FastAPI decision service.

A new Next.js and TypeScript frontend is planned to provide an interactive customer analysis dashboard and an integrated chatbot experience using the V2 backend.


## Project Structure

The repository contains the original V1 exploratory
prototype and the modular V2 machine learning backend.

```text
Nattoguard-AI-Revenue-System/
│
├── app/
│   └── chatbot_demo.py
│
├── data/
│   └── processed/
│       └── online_shoppers_cleaned.csv
│
├── docs/
│   └── models/
│       ├── purchase_intent_v2.md
│       └── behavior_segmentation_v2.md
│
├── models/
│   └── v2/
│       ├── nattoguard_calibrated_xgboost.joblib
│       ├── nattoguard_behavior_kmeans.joblib
│       ├── model_metadata.json
│       └── behavior_segment_metadata.json
│
├── notebooks/
│   ├── 01_data_understanding.ipynb
│   ├── 02_eda_analysis.ipynb
│   ├── 03_conversion_prediction.ipynb
│   ├── 04_customer_segmentation.ipynb
│   ├── 05_decision_engine.ipynb
│   ├── 06_healthsea_supplement_insights.ipynb
│   └── 07_v2_customer_segmentation.ipynb
│
├── src/
│   └── nattoguard/
│       ├── __init__.py
│       ├── inference.py
│       ├── segmentation.py
│       ├── decision_engine.py
│       ├── schemas.py
│       └── api.py
│
├── tests/
│   ├── test_inference.py
│   ├── test_segmentation.py
│   ├── test_decision_engine.py
│   └── test_api.py
│
├── outputs/
│   ├── Figures/
│   ├── chatbot_inputs/
│   ├── model_results/
│   └── slide_assets/
│
├── .gitignore
├── README.md
├── requirements.txt
├── requirements-backend.txt
├── requirements-dev.txt
└── requirements-lock.txt
```

The `src/nattoguard/` package contains the V2 backend
implementation.

The `models/v2/` directory contains the serialized
machine learning pipelines and their metadata.

The `tests/` directory contains automated tests for
model inference, segmentation, business decision
rules, and FastAPI integration.

The original `app/` directory retains the V1
Streamlit chatbot demonstration.


## Data Note

The full raw Healthsea source folder was not uploaded because it contained large source files and assets that are not required to run the final prototype.

Instead, this repository includes:

* The notebook that documents how the Healthsea-style supplement routes were created
* The processed supplement insight outputs used by the chatbot
* The final chatbot input files required to run the Streamlit demo

This keeps the repository clean, lightweight, and focused on the final working prototype.



## Running the V2 FastAPI Backend

The V2 backend provides purchase-intent prediction,
behavioral segmentation, and experimental business
decision support through a REST API.

### Prerequisites

- Python 3.13
- Git
- A compatible Python package environment
- The saved V2 model artifacts included in the repository

The model development environment used Python 3.13.7.
Dependencies are specified in the repository's
requirements files.

### 1. Clone the Repository

```powershell
git clone https://github.com/mishaalali-hub/Nattoguard-AI-Revenue-System.git

cd Nattoguard-AI-Revenue-System

git switch feature/ml-validation
```

The feature branch contains the V2 implementation
while it is under development.

### 2. Create a Virtual Environment

```powershell
python -m venv .venv
```

### 3. Install Dependencies

On Windows PowerShell:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
```

The development requirements include the backend
dependencies and automated testing tools.

### 4. Run Automated Tests

```powershell
$env:PYTHONPATH = (Resolve-Path .\src).Path

.\.venv\Scripts\python.exe -m pytest -q tests/
```

The verified development test suite contains
51 automated tests.

The tests check model loading, inference
consistency, input validation, model integrity,
business rules, and API endpoints.

### 5. Start the FastAPI Server

```powershell
.\.venv\Scripts\python.exe -m uvicorn nattoguard.api:app --app-dir src --host 127.0.0.1 --port 8000
```

When the server starts successfully, open:

- http://127.0.0.1:8000/docs
- http://127.0.0.1:8000/health

The `/docs` page provides interactive Swagger
documentation for the API.

### 6. Available Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check API availability |
| POST | `/predict` | Generate a calibrated purchase probability |
| POST | `/analyze` | Generate combined ML and decision-support outputs |

Both POST endpoints accept the same validated
14-feature browsing-session request.

The `/analyze` response additionally includes
a behavioral engagement segment and an
experimental rule-based recommendation.

### Deployment Status

V2 currently runs as a local development backend.

Authentication, production deployment,
monitoring, containerization, and live data
integration remain future development tasks.


## How to Run the Original V1 Chatbot Demo

The V1 Streamlit chatbot is retained as an earlier
project demonstration.

It uses the original prototype dependencies in
`requirements.txt` and should be run in a separate
virtual environment from the V2 backend.

The V1 chatbot is rule-based and is not yet
integrated with the V2 FastAPI decision engine.



## Key Outputs

Nattoguard AI Revenue System provides two distinct
sets of outputs: V2 machine learning services and
the original V1 exploratory prototype.

### V2 Machine Learning Outputs

**Purchase-Intent Prediction**

- Calibrated purchase probability
- Classification threshold
- Customer-session review flag
- Model version

**Behavioral Segmentation**

- Predicted cluster ID
- Low, moderate, or high engagement label
- Segmentation model version

**Explainable Decision Support**

- Experimental marketing priority (P1-P4)
- Suggested business action
- Chatbot response route
- Human-readable decision rationale
- Policy version and review requirement

### Engineering Deliverables

- Serialized XGBoost and K-Means pipelines
- Model metadata and SHA-256 checksums
- Reusable Python inference services
- FastAPI REST endpoints
- Pydantic request and response schemas
- Automated unit and integration tests
- Model development and evaluation notebooks
- Individual model documentation

The V2 backend has passed 51 automated tests in
the local development environment.

### Original V1 Deliverables

The repository also retains:

- Exploratory data analysis charts
- Earlier conversion-model comparisons
- Customer-segmentation visualizations
- Marketing decision outputs
- Supplement-oriented chatbot response routes
- Streamlit chatbot prototype

V1 results and business rules should not be
confused with those of the revised V2 system.

## Business Value

Nattoguard AI Revenue System demonstrates how
machine learning can support more structured
e-commerce customer analysis.

The prototype investigates three complementary
capabilities.

### 1. Purchase-Intent Analysis

The calibrated classifier estimates the likelihood
of a purchase outcome from session-level features.

These predictions can support research into
customer-prioritization strategies and help
analysts understand differences in browsing
behavior.

### 2. Behavioral Customer Understanding

The segmentation model organizes browsing sessions
into interpretable engagement groups.

This helps distinguish levels of product
exploration and information-seeking activity.

The segments describe session behavior rather
than verified customer value.

### 3. Explainable Business Recommendations

The decision engine combines purchase probabilities
and engagement segments to produce transparent
marketing recommendations.

Each recommendation includes a rationale and
requires human review.

This demonstrates how ML outputs can be translated
into structured business decision-support workflows.

### Business Impact Status

The application has not been evaluated using
live Nattoguard customer traffic.

No actual conversion-rate improvement, revenue
increase, campaign uplift, or marketing cost
reduction has been measured.

The project's demonstrated value is therefore
technical feasibility, model evaluation, and
decision-support functionality rather than
proven commercial impact.

## Limitations

### Data and Generalization

- Models use a public e-commerce benchmark,
  not actual Nattoguard customer records.
- The source data contains browsing sessions
  rather than verified unique customers.
- Performance may differ substantially in
  another e-commerce environment.
- External validation has not been completed.

### Model Performance

- The XGBoost classifier has limited positive
  predictive precision.
- The selected classification threshold is
  based on development F1 performance rather
  than business economics.
- The calibration results reflect retrospective
  evaluation and may change under distribution
  shift.
- Behavioral clustering does not establish
  purchasing intent or customer monetary value.

### Operational Limitations

- Real-time feature availability and collection
  timing have not been fully verified.
- The backend currently uses offline-trained
  model artifacts.
- The decision rules remain experimental.
- Production authentication, authorization,
  monitoring, and operational safeguards are
  not yet implemented.
- The Next.js frontend and Docker packaging
  are planned but not yet completed.

### Chatbot and Product Guidance

The original Streamlit chatbot is rule-based
and does not currently use a large language model.

Its product-guidance content is illustrative
and must not be interpreted as personalized
medical advice or independently verified
product efficacy information.

The V1 chatbot is not yet integrated with
the V2 FastAPI backend.

## Future Improvements

### Backend Engineering

- GitHub Actions automated CI testing
- Docker containerization
- Secure environment configuration
- Production-oriented API error handling
- Dependency and artifact management
- Structured logging and monitoring

### Machine Learning

- External model validation
- Time-aware evaluation
- Feature-availability verification
- Data and prediction drift monitoring
- Calibration reassessment
- Business-cost-based threshold optimization
- Controlled experiments to evaluate
  recommendation effectiveness

### Frontend and Application

A new Next.js and TypeScript frontend is planned.

The intended application will include:

- Interactive customer-analysis dashboard
- Purchase-probability visualization
- Behavioral engagement breakdown
- Decision-priority explanations
- Customer-session analysis interface
- Integrated customer guidance chatbot
- Responsive and accessible interface design

### Long-Term Integration

Potential future integrations include:

- Appropriate website analytics data
- Consented customer and CRM information
- Verified product knowledge sources
- Business reporting systems
- Carefully controlled marketing workflows

Future LLM integration may be explored for
customer support, with appropriate retrieval,
safety controls, and evaluation.

No LLM-powered functionality is claimed
for the current V2 backend.

## Conclusion

Nattoguard AI Revenue System demonstrates
the development of an applied machine learning
and decision-support application.

The V2 implementation combines calibrated
XGBoost purchase-intent prediction, interpretable
K-Means behavioral segmentation, and transparent
rule-based business recommendations.

These components are delivered through reusable
Python modules and a FastAPI backend supported
by automated testing and model documentation.

The project illustrates practical AI engineering
skills across model development, evaluation,
serialization, inference, API integration,
software testing, and reproducibility.

The system remains a development prototype,
with further work required before deployment
on real business data.

The next engineering priorities are CI/CD,
Docker packaging, production-readiness review,
and development of a professional Next.js
frontend and chatbot interface.

