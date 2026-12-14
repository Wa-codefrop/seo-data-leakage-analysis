# SEO Data Leakage Analysis

An ML portfolio project by Wajeeh Hasan comparing how feature selection changes classification results. It includes Python experiments, a FastAPI results API, and a React dashboard.

## Experiments

| Experiment | Input | Target | Interface |
| --- | --- | --- | --- |
| Synthetic decline classification | Generated content records | Future decline label | Dashboard and `src.pipeline` |
| UrbanScape snapshot classification | Bundled SEO workbook | Traffic above the training partition's 75th percentile | Python comparison and notebooks |

These experiments use separate datasets and target definitions. The dashboard displays the synthetic experiment. It does not display the UrbanScape comparison.

## UrbanScape results

The workbook contains 9,996 rows and 44 columns. Its provenance and measurement process have not been independently verified. The experiment classifies recorded traffic using descriptive and technical snapshot fields. Historical feature availability is unverified, so the results do not establish forecasting performance.

The comparison uses the same chronological partitions for both feature sets. Records sharing a date stay together. The target threshold is calculated from training data only.

| Feature set | Logistic regression F1 | Logistic regression ROC-AUC | Random forest F1 | Random forest ROC-AUC |
| --- | ---: | ---: | ---: | ---: |
| Restricted inputs | 0.3605 | 0.5317 | 0.0000 | 0.5181 |
| Target source included | 0.9848 | 0.9999 | 1.0000 | 1.0000 |

The restricted model uses 13 allowlisted descriptive and technical fields. The second configuration adds `Organic_Traffic`, the variable that defines the answer. Its high scores demonstrate target leakage. Restricted ROC-AUC is close to 0.5, and the random forest predicts no positive cases at its default threshold.

An earlier version reversed the feature-set labels and included `Organic_Traffic` in the configuration described as safe. It also calculated the label threshold using the full dataset. Those results are withdrawn. The corrected experiment, feature list, split sizes, and software versions are recorded in [the results report](docs/urbanscape_results.md).

## Run locally

Use Python 3.10 or later from the repository root.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pytest -q
```

Run the UrbanScape comparison and write its report.

```bash
python -m src.models.compare_real_baselines
```

Generate the separate synthetic experiment's dashboard artifacts.

```bash
python -m src.pipeline
uvicorn backend.api:app --reload
```

In another terminal, start the frontend. Node.js and npm are required.

```bash
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`. API documentation is at `http://localhost:8000/docs`.

## Code to review

- [Feature selection and chronological partitions](src/models/real_baselines.py)
- [Restricted and leaked comparison](src/models/compare_real_baselines.py)
- [Regression tests for target leakage](tests/test_leakage_comparison.py)
- [Synthetic feature contract](docs/data_contract.md)
- [Dashboard API](backend/api.py) and [React application](frontend/src/App.tsx)

The API leaves interactive prediction unavailable until a saved model is supported. The pipeline exports held-out model predictions and a confusion matrix for the synthetic experiment. Neither experiment demonstrates that changing an SEO attribute causes traffic to improve.
