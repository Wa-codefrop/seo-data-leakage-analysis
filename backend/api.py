"""FastAPI endpoints consumed by the FlyRank AI dashboard."""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from backend.results import (
    DashboardDataError,
    get_dataset_features,
    get_dataset_summary,
    get_experiments,
    get_feature_importance,
    get_leakage_analysis,
    get_model_results,
    get_prediction_status,
    get_project,
)


app = FastAPI(title="FlyRank AI Results API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["GET"],
    allow_headers=["*"],
)


def _serve(callable_):
    try:
        return callable_()
    except DashboardDataError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.get("/api/project")
def project():
    return get_project()


@app.get("/api/dataset/summary")
def dataset_summary():
    return _serve(get_dataset_summary)


@app.get("/api/dataset/features")
def dataset_features():
    return _serve(get_dataset_features)


@app.get("/api/leakage")
def leakage():
    return get_leakage_analysis()


@app.get("/api/models")
def models():
    return get_model_results()


@app.get("/api/experiments")
def experiments():
    return get_experiments()


@app.get("/api/features/importance")
def feature_importance():
    return _serve(get_feature_importance)


@app.get("/api/prediction/status")
def prediction_status():
    return get_prediction_status()