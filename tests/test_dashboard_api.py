import pandas as pd

from backend import results as dashboard_results
from backend.results import (
    get_dataset_features,
    get_dataset_summary,
    get_leakage_analysis,
    get_model_results,
    get_prediction_status,
)
from src.utils.config import LEAKAGE_COLUMNS


def test_dashboard_summary_uses_current_dataset():
    summary = get_dataset_summary()

    assert summary["rows"] == 12000
    assert summary["target"] == "is_declining_label"
    assert sum(item["value"] for item in summary["target_distribution"]) == summary["rows"]
    assert summary["numeric_features"] + summary["categorical_features"] + summary["boolean_features"] == summary["features"]


def test_feature_status_comes_from_project_feature_contract():
    features = {feature["name"]: feature for feature in get_dataset_features()}

    assert set(LEAKAGE_COLUMNS).issubset(features)
    assert all(features[name]["status"] == "Confirmed leakage" for name in LEAKAGE_COLUMNS)
    assert features["content_type"]["status"] == "Included in leakage-aware set"


def test_model_results_read_generated_artifact(tmp_path, monkeypatch):
    results_path = tmp_path / "model_comparison.csv"
    pd.DataFrame([
        {
            "experiment_name": "fixture_random_forest",
            "model": "random_forest",
            "feature_set": "safe",
            "precision": 0.8,
            "recall": 0.7,
            "f1": 0.75,
            "roc_auc": 0.82,
            "pr_auc": 0.78,
            "precision_at_50": 0.9,
        }
    ]).to_csv(results_path, index=False)
    monkeypatch.setattr(dashboard_results, "RESULTS_PATH", results_path)

    results = get_model_results()

    assert results["available"]
    assert len(results["results"]) == 1
    assert results["results"][0]["experiment_name"] == "fixture_random_forest"
    assert results["results"][0]["feature_set"] == "safe"
    assert all(row["roc_auc"] is None or 0 <= row["roc_auc"] <= 1 for row in results["results"])


def test_model_results_return_fallback_when_artifact_is_missing(tmp_path, monkeypatch):
    monkeypatch.setattr(dashboard_results, "RESULTS_PATH", tmp_path / "missing.csv")

    results = get_model_results()

    assert not results["available"]
    assert results["results"] == []
    assert "python -m src.pipeline" in results["message"]


def test_prediction_demo_is_disabled_without_saved_model():
    status = get_prediction_status()

    assert not status["available"]
    assert status["message"] == "Prediction API not yet available for this experiment."


def test_leakage_page_explains_future_label_relationship():
    leakage = get_leakage_analysis()

    assert {item["name"] for item in leakage["features"]} == set(LEAKAGE_COLUMNS)
    assert all(not item["available_at_prediction"] for item in leakage["features"])