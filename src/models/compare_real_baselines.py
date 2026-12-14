"""Compare restricted snapshot features with an intentionally leaked target source."""

from __future__ import annotations

import pandas as pd

from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, roc_auc_score
from sklearn.pipeline import Pipeline

from src.models.real_baselines import (
    _make_preprocessor,
    chronological_split,
    prepare_model_frame,
    select_feature_columns,
)


def prepare_feature_matrix(df: pd.DataFrame) -> pd.DataFrame:
    """Prepare the same training-derived target used by the real-data baselines."""
    return prepare_model_frame(df)


def _train_and_score(features: pd.DataFrame, label_col: str, leakage: bool) -> dict[str, dict[str, str | float]]:
    train, _, test = chronological_split(features)
    model_cols = select_feature_columns(features, leakage=leakage, target_col=label_col)

    X_train = train[model_cols]
    y_train = train[label_col]
    X_test = test[model_cols]
    y_test = test[label_col]

    models = {
        "logistic_regression": LogisticRegression(max_iter=2000, class_weight="balanced", random_state=42),
        "random_forest": RandomForestClassifier(n_estimators=200, random_state=42, class_weight="balanced_subsample"),
    }

    metrics = {}
    for name, model in models.items():
        pipe = Pipeline([
            ("preprocess", _make_preprocessor(X_train)),
            ("model", model),
        ])
        pipe.fit(X_train, y_train)
        score = pipe.predict_proba(X_test)[:, 1]
        pred = pipe.predict(X_test)
        metrics[name] = {
            "model": name,
            "feature_set": "leaky" if leakage else "safe",
            "f1": float(f1_score(y_test, pred, zero_division=0)),
            "roc_auc": float(roc_auc_score(y_test, score)),
        }

    return metrics


def compare_safe_vs_leaky_models(df: pd.DataFrame) -> pd.DataFrame:
    """Return snapshot comparison metrics. The safe label denotes restricted inputs."""
    model_df = prepare_feature_matrix(df)
    rows = []
    for leakage in [False, True]:
        metrics = _train_and_score(model_df, label_col="high_performance_flag", leakage=leakage)
        for model_name, values in metrics.items():
            rows.append({
                "feature_set": values["feature_set"],
                "model": values["model"],
                "f1": values["f1"],
                "roc_auc": values["roc_auc"],
            })
    return pd.DataFrame(rows)


def write_comparison_report() -> None:
    """Reproduce the workbook comparison and its documented evidence."""
    import hashlib
    import json
    import platform
    from pathlib import Path
    import numpy
    import sklearn
    from src.data.load_real_data import RAW_DATA_PATH, load_real_data

    raw = load_real_data()
    frame = prepare_feature_matrix(raw)
    train, validation, test = chronological_split(frame)
    results = compare_safe_vs_leaky_models(raw)
    evidence = {
        "dataset_sha256": hashlib.sha256(RAW_DATA_PATH.read_bytes()).hexdigest(),
        "target": "Organic_Traffic >= training 75th percentile",
        "threshold": frame.attrs["target_threshold"],
        "split_rows": {"train": len(train), "validation": len(validation), "test": len(test)},
        "test_positive_rate": float(test["high_performance_flag"].mean()),
        "restricted_features": select_feature_columns(frame),
        "versions": {"python": platform.python_version(), "pandas": pd.__version__,
                     "numpy": numpy.__version__, "scikit-learn": sklearn.__version__},
        "results": results.to_dict(orient="records"),
    }
    root = Path(__file__).resolve().parents[2]
    (root / "docs" / "urbanscape_results.json").write_text(json.dumps(evidence, indent=2) + "\n")
    lines = [
        "# UrbanScape snapshot comparison", "",
        "Reproduce from the repository root with `python -m src.models.compare_real_baselines`.", "",
        "The workbook's origin and historical feature availability remain unverified. This is a retrospective classification experiment.", "",
        f"Training target threshold is {evidence['threshold']:.4f} organic traffic units.",
        f"Partition sizes are {len(train)} training, {len(validation)} validation, and {len(test)} test rows.",
        f"The held-out positive rate is {evidence['test_positive_rate']:.4f}.", "",
        "Distinct dates are partitioned 70/15/15. Shared dates never cross partitions. The validation partition is reserved and is not used to tune this comparison.", "",
        "| Feature set | Model | F1 | ROC-AUC |", "| --- | --- | ---: | ---: |",
    ]
    for row in evidence["results"]:
        label = "Restricted inputs" if row["feature_set"] == "safe" else "Target source included"
        lines.append(f"| {label} | {row['model']} | {row['f1']:.4f} | {row['roc_auc']:.4f} |")
    lines += ["", "The `safe` identifier is retained in the Python result schema for compatibility. It means the restricted feature allowlist. Snapshot timing has not been verified.", "",
              "The leakage control adds Organic_Traffic, which directly defines the target. Its scores are invalid for prediction. Restricted results show little discrimination, with random forest producing no positive predictions at its default threshold.", "",
              "Earlier published safe/leaky labels were reversed and the target threshold used held-out observations. Those results are withdrawn.", "", "## Restricted features", ""]
    lines += [f"- `{name}`" for name in evidence["restricted_features"]]
    lines += ["", "## Reproduction details", "", "Versions and the input workbook checksum are recorded in [the JSON evidence](urbanscape_results.json). Scores may vary with dependency versions. No models were tuned on the test partition.", ""]
    (root / "docs" / "urbanscape_results.md").write_text("\n".join(lines))
    print(results.to_string(index=False))


if __name__ == "__main__":
    write_comparison_report()
