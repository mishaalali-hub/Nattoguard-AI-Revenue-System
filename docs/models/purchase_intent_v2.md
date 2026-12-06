
# Model Card — Purchase Intent Prediction V2

## 1. Model Overview

**Project:** Nattoguard AI Revenue System  
**Model:** Calibrated XGBoost Classifier  
**Version:** V2  
**Status:** Evaluated development prototype  
**Task:** Binary purchase-intent classification

The model estimates the probability that an
e-commerce browsing session will result in
a purchase.

It serves as one component of an experimental
AI-assisted business decision-support system.

## 2. Intended Use

The model is designed for:

- Retrospective e-commerce session analysis
- Purchase-intent prediction demonstrations
- Experimental customer-prioritization research
- Integration with the Nattoguard V2 FastAPI backend

The model is not validated for automated
marketing deployment or live Nattoguard
customer decision-making.

Predictions require appropriate human
interpretation.

## 3. Training Data

**Dataset:** Online Shoppers Purchasing
Intention Dataset

**Data type:** E-commerce browsing sessions

**Target:** Revenue (binary)

**Cleaned dataset:** 12,205 sessions

**Development partition:** 9,764 sessions

**Reserved holdout:** 2,441 sessions

The dataset contains session-level browsing
and contextual features.

It does not contain actual Nattoguard
customer records.

## 4. Feature Configuration

The V2 model uses 14 input features.

Behavioral features:

- Administrative
- Administrative_Duration
- Informational
- Informational_Duration
- ProductRelated
- ProductRelated_Duration

Contextual features:

- SpecialDay
- Month
- OperatingSystems
- Browser
- Region
- TrafficType
- VisitorType
- Weekend

The features PageValues, BounceRates,
and ExitRates were excluded from the
deployment-constrained configuration
because their inference-time availability
was not sufficiently verified.

The timing and availability of remaining
session-activity features must also be
established before real-time use.

## 5. Development Methodology

The development process included:

1. Data-quality inspection and cleaning
2. Class-distribution analysis
3. Logistic Regression benchmarking
4. Random Forest benchmarking
5. XGBoost benchmarking
6. Feature-availability assessment
7. Probability calibration
8. Decision-threshold evaluation
9. Cross-validation
10. Reserved holdout evaluation

The selected model uses sigmoid probability
calibration with three-fold internal
calibration cross-validation.

The classification threshold is 0.20.

This threshold was selected based on
development classification performance,
not measured marketing profitability.

## 6. Cross-Validation Results

Five-fold development cross-validation
results for the calibrated model:

| Metric | Mean | Standard deviation |
|--------|-----:|-------------------:|
| ROC-AUC | 0.7606 | 0.0154 |
| Average Precision | 0.3577 | 0.0309 |
| Brier Score | 0.1167 | 0.0029 |
| Log Loss | 0.3752 | 0.0078 |

These measurements summarize internal
development-data performance.

## 7. Reserved Holdout Performance

| Metric | Score |
|--------|------:|
| Accuracy | 0.7173 |
| Precision | 0.3051 |
| Recall | 0.6309 |
| F1-score | 0.4113 |
| ROC-AUC | 0.7671 |
| Average Precision | 0.3372 |
| Brier Score | 0.1166 |
| Log Loss | 0.3729 |

The observed holdout purchase rate
was approximately 15.65%.

The constant-probability baseline
Brier score was approximately 0.132.

The calibrated model achieved a lower
Brier score than this baseline.

## 8. Confusion Matrix

At the selected threshold of 0.20:

| Outcome | Count |
|---------|------:|
| True Negatives | 1,510 |
| False Positives | 549 |
| False Negatives | 141 |
| True Positives | 241 |

The model identifies approximately 63%
of observed purchase sessions but has
relatively low positive predictive precision.

A substantial proportion of flagged sessions
did not result in purchases.

The model is therefore more appropriate
for research and human-reviewed prioritization
than automatic customer targeting.

## 9. Calibration

The model uses sigmoid calibration.

Calibration was assessed using:

- Brier score
- Log loss
- Predicted versus observed purchase rates
- Reliability analysis by probability range

Calibration improves the interpretation
of predicted probabilities on the evaluated
dataset but does not guarantee accurate
probabilities after deployment or
under distribution shift.

## 10. Inference and Reproducibility

Serialized model:

models/v2/nattoguard_calibrated_xgboost.joblib

Metadata:

models/v2/model_metadata.json

The inference service checks the
SHA-256 checksum before loading the
saved artifact.

The model is exposed through:

- POST /predict
- POST /analyze

The application preserves the required
14-feature input contract.

Serialized model files must only be
loaded from trusted sources.

## 11. Known Limitations

- Training data is not specific to Nattoguard.
- The evaluation is retrospective.
- No actual revenue uplift has been measured.
- Real-time feature collection is unverified.
- Prediction quality may degrade under
  changing customer behavior.
- The data is session-level rather than a
  verified customer-level longitudinal dataset.
- Positive-class precision is limited.
- The threshold is not optimized using
  customer acquisition costs or campaign ROI.
- External validation has not been completed.

The model must not be used to infer medical
conditions, supplement suitability, or
individual health characteristics.

## 12. Future Evaluation

Future work should include:

- External validation using relevant data
- Time-aware validation
- Feature-timing verification
- Calibration monitoring
- Model drift monitoring
- Decision-threshold optimization using
  explicit business costs
- Controlled campaign experiments
- Privacy and operational risk assessment

## 13. Model Governance

**Model status:** Development prototype

**Decision authority:** Advisory only

**Marketing policy:** Experimental,
human-reviewed recommendations

**Production deployment:** Not yet validated

Model performance and calibration should
be reassessed before deployment on any
new customer population.
