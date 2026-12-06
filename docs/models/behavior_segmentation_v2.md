# Model Card — Behavioral Customer Segmentation V2

## 1. Model Overview

**Project:** Nattoguard AI Revenue System  
**Model:** Log-Transformed K-Means  
**Version:** V2  
**Status:** Evaluated development prototype  
**Task:** Unsupervised behavioral segmentation

The model identifies groups of e-commerce browsing sessions based on observed engagement patterns. It supports the Nattoguard AI Revenue System by providing a behavioral classification alongside the separately calibrated purchase-intent prediction.

The segmentation model does not predict purchasing outcomes, customer spending, or individual customer value.

## 2. Intended Use

The model supports retrospective browsing analysis, experimental engagement segmentation, and human-reviewed business decision support.

Its outputs are intended for the project's FastAPI backend, combined decision engine, and future interactive dashboard.

**The model is not validated for autonomous marketing decisions or production use on live Nattoguard customers.**

## 3. Dataset and Development Partition

**Dataset:** Online Shoppers Purchasing Intention Dataset  
**Data type:** E-commerce browsing sessions  
**Cleaned observations:** 12,205  
**Development partition:** 9,764  
**Reserved holdout:** 2,441

The segmentation pipeline was fitted using development data only.

The `Revenue` target was excluded from clustering. Consequently, clusters were determined by browsing features rather than purchase labels.

The dataset contains session-level observations and does not necessarily represent unique customers. Segment labels therefore describe browsing sessions, not permanent customer characteristics.

## 4. Feature Selection

The final segmentation pipeline uses six behavioral features:

| Feature | Description |
|---|---|
| Administrative | Administrative page visits |
| Administrative_Duration | Time spent on administrative pages |
| Informational | Informational page visits |
| Informational_Duration | Time spent on informational pages |
| ProductRelated | Product-related page visits |
| ProductRelated_Duration | Time spent on product-related pages |

The original seven-feature segmentation experiment additionally included `SpecialDay`.

Diagnostic analysis showed that this contextual feature dominated separation between two clusters, despite similar browsing profiles.

`SpecialDay` was therefore excluded from the final behavior-only configuration.

The model also excludes `PageValues`, `BounceRates`, and `ExitRates`, whose inference-time availability remains unverified in the broader V2 system.

## 5. Preprocessing and Algorithm

**Algorithm:** K-Means  
**Number of clusters:** 3  
**Random state:** 42  
**K-Means initializations:** 20

The fitted pipeline applies the following transformations in sequence:

1. `log1p` transformation
2. StandardScaler
3. K-Means clustering

The logarithmic transformation reduces the influence of extreme positive browsing counts and durations while preserving zero-valued observations.

StandardScaler standardizes the transformed feature values before Euclidean-distance-based clustering.

All preprocessing steps are fitted on development data and stored with the clustering model.

## 6. Model Selection

The following cluster counts were evaluated using the log-transformed feature representation.

| Clusters (k) | Silhouette score | Smallest cluster share | Largest cluster share |
|---|---:|---:|---:|
| 2 | 0.3663 | 45.75% | 54.25% |
| 3 | **0.4245** | **18.35%** | **47.40%** |
| 4 | 0.4035 | 14.85% | 34.02% |
| 5 | 0.3944 | 6.72% | 33.83% |

Silhouette scores were calculated using a fixed sample of 1,500 development sessions.

The three-cluster configuration achieved the highest silhouette score among the tested log-transformed candidates.

It also produced reasonably sized, behaviorally interpretable groups.

Earlier StandardScaler-only experiments achieved different silhouette scores, including 0.6063 for two clusters. Because preprocessing changes the feature space and distance geometry, these values should not be treated as directly equivalent measures of model quality.

The final choice balances internal separation, behavioral interpretability, group sizes, and resampling consistency.

## 7. Behavioral Segment Profiles

The selected model identifies three engagement groups.

| Cluster ID | Behavioral label | Development sessions | Share |
|---|---|---:|---:|
| 0 | Low Engagement Browsers | 4,628 | 47.4% |
| 1 | Moderate Engagement Browsers | 3,344 | 34.2% |
| 2 | High Engagement Browsers | 1,792 | 18.4% |

### Median Behavioral Profiles

| Feature | Low | Moderate | High |
|---|---:|---:|---:|
| Administrative pages | 0 | 3 | 4 |
| Administrative duration | 0 | 81.50 | 109.00 |
| Informational pages | 0 | 0 | 2 |
| Informational duration | 0 | 0 | 86.00 |
| Product-related pages | 9 | 25 | 43.5 |
| Product-related duration | 267.66 | 827.19 | 1666.59 |

The Low Engagement group shows relatively limited browsing activity.

The Moderate Engagement group exhibits greater product exploration and administrative activity.

The High Engagement group shows more extensive product-related and informational browsing.

These labels describe relative engagement patterns observed in the development dataset.

**High engagement does not necessarily imply high purchase probability, purchasing readiness, or high monetary value.**

## 8. Cluster Stability Assessment

The model was evaluated using repeated development-data subsampling.

**Procedure:** Five repetitions using 80% development-data subsamples, with each refitted model compared against the full-development reference model on a common evaluation population.

The Adjusted Rand Index (ARI) measured agreement between cluster assignments.

| Stability metric | Result |
|---|---:|
| Mean ARI | 0.9982 |
| Standard deviation | 0.0013 |
| Minimum ARI | 0.9965 |
| Minimum observed cluster share | 18.29% |

These results indicate very high internal resampling consistency under the tested conditions.

However, the subsamples overlap with the reference development population. Consequently, this experiment does not demonstrate independent generalization, temporal stability, or performance on new customer populations.

## 9. Model Serialization and Inference

**Serialized model:** `models/v2/nattoguard_behavior_kmeans.joblib`

**Metadata:** `models/v2/behavior_segment_metadata.json`

The serialized artifact contains the complete fitted preprocessing and clustering pipeline, feature names, and cluster-label mapping.

The reusable Python inference component is implemented in `src/nattoguard/segmentation.py`.

It validates required input features, rejects invalid numerical values, preserves training feature order, and returns structured segmentation results.

The inference service verifies the artifact SHA-256 checksum before loading.

Only trusted, locally generated model files should be deserialized.

## 10. Decision Engine Integration

The segmentation model is combined with the calibrated XGBoost classifier by `NattoguardDecisionEngine`.

The two models have distinct responsibilities:

| Component | Output |
|---|---|
| XGBoost | Estimated purchase probability |
| K-Means | Behavioral engagement group |
| Decision engine | Experimental marketing priority and rationale |

The combined system is accessible through FastAPI's `POST /analyze` endpoint.

Marketing suggestions are rule-based, advisory, and subject to human review.

The segment labels must not be interpreted as independent measures of purchasing intent.

## 11. Verification and Testing

The segmentation component has passed 10 automated tests covering model initialization, prediction consistency, feature validation, invalid values, prediction agreement with the fitted pipeline, and artifact integrity.

The broader Nattoguard V2 backend has also passed its 51-test development suite, including tests of the combined decision engine and API integration.

These tests demonstrate functional correctness under the tested conditions. They do not establish commercial effectiveness or production readiness.

## 12. Known Limitations

- The model is trained on public e-commerce data rather than actual Nattoguard customer sessions.
- The labels represent browsing sessions, not verified unique customers.
- Cluster interpretations are descriptive and may change under distribution shift.
- Clustering quality depends on feature selection, preprocessing, and the chosen distance metric.
- Session-duration features may not be available until sufficient browsing activity has occurred.
- External validation and temporal stability evaluation have not been completed.
- The reserved holdout was not used to select the cluster configuration; independent behavioral-distribution evaluation remains outstanding.
- No causal relationship between segments and marketing effectiveness has been established.
- No measured revenue uplift is attributed to segmentation.

## 13. Future Evaluation

Planned evaluation includes temporal validation, holdout cluster-distribution analysis, sensitivity to feature transformations, monitoring for changing cluster populations, and testing on appropriately collected business data.

Where permitted, purchase-rate differences may be examined as descriptive external characteristics of the clusters, without using purchase labels to redefine the fitted groups.

Business usefulness should ultimately be evaluated through controlled experiments rather than inferred from engagement alone.

## 14. Model Governance

**Model status:** Development prototype  
**Decision authority:** Advisory only  
**Production deployment:** Not validated  
**Human oversight:** Required for business recommendations

The model must not be used to infer an individual's medical conditions, personal health characteristics, or supplement suitability.

The purpose of this component is to provide transparent behavioral context within a larger experimental decision-support system.