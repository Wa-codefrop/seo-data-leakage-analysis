# UrbanScape snapshot comparison

Reproduce from the repository root with `python -m src.models.compare_real_baselines`.

The workbook's origin and historical feature availability remain unverified. This is a retrospective classification experiment.

Training target threshold is 7464.0000 organic traffic units.
Partition sizes are 6997 training, 1499 validation, and 1500 test rows.
The held-out positive rate is 0.2593.

Distinct dates are partitioned 70/15/15. Shared dates never cross partitions. The validation partition is reserved and is not used to tune this comparison.

| Feature set | Model | F1 | ROC-AUC |
| --- | --- | ---: | ---: |
| Restricted inputs | logistic_regression | 0.3605 | 0.5317 |
| Restricted inputs | random_forest | 0.0000 | 0.5181 |
| Target source included | logistic_regression | 0.9848 | 0.9999 |
| Target source included | random_forest | 1.0000 | 1.0000 |

The `safe` identifier is retained in the Python result schema for compatibility. It means the restricted feature allowlist. Snapshot timing has not been verified.

The leakage control adds Organic_Traffic, which directly defines the target. Its scores are invalid for prediction. Restricted results show little discrimination, with random forest producing no positive predictions at its default threshold.

Earlier published safe/leaky labels were reversed and the target threshold used held-out observations. Those results are withdrawn.

## Restricted features

- `Primary Keywords`
- `Secondary Keywords`
- `Long-Tail Keywords`
- `Location`
- `Media Type`
- `Device Type`
- `Keyword_Difficulty`
- `Page_Load_Time (sec)`
- `Core_Web_Vitals_LCP (sec)`
- `Core_Web_Vitals_FID (ms)`
- `Core_Web_Vitals_CLS`
- `Technical_SEO_Errors`
- `Time_to_First_Byte_TTFB (ms)`

## Reproduction details

Versions and the input workbook checksum are recorded in [the JSON evidence](urbanscape_results.json). Scores may vary with dependency versions. No models were tuned on the test partition.
