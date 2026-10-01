"""Read current project data and expose dashboard-safe result structures."""

from __future__ import annotations

from functools import lru_cache
from typing import Any

import numpy as np
import pandas as pd
from pandas.api.types import is_bool_dtype, is_numeric_dtype

from src.features.build_features import FEATURE_WINDOW_COLUMNS, build_feature_matrix
from src.utils.config import LEAKAGE_COLUMNS, PROJECT_ROOT, RAW_DATA_PATH, TARGET_COLUMN
from src.utils.split import time_aware_split


RESULTS_PATH = PROJECT_ROOT / "outputs" / "model_comparison.csv"
MODEL_COLUMNS = {
    "experiment_name",
    "model",
    "feature_set",
    "precision",
    "recall",
    "f1",
    "roc_auc",
    "pr_auc",
    "precision_at_50",
}
LEAKAGE_DETAILS = {
    "trend_direction": "Future trend direction is used directly when constructing the decline label.",
    "trend_pct": "A future-window percentage trend contributes to the decline-label rule.",
    "future_clicks": "Clicks from the future window are compared with historical clicks to create the label.",
    "future_position": "Future ranking position is compared with historical position to create the label.",
}


class DashboardDataError(RuntimeError):
    """Raised when a required project artifact is missing or malformed."""


def load_dataset() -> pd.DataFrame:
    if not RAW_DATA_PATH.is_file():
        raise DashboardDataError(f"Dataset not found: {RAW_DATA_PATH.relative_to(PROJECT_ROOT)}")
    try:
        frame = pd.read_csv(RAW_DATA_PATH)
    except (OSError, pd.errors.ParserError) as exc:
        raise DashboardDataError(f"Could not read dataset: {exc}") from exc
    required = {TARGET_COLUMN, *FEATURE_WINDOW_COLUMNS, *LEAKAGE_COLUMNS}
    missing = sorted(required.difference(frame.columns))
    if missing:
        raise DashboardDataError(f"Dataset is missing required columns: {', '.join(missing)}")
    return frame


def get_project() -> dict[str, Any]:
    return {
        "name": "FlyRank AI",
        "subtitle": "Machine Learning & Data Leakage Analysis",
        "description": "An investigation into whether model performance remains credible when features are restricted to prediction-time information.",
        "dataset_name": "Synthetic SEO content performance dataset",
        "target": TARGET_COLUMN,
        "workflow": [
            "Initial feature set",
            "Time-aware baseline",
            "Feature and label audit",
            "Future-derived leakage identified",
            "Prediction-time feature review",
            "Leakage-aware comparison",
        ],
        "inference_available": any((PROJECT_ROOT / "outputs" / "models").glob("*.joblib")),
    }


def get_dataset_summary() -> dict[str, Any]:
    frame = load_dataset()
    target = frame[TARGET_COLUMN].dropna()
    counts = target.value_counts().to_dict()
    feature_columns = [column for column in frame.columns if column not in {"content_id", TARGET_COLUMN}]
    numeric = sum(is_numeric_dtype(frame[column]) and not is_bool_dtype(frame[column]) for column in feature_columns)
    boolean = sum(is_bool_dtype(frame[column]) for column in feature_columns)
    categorical = len(feature_columns) - numeric - boolean
    date_values = pd.to_datetime(frame.get("published_date"), errors="coerce") if "published_date" in frame else None
    return {
        "dataset_name": "Synthetic SEO content performance dataset",
        "source": "data/raw/seo_content_performance.csv",
        "rows": int(len(frame)),
        "columns": int(len(frame.columns)),
        "features": len(feature_columns),
        "target": TARGET_COLUMN,
        "target_distribution": [
            {"label": "Not declining", "value": int(counts.get(0, 0)), "class_value": 0},
            {"label": "Declining", "value": int(counts.get(1, 0)), "class_value": 1},
        ],
        "missing_values": int(frame.isna().sum().sum()),
        "numeric_features": int(numeric),
        "categorical_features": int(categorical),
        "boolean_features": int(boolean),
        "date_range": {
            "start": date_values.min().date().isoformat() if date_values is not None and date_values.notna().any() else None,
            "end": date_values.max().date().isoformat() if date_values is not None and date_values.notna().any() else None,
        },
    }


def get_dataset_features() -> list[dict[str, Any]]:
    frame = load_dataset()
    rows = []
    for name in frame.columns:
        if name == TARGET_COLUMN:
            continue
        if name in LEAKAGE_COLUMNS:
            availability = "Future-derived"
            status = "Confirmed leakage"
            reason = LEAKAGE_DETAILS.get(name, "Used outside the prediction-time feature window.")
        elif name == "content_id":
            availability = "Identifier"
            status = "Excluded from model"
            reason = "Record identifier; not a predictive feature."
        elif name == "published_date":
            availability = "Split metadata"
            status = "Time-aware split"
            reason = "Used to order records for temporal evaluation."
        elif name in FEATURE_WINDOW_COLUMNS:
            availability = "Prediction-time feature"
            status = "Included in leakage-aware set"
            reason = None
        else:
            availability = "Not documented"
            status = "Review required"
            reason = None
        series = frame[name]
        if is_bool_dtype(series):
            feature_type = "Boolean"
        elif is_numeric_dtype(series):
            feature_type = "Numeric"
        elif name == "published_date":
            feature_type = "Date"
        else:
            feature_type = "Categorical"
        rows.append({
            "name": name,
            "type": feature_type,
            "missing_percent": round(float(series.isna().mean() * 100), 2),
            "availability": availability,
            "status": status,
            "reason": reason,
        })
    return rows


def get_leakage_analysis() -> dict[str, Any]:
    return {
        "status": "Confirmed in the synthetic dataset design",
        "target": TARGET_COLUMN,
        "target_definition": "The target is derived from future clicks, future position, trend direction, and trend percentage, with a small amount of label noise.",
        "features": [
            {
                "name": name,
                "relationship": LEAKAGE_DETAILS.get(name, "Future-derived field used in the label definition."),
                "available_at_prediction": False,
                "status": "Confirmed leakage",
                "action": "Excluded by build_feature_matrix(..., leaked=False); retained only in the intentionally leaky comparison.",
            }
            for name in LEAKAGE_COLUMNS
        ],
        "feature_window": FEATURE_WINDOW_COLUMNS,
        "label_window": LEAKAGE_COLUMNS,
        "caveat": "This confirms leakage in the synthetic decline-label experiment. The separate UrbanScape workbook benchmark is a different task and is not used for these dashboard metrics.",
    }


def get_model_results() -> dict[str, Any]:
    if not RESULTS_PATH.is_file():
        return {"available": False, "source": "outputs/model_comparison.csv", "results": [], "message": "No evaluation results available yet. Run: python -m src.pipeline"}
    try:
        frame = pd.read_csv(RESULTS_PATH)
    except (OSError, pd.errors.ParserError) as exc:
        return {"available": False, "source": "outputs/model_comparison.csv", "results": [], "message": f"Evaluation results could not be read: {exc}"}
    missing = MODEL_COLUMNS.difference(frame.columns)
    if missing:
        return {"available": False, "source": "outputs/model_comparison.csv", "results": [], "message": f"Evaluation results have an unexpected schema (missing: {', '.join(sorted(missing))})."}
    metric_columns = sorted(MODEL_COLUMNS.difference({"experiment_name", "model", "feature_set"}))
    for column in metric_columns:
        frame[column] = pd.to_numeric(frame[column], errors="coerce")
    results = []
    for row in frame.to_dict(orient="records"):
        metrics = {}
        for key in metric_columns:
            value = row[key]
            if pd.notna(value) and np.isfinite(value) and 0 <= value <= 1:
                metrics[key] = float(value)
            else:
                metrics[key] = None
        results.append({
            **{key: str(row[key]) for key in ("experiment_name", "model", "feature_set")},
            **metrics,
            "notes": str(row.get("notes", "")),
        })
    return {
        "available": bool(results),
        "source": "outputs/model_comparison.csv",
        "results": results,
        "message": None if results else "No evaluation results available yet. Run: python -m src.pipeline",
    }


@lru_cache(maxsize=1)
def get_feature_importance() -> dict[str, Any]:
    frame = load_dataset()
    safe = build_feature_matrix(frame, leaked=False)
    train, _, _ = time_aware_split(safe)
    X_train = train.drop(columns=[TARGET_COLUMN])
    y_train = train[TARGET_COLUMN]
    from src.models.train import make_pipelines

    model = make_pipelines(X_train)["random_forest"]
    model.fit(X_train, y_train)
    names = model.named_steps["preprocess"].get_feature_names_out()
    importances = model.named_steps["classifier"].feature_importances_
    ranking = sorted(
        ({"feature": str(name), "importance": float(value)} for name, value in zip(names, importances, strict=True)),
        key=lambda item: item["importance"],
        reverse=True,
    )[:20]
    return {
        "available": True,
        "method": "RandomForestClassifier impurity-based feature importance",
        "model": "random_forest",
        "feature_set": "Prediction-time features (leakage-aware)",
        "training_rows": int(len(train)),
        "results": ranking,
        "caveat": "Model-derived importance describes this fitted model; it does not establish causality.",
    }


def get_experiments() -> dict[str, Any]:
    results = get_model_results()
    return {
        **results,
        "date": None,
        "dataset": "Synthetic SEO content performance dataset",
        "split": "Chronological train / validation / test",
    }


def get_prediction_status() -> dict[str, Any]:
    available = bool(get_project()["inference_available"])
    return {
        "available": available,
        "message": None if available else "Prediction API not yet available for this experiment.",
        "model": "random_forest" if available else None,
        "features": FEATURE_WINDOW_COLUMNS if available else [],
    }