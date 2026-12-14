import pandas as pd

from src.data.load_real_data import load_real_data
from src.models.compare_real_baselines import compare_safe_vs_leaky_models, prepare_feature_matrix


def test_prepare_feature_matrix_uses_time_aware_target():
    df = load_real_data()
    model_df = prepare_feature_matrix(df)

    assert "published_date" in model_df.columns
    assert "high_performance_flag" in model_df.columns
    assert model_df["high_performance_flag"].isin([0, 1]).all()
    assert model_df["published_date"].is_monotonic_increasing


def test_compare_safe_vs_leaky_models_returns_metrics_table():
    df = load_real_data()
    results = compare_safe_vs_leaky_models(df)

    assert not results.empty
    assert {"safe", "leaky"}.issubset(set(results["feature_set"]))
    assert {"model", "f1", "roc_auc"}.issubset(set(results.columns))
    assert results["f1"].between(0, 1).all()
    assert results["roc_auc"].between(0, 1).all()


from src.models.real_baselines import chronological_split, select_feature_columns


def test_feature_contract_excludes_target_source_and_unknown_outcomes():
    frame = prepare_feature_matrix(load_real_data())
    frame["future_target_copy"] = frame["high_performance_flag"]
    restricted = select_feature_columns(frame)
    leaked = select_feature_columns(frame, leakage=True)
    assert "Organic_Traffic" not in restricted
    assert "high_performance_flag" not in restricted
    assert "future_target_copy" not in restricted
    assert leaked == restricted + ["Organic_Traffic"]


def test_target_threshold_ignores_held_out_traffic():
    raw = load_real_data()
    frame = prepare_feature_matrix(raw)
    train, validation, test = chronological_split(frame)
    changed = raw.copy()
    held_out_dates = set(validation["published_date"]) | set(test["published_date"])
    changed.loc[pd.to_datetime(changed["Date"]).isin(held_out_dates), "Organic_Traffic"] = 10**12
    updated = prepare_feature_matrix(changed)
    updated_train, _, _ = chronological_split(updated)
    assert updated.attrs["target_threshold"] == frame.attrs["target_threshold"]
    pd.testing.assert_series_equal(train["high_performance_flag"], updated_train["high_performance_flag"])


def test_chronological_split_keeps_repeated_dates_in_one_partition():
    raw = load_real_data()
    frame = prepare_feature_matrix(pd.concat([raw, raw], ignore_index=True))
    train, validation, test = chronological_split(frame)
    assert train["published_date"].max() < validation["published_date"].min()
    assert validation["published_date"].max() < test["published_date"].min()
    assert len(train) + len(validation) + len(test) == len(frame)
