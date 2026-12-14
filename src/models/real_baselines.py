"""Real-data baseline models for the UrbanScape SEO dataset."""

from __future__ import annotations

import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, f1_score, roc_auc_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


# Technical and descriptive snapshot fields used for the restricted baseline.
# Their historical availability is unverified, so this is a retrospective experiment.
RESTRICTED_FEATURES = (
    "Primary Keywords", "Secondary Keywords", "Long-Tail Keywords", "Location",
    "Media Type", "Device Type", "Keyword_Difficulty", "Page_Load_Time (sec)",
    "Core_Web_Vitals_LCP (sec)", "Core_Web_Vitals_FID (ms)",
    "Core_Web_Vitals_CLS", "Technical_SEO_Errors", "Time_to_First_Byte_TTFB (ms)",
)


def chronological_split(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Split distinct dates 70/15/15, keeping each date in a single partition."""
    ordered = df.sort_values("published_date", kind="mergesort")
    dates = ordered["published_date"].drop_duplicates().sort_values().tolist()
    if len(dates) < 7 or ordered["published_date"].isna().any():
        raise ValueError("At least seven distinct, non-missing dates are required.")
    train_boundary = dates[int(len(dates) * 0.7)]
    test_boundary = dates[int(len(dates) * 0.85)]
    return (
        ordered.loc[ordered["published_date"] < train_boundary].copy(),
        ordered.loc[(ordered["published_date"] >= train_boundary)
                    & (ordered["published_date"] < test_boundary)].copy(),
        ordered.loc[ordered["published_date"] >= test_boundary].copy(),
    )


def prepare_model_frame(df: pd.DataFrame, target_col: str = "Organic_Traffic") -> pd.DataFrame:
    """Define high traffic using the training partition's 75th percentile."""
    out = df.copy()
    out["published_date"] = pd.to_datetime(out["Date"], errors="raise")
    out = out.sort_values("published_date", kind="mergesort").reset_index(drop=True)
    train, _, _ = chronological_split(out)
    threshold = float(train[target_col].quantile(0.75))
    if not pd.notna(threshold) or out[target_col].isna().any():
        raise ValueError("The target source must contain observed values.")
    out["high_performance_flag"] = (out[target_col] >= threshold).astype(int)
    out.attrs["target_source"] = target_col
    out.attrs["target_threshold"] = threshold
    return out


def select_feature_columns(df: pd.DataFrame, leakage: bool = False,
                           target_col: str = "high_performance_flag") -> list[str]:
    """Use an allowlist, adding the target source only for the leakage control."""
    source = df.attrs.get("target_source", "Organic_Traffic")
    columns = [name for name in RESTRICTED_FEATURES
               if name in df.columns and name not in {source, target_col}]
    if leakage:
        if source not in df.columns or source == target_col:
            raise ValueError("The leakage control requires the original target source.")
        columns.append(source)
    if not columns:
        raise ValueError("No supported feature columns are available.")
    return columns


def _make_preprocessor(X: pd.DataFrame) -> ColumnTransformer:
    numeric_cols = X.select_dtypes(include="number").columns.tolist()
    categorical_cols = [col for col in X.columns if col not in numeric_cols]

    numeric_pipe = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )

    categorical_pipe = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("encoder", OneHotEncoder(handle_unknown="ignore")),
        ]
    )

    return ColumnTransformer(
        transformers=[
            ("num", numeric_pipe, numeric_cols),
            ("cat", categorical_pipe, categorical_cols),
        ]
    )


def train_real_baselines(df: pd.DataFrame, target_col: str = "high_performance_flag") -> dict[str, dict[str, float]]:
    """Train restricted snapshot baselines with disjoint chronological partitions."""
    if target_col not in df.columns:
        raise KeyError(f"Target column '{target_col}' not found in data.")

    train_df, val_df, test_df = chronological_split(df)
    feature_cols = select_feature_columns(df, target_col=target_col)

    X_train = train_df[feature_cols]
    y_train = train_df[target_col]
    X_val = val_df[feature_cols]
    y_val = val_df[target_col]
    X_test = test_df[feature_cols]
    y_test = test_df[target_col]

    base_models = {
        "logistic_regression": LogisticRegression(max_iter=2000, class_weight="balanced", random_state=42),
        "random_forest": RandomForestClassifier(n_estimators=300, random_state=42, class_weight="balanced_subsample"),
    }

    results: dict[str, dict[str, float]] = {}
    for name, model in base_models.items():
        pipeline = Pipeline(
            steps=[
                ("preprocess", _make_preprocessor(X_train)),
                ("model", model),
            ]
        )
        pipeline.fit(X_train, y_train)

        y_pred = pipeline.predict(X_test)
        y_score = pipeline.predict_proba(X_test)[:, 1]

        results[name] = {
            "f1": float(f1_score(y_test, y_pred, zero_division=0)),
            "roc_auc": float(roc_auc_score(y_test, y_score)),
            "pr_auc": float(average_precision_score(y_test, y_score)),
            "val_f1": float(f1_score(y_val, pipeline.predict(X_val), zero_division=0)),
        }

    return results
