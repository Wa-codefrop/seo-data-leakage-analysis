export interface Project {
  name: string;
  subtitle: string;
  description: string;
  dataset_name: string;
  target: string;
  workflow: string[];
  inference_available: boolean;
}

export interface TargetCount {
  label: string;
  value: number;
  class_value: number;
}

export interface DatasetSummary {
  dataset_name: string;
  source: string;
  rows: number;
  columns: number;
  features: number;
  target: string;
  target_distribution: TargetCount[];
  missing_values: number;
  numeric_features: number;
  categorical_features: number;
  boolean_features: number;
  date_range: { start: string | null; end: string | null };
}

export interface DatasetFeature {
  name: string;
  type: string;
  missing_percent: number;
  availability: string;
  status: string;
  reason: string | null;
}

export interface Experiment {
  experiment_name: string;
  model: string;
  feature_set: string;
  precision: number | null;
  recall: number | null;
  f1: number | null;
  roc_auc: number | null;
  pr_auc: number | null;
  precision_at_50: number | null;
  notes: string;
}

export interface ResultsResponse {
  available: boolean;
  source: string;
  results: Experiment[];
  message: string | null;
}

export interface LeakageFeature {
  name: string;
  relationship: string;
  available_at_prediction: boolean;
  status: string;
  action: string;
}

export interface LeakageAnalysis {
  status: string;
  target: string;
  target_definition: string;
  features: LeakageFeature[];
  feature_window: string[];
  label_window: string[];
  caveat: string;
}

export interface ImportanceResult {
  feature: string;
  importance: number;
}

export interface FeatureImportance {
  available: boolean;
  method: string;
  model: string;
  feature_set: string;
  training_rows: number;
  results: ImportanceResult[];
  caveat: string;
}

export interface PredictionStatus {
  available: boolean;
  message: string | null;
  model: string | null;
  features: string[];
}