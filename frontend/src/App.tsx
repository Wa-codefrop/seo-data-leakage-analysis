import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Database,
  FileSearch,
  FlaskConical,
  Gauge,
  GitCompareArrows,
  Layers3,
  Menu,
  Moon,
  Search,
  ShieldAlert,
  Sun,
  Target,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { getJson } from "./api";
import type {
  DatasetFeature,
  DatasetSummary,
  Experiment,
  FeatureImportance,
  LeakageAnalysis,
  PredictionStatus,
  ResultsResponse,
} from "./types";

interface Resource<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

function useResource<T>(path: string): Resource<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let current = true;
    setLoading(true);
    getJson<T>(path)
      .then((value) => {
        if (current) setData(value);
      })
      .catch((reason: Error) => {
        if (current) setError(reason.message);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [path]);

  return { data, error, loading };
}

const navigation: { path: string; label: string; icon: LucideIcon; group: string }[] = [
  { path: "/", label: "Overview", icon: Gauge, group: "Workspace" },
  { path: "/dataset", label: "Dataset", icon: Database, group: "Workspace" },
  { path: "/leakage", label: "Leakage investigation", icon: ShieldAlert, group: "Analysis" },
  { path: "/performance", label: "Model performance", icon: BarChart3, group: "Analysis" },
  { path: "/features", label: "Feature importance", icon: Layers3, group: "Analysis" },
  { path: "/prediction", label: "Prediction demo", icon: Activity, group: "Tools" },
  { path: "/experiments", label: "Experiments", icon: FlaskConical, group: "Tools" },
  { path: "/story", label: "Project story", icon: BookOpenText, group: "Project" },
];

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("flyrank-theme") ?? "light");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("flyrank-theme", theme);
  }, [theme]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <button className="mobile-menu-button icon-button" type="button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen(!menuOpen)}>
        {menuOpen ? <X size={19} /> : <Menu size={19} />}
      </button>
      {menuOpen && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark"><Activity size={19} strokeWidth={2.4} /></span>
          <span className="brand-copy"><strong>FlyRank</strong><small>ML / RESEARCH</small></span>
        </Link>
        <div className="workspace-switcher">
          <span className="workspace-dot" />
          <span><strong>SEO performance</strong><small>Investigation workspace</small></span>
          <ChevronDown size={15} />
        </div>
        <nav className="main-navigation" aria-label="Main navigation">
          {(["Workspace", "Analysis", "Tools", "Project"] as const).map((group) => (
            <div className="nav-group" key={group}>
              <p className="nav-group-label">{group}</p>
              {navigation.filter((item) => item.group === group).map(({ path, label, icon: Icon }) => (
                <NavLink key={path} to={path} end={path === "/"} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link${isActive ? " nav-link-active" : ""}`}>
                  <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
                  {path === "/leakage" && <span className="nav-alert-dot" />}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note"><span className="live-indicator" /> Local experiment data</div>
          <button className="theme-toggle" type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            <span>{theme === "dark" ? "Light appearance" : "Dark appearance"}</span>
            <span className={`toggle-track${theme === "dark" ? " toggle-on" : ""}`}><span /></span>
          </button>
          <div className="sidebar-version"><span>FlyRank AI</span><span>v1.0</span></div>
        </div>
      </aside>

      <div className="main-column">
        <Topbar theme={theme} setTheme={setTheme} />
        <main id="main-content" className="content-area">
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/dataset" element={<DatasetPage />} />
            <Route path="/leakage" element={<LeakagePage />} />
            <Route path="/performance" element={<PerformancePage />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/prediction" element={<PredictionPage />} />
            <Route path="/experiments" element={<ExperimentsPage />} />
            <Route path="/story" element={<StoryPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function Topbar({ theme, setTheme }: { theme: string; setTheme: (value: string) => void }) {
  const location = useLocation();
  const current = navigation.find((item) => item.path === location.pathname)?.label ?? "Overview";
  return (
    <header className="topbar">
      <div className="breadcrumbs"><span>FlyRank AI</span><ChevronRight size={14} /><strong>{current}</strong></div>
      <div className="topbar-actions">
        <span className="topbar-context"><span className="live-indicator" /> Local data</span>
        <button className="icon-button topbar-theme" type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} title="Toggle appearance">
          {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <span className="avatar" aria-label="FlyRank AI">FR</span>
      </div>
    </header>
  );
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div>
      {action && <div className="heading-action">{action}</div>}
    </div>
  );
}

function ResourceState({ loading, error, empty }: { loading: boolean; error: string | null; empty?: string }) {
  if (loading) return <div className="state-panel"><span className="loading-mark" />Loading project data</div>;
  if (error) return <div className="state-panel state-error"><AlertTriangle size={18} /><div><strong>Project data is unavailable</strong><p>{error}. Start the results API with <code>uvicorn backend.api:app --reload</code>.</p></div></div>;
  if (empty) return <div className="state-panel"><CircleHelp size={18} />{empty}</div>;
  return null;
}

function MetricCard({ label, value, detail, icon: Icon, tone = "green" }: { label: string; value: string; detail: string; icon: LucideIcon; tone?: string }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon metric-icon-${tone}`}><Icon size={18} /></div>
      <div className="metric-copy"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>
      <span className="metric-corner"><ArrowUpRight size={15} /></span>
    </article>
  );
}

function formatNumber(value: number | null | undefined) {
  return value == null ? "Not available" : new Intl.NumberFormat("en-US").format(value);
}

function formatMetric(value: number | null) {
  return value == null ? "Not available" : `${(value * 100).toFixed(1)}%`;
}

function experimentLabel(row: Experiment) {
  return `${row.feature_set === "safe" ? "Aware" : "Leaky"} · ${row.model === "random_forest" ? "RF" : "Logistic"}`;
}

function OverviewPage() {
  const summary = useResource<DatasetSummary>("/api/dataset/summary");
  const models = useResource<ResultsResponse>("/api/models");
  const leakage = useResource<LeakageAnalysis>("/api/leakage");
  const results = models.data?.results ?? [];
  const correctedForest = results.find((row) => row.feature_set === "safe" && row.model === "random_forest");
  const leakyCount = leakage.data?.features.length ?? null;

  return (
    <>
      <PageHeading eyebrow="Investigation overview" title="FlyRank AI" description="Machine learning and data leakage analysis" action={<span className="status-pill"><span className="live-indicator" /> Evidence-linked results</span>} />
      <section className="overview-intro">
        <div className="intro-rule" />
        <div><p className="intro-kicker">THE QUESTION</p><h2>Does performance survive a prediction-time feature review?</h2><p>We investigated whether a decline-prediction pipeline was learning useful patterns or future information embedded in its features.</p></div>
        <div className="intro-index"><span>RESEARCH NOTE</span><strong>01 / 08</strong></div>
      </section>
      {(summary.error || models.error || leakage.error) && <ResourceState loading={false} error={summary.error ?? models.error ?? leakage.error} />}
      <div className="section-label-row"><h2>At a glance</h2><span>Values loaded from project artifacts</span></div>
      <section className="metric-grid">
        <MetricCard label="Dataset records" value={summary.data ? formatNumber(summary.data.rows) : "Not available"} detail={summary.data ? `${summary.data.features} candidate features · ${summary.data.target}` : "Waiting for dataset"} icon={Database} tone="blue" />
        <MetricCard label="Leakage features" value={leakyCount == null ? "Not available" : String(leakyCount)} detail="Future-derived fields confirmed in label design" icon={ShieldAlert} tone="red" />
        <MetricCard label="Aware model · P@50" value={correctedForest ? formatMetric(correctedForest.precision_at_50) : "Not available"} detail="Random Forest · time-aware test split" icon={Target} tone="green" />
        <MetricCard label="Evaluation status" value={models.data?.available ? "Compared" : "Not available"} detail="Leaky and prediction-time feature sets" icon={GitCompareArrows} tone="amber" />
      </section>
      <section className="overview-grid">
        <div className="panel comparison-panel">
          <div className="panel-heading"><div><p className="eyebrow">MODEL EVIDENCE</p><h2>Feature policy comparison</h2></div><Link to="/performance" className="text-link">Explore results <ArrowUpRight size={15} /></Link></div>
          {models.data?.available ? <ComparisonChart results={results} metric="precision_at_50" compact /> : <ResourceState loading={models.loading} error={models.error} empty={models.data?.message ?? undefined} />}
          <p className="chart-caption">A difference in score is not evidence of improvement. The comparison shows the effect of changing what the model is allowed to know.</p>
        </div>
        <div className="panel finding-panel">
          <div className="finding-top"><span className="finding-symbol"><AlertTriangle size={19} /></span><span className="status-tag status-tag-red">Confirmed in synthetic design</span></div>
          <p className="eyebrow">CENTRAL FINDING</p>
          <h2>The label looks forward. Some features did too.</h2>
          <p><code>is_declining_label</code> uses future-window signals. Those same signals were separated from the leakage-aware feature set.</p>
          <Link to="/leakage" className="text-link">Inspect the investigation <ArrowUpRight size={15} /></Link>
        </div>
      </section>
      <section className="pipeline-strip">
        <div className="pipeline-strip-title"><span className="eyebrow">PROJECT PATH</span><Link to="/story" className="text-link">Read the case study <ArrowUpRight size={15} /></Link></div>
        <div className="pipeline-steps"><span>Define target</span><ChevronRight /><span>Build baseline</span><ChevronRight /><span className="step-alert">Audit leakage</span><ChevronRight /><span>Compare feature policies</span></div>
      </section>
      <p className="data-provenance">Source: {summary.data?.source ?? "data/raw/seo_content_performance.csv"} · Metrics: outputs/model_comparison.csv</p>
    </>
  );
}

const chartPalette = { safe: "#18785b", leaky: "#d46b52" };

function ComparisonChart({ results, metric, compact = false }: { results: Experiment[]; metric: keyof Experiment; compact?: boolean }) {
  const data = results.map((row) => ({
    name: experimentLabel(row),
    score: typeof row[metric] === "number" ? row[metric] as number : null,
    feature_set: row.feature_set,
  })).filter((row) => row.score !== null);
  if (!data.length) return <div className="chart-empty">No values for this metric in the current artifact.</div>;
  return (
    <div className={`chart-wrap${compact ? " chart-wrap-compact" : ""}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 18, left: 4, bottom: compact ? 0 : 26 }}>
          <CartesianGrid strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} angle={compact ? 0 : -12} textAnchor={compact ? "middle" : "end"} height={compact ? 32 : 58} />
          <YAxis domain={[0, 1]} tickFormatter={(value) => `${Math.round(value * 100)}%`} tickLine={false} axisLine={false} width={42} />
          <Tooltip formatter={(value) => typeof value === "number" ? `${(value * 100).toFixed(1)}%` : value} />
          {!compact && <Legend verticalAlign="top" height={35} />}
          <Bar dataKey="score" name="Observed metric" radius={[4, 4, 0, 0]} maxBarSize={compact ? 42 : 56}>
            {data.map((item) => <Cell key={item.name} fill={chartPalette[item.feature_set === "safe" ? "safe" : "leaky"]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function DatasetPage() {
  const summary = useResource<DatasetSummary>("/api/dataset/summary");
  const featureResource = useResource<DatasetFeature[]>("/api/dataset/features");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All statuses");
  const [sortDirection, setSortDirection] = useState(true);
  const features = useMemo(() => (featureResource.data ?? [])
    .filter((feature) => feature.name.toLowerCase().includes(query.toLowerCase()))
    .filter((feature) => filter === "All statuses" || feature.status === filter)
    .sort((left, right) => sortDirection ? left.name.localeCompare(right.name) : right.name.localeCompare(left.name)), [featureResource.data, query, filter, sortDirection]);

  return (
    <>
      <PageHeading eyebrow="Data inventory" title="Dataset explorer" description="Inspect the label distribution, data quality, and feature availability used by the current experiment." />
      <ResourceState loading={summary.loading || featureResource.loading} error={summary.error ?? featureResource.error} />
      {summary.data && <>
        <div className="dataset-overview-row">
          <div className="dataset-summary-block"><span className="eyebrow">ACTIVE DATASET</span><h2>{summary.data.dataset_name}</h2><p><span className="source-dot" />{summary.data.source}</p><div className="dataset-facts"><span><strong>{formatNumber(summary.data.rows)}</strong> records</span><span><strong>{summary.data.features}</strong> candidate features</span><span><strong>{summary.data.target}</strong> target</span></div></div>
          <div className="distribution-panel"><div className="panel-heading"><div><p className="eyebrow">LABEL DISTRIBUTION</p><h3>Target balance</h3></div><span className="chart-note">{summary.data.missing_values} missing cells</span></div>
            <div className="distribution-content"><div className="donut-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={summary.data.target_distribution} dataKey="value" nameKey="label" innerRadius="65%" outerRadius="90%" paddingAngle={3} stroke="none">{summary.data.target_distribution.map((entry) => <Cell key={entry.label} fill={entry.class_value === 1 ? "#d46b52" : "#3a8d75"} />)}</Pie><Tooltip formatter={(value) => formatNumber(Number(value))} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{formatNumber(summary.data.rows)}</strong><small>records</small></div></div>
              <div className="distribution-legend">{summary.data.target_distribution.map((entry) => <div key={entry.label}><span className={`legend-dot ${entry.class_value ? "legend-dot-red" : "legend-dot-green"}`} /><span>{entry.label}</span><strong>{formatNumber(entry.value)}</strong></div>)}</div></div>
          </div>
        </div>
        <div className="dataset-stat-line"><span>{summary.data.numeric_features} numeric</span><i /><span>{summary.data.categorical_features} categorical</span><i /><span>{summary.data.boolean_features} boolean</span><i /><span>Missing values: {summary.data.missing_values}</span><i /><span>{summary.data.date_range.start ?? "Date unavailable"} to {summary.data.date_range.end ?? "Date unavailable"}</span></div>
        <section className="panel table-panel"><div className="panel-heading"><div><p className="eyebrow">FEATURE CONTRACT</p><h2>Feature inventory <span className="count-label">{features.length}</span></h2></div><div className="table-controls"><label className="search-control"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search features" aria-label="Search features" /></label><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter feature status"><option>All statuses</option><option>Confirmed leakage</option><option>Included in leakage-aware set</option><option>Excluded from model</option><option>Time-aware split</option></select></div></div>
          {featureResource.error ? <ResourceState loading={false} error={featureResource.error} /> : <FeatureTable features={features} onSort={() => setSortDirection(!sortDirection)} sortDirection={sortDirection} />}
        </section>
      </>}
    </>
  );
}

function FeatureTable({ features, onSort, sortDirection }: { features: DatasetFeature[]; onSort?: () => void; sortDirection?: boolean }) {
  if (!features.length) return <div className="table-empty">No features match this view.</div>;
  return (
    <div className="table-scroll"><table><thead><tr><th><button className="sort-button" type="button" onClick={onSort}>Feature <span>{sortDirection ? "↑" : "↓"}</span></button></th><th>Type</th><th>Missing</th><th>Prediction-time availability</th><th>Status</th></tr></thead><tbody>{features.map((feature) => <tr key={feature.name}><td><code>{feature.name}</code>{feature.reason && <span className="feature-reason">{feature.reason}</span>}</td><td>{feature.type}</td><td>{feature.missing_percent.toFixed(2)}%</td><td>{feature.availability}</td><td><StatusTag text={feature.status} /></td></tr>)}</tbody></table></div>
  );
}

function StatusTag({ text }: { text: string }) {
  const tone = text.toLowerCase().includes("leakage") ? "red" : text.toLowerCase().includes("included") ? "green" : text.toLowerCase().includes("review") ? "amber" : "neutral";
  return <span className={`status-tag status-tag-${tone}`}>{text}</span>;
}

function LeakagePage() {
  const leakage = useResource<LeakageAnalysis>("/api/leakage");
  const models = useResource<ResultsResponse>("/api/models");
  const safe = models.data?.results.filter((row) => row.feature_set === "safe") ?? [];
  const leaky = models.data?.results.filter((row) => row.feature_set === "leaky") ?? [];
  return (
    <>
      <PageHeading eyebrow="Feature validity" title="Data leakage investigation" description="Tracing how future-derived fields connect to the target, and where they belong in the evaluation." action={<span className="status-pill status-pill-red"><span className="status-dot-red" /> Confirmed in synthetic design</span>} />
      <ResourceState loading={leakage.loading} error={leakage.error} />
      {leakage.data && <>
        <section className="investigation-banner"><div className="banner-icon"><ShieldAlert size={21} /></div><div><span className="eyebrow">TARGET DEFINITION REVIEW</span><h2>{leakage.data.target} depends on future-window signals</h2><p>{leakage.data.target_definition}</p></div><div className="banner-count"><strong>{leakage.data.features.length}</strong><span>confirmed<br />fields</span></div></section>
        <section className="panel investigation-flow"><div className="panel-heading"><div><p className="eyebrow">INVESTIGATION PATH</p><h2>From baseline to feature review</h2></div><span className="flow-caption">Documented in src/features/build_features.py</span></div><div className="flow-track">{["Initial dataset", "Baseline models", "Feature investigation", "Target definition", "Leakage identified", "Feature availability review", "Leakage-aware set"].map((step, index) => <div className={`flow-step${index === 4 ? " flow-step-alert" : index === 6 ? " flow-step-complete" : ""}`} key={step}><span className="flow-step-index">{String(index + 1).padStart(2, "0")}</span><strong>{step}</strong>{index < 6 && <ChevronRight className="flow-arrow" size={15} />}</div>)}</div></section>
        <section className="panel leakage-table-panel"><div className="panel-heading"><div><p className="eyebrow">CONFIRMED FUTURE-DERIVED FIELDS</p><h2>Leakage evidence</h2></div><span className="status-tag status-tag-red">{leakage.data.features.length} fields excluded from aware set</span></div><div className="table-scroll"><table><thead><tr><th>Feature</th><th>Relationship to target</th><th>Available at prediction?</th><th>Action in pipeline</th></tr></thead><tbody>{leakage.data.features.map((feature) => <tr key={feature.name}><td><code className="leak-code">{feature.name}</code></td><td>{feature.relationship}</td><td><span className="availability-no"><X size={14} /> No</span></td><td>{feature.action}</td></tr>)}</tbody></table></div></section>
        <section className="temporal-section"><div className="temporal-heading"><p className="eyebrow">TEMPORAL DATA CONTRACT</p><h2>Information has a timestamp boundary.</h2><p>Features must only contain information available at prediction time.</p></div><div className="timeline-visual"><div className="timeline-window timeline-past"><span className="timeline-label">FEATURE WINDOW</span><strong>Past / available data</strong><div className="timeline-chips"><span>Content metadata</span><span>Historical clicks</span><span>Engagement</span></div><small>Included in leakage-aware comparison</small></div><div className="prediction-boundary"><span className="boundary-line" /><span className="boundary-label"><Target size={15} /> PREDICTION TIME</span><span className="boundary-line" /></div><div className="timeline-window timeline-future"><span className="timeline-label">LABEL WINDOW</span><strong>Future outcome</strong><div className="timeline-chips"><span>Future clicks</span><span>Future position</span><span>Trend signals</span></div><small>Used to define the outcome; not valid features</small></div></div></section>
        <BeforeAfter safe={safe} leaky={leaky} />
        <p className="caveat-line"><CircleHelp size={16} />{leakage.data.caveat}</p>
      </>}
    </>
  );
}

function BeforeAfter({ safe, leaky }: { safe: Experiment[]; leaky: Experiment[] }) {
  return (
    <section className="before-after"><div className="before-after-heading"><div><p className="eyebrow">EVALUATION CONTEXT</p><h2>Before vs after feature correction</h2></div><span>Same label · same time-aware split · different feature policy</span></div><div className="before-after-grid"><PipelineCard title="Initial pipeline" marker="Potentially contaminated" tone="coral" rows={leaky} description="Future-derived columns are included in the intentionally leaky feature set." /><div className="comparison-divider"><GitCompareArrows size={19} /></div><PipelineCard title="Leakage-aware pipeline" marker="Prediction-time features" tone="green" rows={safe} description="Future-derived columns are omitted from the feature matrix." /></div><p className="comparison-footnote"><ArrowDownRight size={15} /> This is a validity comparison, not a claim that metrics improved after correction.</p></section>
  );
}

function PipelineCard({ title, marker, tone, rows, description }: { title: string; marker: string; tone: string; rows: Experiment[]; description: string }) {
  return <article className={`pipeline-card pipeline-card-${tone}`}><div className="pipeline-card-head"><span className={`pipeline-marker pipeline-marker-${tone}`}><span />{marker}</span><strong>{title}</strong></div><p>{description}</p>{rows.length ? <div className="pipeline-model-list">{rows.map((row) => <div key={row.experiment_name}><span>{row.model === "random_forest" ? "Random Forest" : "Logistic Regression"}</span><strong>F1 {formatMetric(row.f1)} <i /> ROC-AUC {formatMetric(row.roc_auc)}</strong></div>)}</div> : <span className="not-available-note">Metrics not available</span>}</article>;
}

function PerformancePage() {
  const models = useResource<ResultsResponse>("/api/models");
  const [metric, setMetric] = useState<keyof Experiment>("precision_at_50");
  const metricOptions: { key: keyof Experiment; label: string }[] = [
    { key: "precision_at_50", label: "Precision@50" },
    { key: "precision", label: "Precision" },
    { key: "recall", label: "Recall" },
    { key: "f1", label: "F1" },
    { key: "roc_auc", label: "ROC-AUC" },
    { key: "pr_auc", label: "PR-AUC" },
  ];
  return (
    <>
      <PageHeading eyebrow="Evaluation" title="Model performance" description="Metrics from the current time-aware experiment artifact. Compare feature policies without treating higher scores as automatically more valid." />
      <ResourceState loading={models.loading} error={models.error} empty={models.data?.message ?? undefined} />
      {models.data?.available && <>
        <section className="panel performance-chart-panel"><div className="panel-heading"><div><p className="eyebrow">MODEL COMPARISON</p><h2>Observed test metrics</h2></div><div className="segmented-control" role="group" aria-label="Choose chart metric">{metricOptions.map((option) => <button type="button" key={option.key} className={metric === option.key ? "segment-active" : ""} onClick={() => setMetric(option.key)}>{option.label}</button>)}</div></div><ComparisonChart results={models.data.results} metric={metric} /><div className="chart-legend"><span><i className="legend-dot-green" /> Prediction-time features</span><span><i className="legend-dot-red" /> Future-derived features included</span></div></section>
        <section className="panel table-panel"><div className="panel-heading"><div><p className="eyebrow">SOURCE ARTIFACT</p><h2>Experiment metrics</h2></div><span className="source-label">{models.data.source}</span></div><div className="table-scroll"><table><thead><tr><th>Feature set</th><th>Model</th><th>Precision@50</th><th>Precision</th><th>Recall</th><th>F1</th><th>ROC-AUC</th><th>PR-AUC</th></tr></thead><tbody>{models.data.results.map((row) => <tr key={row.experiment_name}><td><StatusTag text={row.feature_set === "safe" ? "Prediction-time" : "Leaky"} /></td><td>{row.model === "random_forest" ? "Random Forest" : "Logistic Regression"}</td><td className="metric-cell">{formatMetric(row.precision_at_50)}</td><td>{formatMetric(row.precision)}</td><td>{formatMetric(row.recall)}</td><td>{formatMetric(row.f1)}</td><td>{formatMetric(row.roc_auc)}</td><td>{formatMetric(row.pr_auc)}</td></tr>)}</tbody></table></div></section>
        <p className="caveat-line"><CircleHelp size={16} />The repository does not export a verified confusion matrix or saved inference model for this experiment; neither is represented here.</p>
      </>}
    </>
  );
}

function FeaturesPage() {
  const importance = useResource<FeatureImportance>("/api/features/importance");
  const [query, setQuery] = useState("");
  const results = (importance.data?.results ?? []).filter((item) => item.feature.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <PageHeading eyebrow="Model interpretation" title="Feature importance" description="Model-derived importance from a Random Forest trained on the leakage-aware feature matrix." action={<span className="status-pill"><span className="live-indicator" /> Not causal evidence</span>} />
      <ResourceState loading={importance.loading} error={importance.error} />
      {importance.data && <>
        <div className="importance-context"><div><span className="eyebrow">MODEL</span><strong>Random Forest</strong></div><div><span className="eyebrow">FEATURE SET</span><strong>Prediction-time</strong></div><div><span className="eyebrow">TRAINING ROWS</span><strong>{formatNumber(importance.data.training_rows)}</strong></div><div><span className="eyebrow">METHOD</span><strong>{importance.data.method}</strong></div></div>
        <section className="panel importance-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">RANKED FEATURES</p><h2>Model-derived feature importance</h2></div>
            <label className="search-control"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter features" aria-label="Filter importance features" /></label>
          </div>
          {results.length ? (
            <>
              <div className="importance-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={results} layout="vertical" margin={{ top: 4, right: 24, left: 14, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 5" horizontal={false} />
                    <XAxis type="number" tickLine={false} axisLine={false} />
                    <YAxis type="category" dataKey="feature" width={210} tickLine={false} axisLine={false} />
                    <Tooltip formatter={(value) => Number(value).toFixed(4)} />
                    <Bar dataKey="importance" name="Importance" fill="#32796a" radius={[0, 4, 4, 0]} maxBarSize={17} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="table-scroll importance-table">
                <table>
                  <thead><tr><th>Rank</th><th>Encoded model feature</th><th>Importance</th></tr></thead>
                  <tbody>{results.map((row, index) => <tr key={row.feature}><td>{String(index + 1).padStart(2, "0")}</td><td><code>{row.feature}</code></td><td className="metric-cell">{row.importance.toFixed(5)}</td></tr>)}</tbody>
                </table>
              </div>
            </>
          ) : <div className="table-empty">No features match this search.</div>}
        </section>
        <p className="caveat-line"><CircleHelp size={16} />{importance.data.caveat}</p>
      </>}
    </>
  );
}

function PredictionPage() {
  const status = useResource<PredictionStatus>("/api/prediction/status");
  return (
    <>
      <PageHeading eyebrow="Inference workspace" title="Prediction demo" description="A prediction form is available only when this project has a saved, validated model and inference path." />
      <ResourceState loading={status.loading} error={status.error} />
      {status.data && !status.data.available && <section className="prediction-unavailable"><div className="prediction-orbit"><FileSearch size={28} /></div><span className="eyebrow">INFERENCE STATUS</span><h2>{status.data.message}</h2><p>The repository currently writes a sample CSV by copying ground-truth labels. That artifact is not model inference, so it is intentionally not presented as a prediction demo.</p><div className="prediction-steps"><span><Check size={15} /> Dataset features audited</span><span><Check size={15} /> Leakage-aware model evaluated</span><span><X size={15} /> Saved inference model unavailable</span></div><Link to="/performance" className="text-link">Review available evaluation <ArrowUpRight size={15} /></Link></section>}
      {status.data?.available && <div className="state-panel"><CircleHelp size={18} />A saved model exists, but a validated prediction endpoint has not been configured.</div>}
    </>
  );
}

function ExperimentsPage() {
  const experiments = useResource<ResultsResponse & { date: string | null; dataset: string; split: string }>("/api/experiments");
  return (
    <>
      <PageHeading eyebrow="Run history" title="Experiments" description="Results discovered from the pipeline's experiment artifact, with source notes and feature policy visible." action={<span className="status-pill">{experiments.data?.results.length ?? "—"} runs found</span>} />
      <ResourceState loading={experiments.loading} error={experiments.error} empty={experiments.data?.message ?? undefined} />
      {experiments.data?.available && <>
        <div className="experiment-summary"><div><span className="eyebrow">DATASET</span><strong>{experiments.data.dataset}</strong></div><div><span className="eyebrow">SPLIT</span><strong>{experiments.data.split}</strong></div><div><span className="eyebrow">RUN DATE</span><strong>{experiments.data.date ?? "Not recorded in artifact"}</strong></div><div><span className="eyebrow">SOURCE</span><strong>{experiments.data.source}</strong></div></div>
        <section className="experiment-list">{experiments.data.results.map((row, index) => <details className="experiment-item" key={row.experiment_name}><summary><span className={`experiment-number${row.feature_set === "leaky" ? " experiment-number-red" : ""}`}>{String(index + 1).padStart(2, "0")}</span><span className="experiment-name"><strong>{row.experiment_name.split("_").join(" ")}</strong><small>{row.model === "random_forest" ? "Random Forest" : "Logistic Regression"} · {row.feature_set === "safe" ? "Prediction-time feature set" : "Future-derived features included"}</small></span><StatusTag text={row.feature_set === "safe" ? "Prediction-time" : "Leaky comparison"} /><span className="experiment-metric"><small>Precision@50</small><strong>{formatMetric(row.precision_at_50)}</strong></span><ChevronDown size={17} className="details-chevron" /></summary><div className="experiment-detail"><p>{row.notes || "No experiment notes were exported."}</p><div><span>F1 <strong>{formatMetric(row.f1)}</strong></span><span>ROC-AUC <strong>{formatMetric(row.roc_auc)}</strong></span><span>PR-AUC <strong>{formatMetric(row.pr_auc)}</strong></span><span>Recall <strong>{formatMetric(row.recall)}</strong></span></div></div></details>)}</section>
      </>}
    </>
  );
}

function StoryPage() {
  const sections = [
    { number: "01", title: "Problem", text: "The synthetic SEO workflow asks whether a content record will be labeled as declining. The label is is_declining_label, and the evaluation is chronological." },
    { number: "02", title: "Initial approach", text: "The pipeline compares Logistic Regression and Random Forest using time-aware train, validation, and test partitions." },
    { number: "03", title: "Investigation", text: "The feature builder supports two policies. Reviewing their exact columns against the label-generation rule exposed future-window signals in one policy." },
    { number: "04", title: "Leakage discovery", text: "trend_direction, trend_pct, future_clicks, and future_position contribute directly or indirectly to the target definition. They are not available at prediction time." },
    { number: "05", title: "Correction", text: "The leakage-aware matrix includes the documented feature window while excluding those future-derived columns. Both policies remain available for comparison." },
    { number: "06", title: "Evaluation", text: "The dashboard reads actual experiment metrics from outputs/model_comparison.csv. It frames score differences as a feature-policy validity comparison, not as an improvement claim." },
    { number: "07", title: "Lessons", text: "Target construction, timestamps, and feature availability are part of model validity. A high metric cannot repair an invalid prediction-time contract." },
  ];
  return (
    <>
      <PageHeading eyebrow="Technical case study" title="Project story" description="How a prediction exercise became an investigation into whether its evaluation represented the real prediction setting." action={<span className="status-pill">7 checkpoints</span>} />
      <section className="story-lead"><span className="eyebrow">THE CENTRAL QUESTION</span><h2>Is the model learning the past, or seeing the future?</h2><p>FlyRank AI examines the boundary between available inputs and future outcomes, then makes that boundary visible in evaluation.</p></section>
      <div className="story-timeline">{sections.map((section, index) => <article className={`story-item${index === 3 ? " story-item-highlight" : ""}`} key={section.number}><span className="story-number">{section.number}</span><span className="story-connector" /><div><p className="eyebrow">CHECKPOINT {section.number}</p><h2>{section.title}</h2><p>{section.text}</p></div><span className="story-state">{index < 5 ? <Check size={16} /> : <span>{index === 5 ? "EVIDENCE" : "LESSON"}</span>}</span></article>)}</div>
      <section className="story-footer"><div><span className="eyebrow">SCOPE NOTE</span><p>The repository also contains a separate UrbanScape real-data benchmark. Its target and evaluation are distinct from the synthetic decline-label investigation shown in this dashboard.</p></div><Link to="/dataset" className="text-link">Explore dataset <ArrowUpRight size={15} /></Link></section>
    </>
  );
}

export default App;