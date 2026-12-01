import React, { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js';
import { useDataset } from '../context/DatasetContext';
import { PlotlyChart } from '../components/PlotlyChart';
import type { AggregationMethod } from '../types/data';
import {
  calculateCorrelationMatrix,
  calculateLinearRegression,
  computeECDF,
  computeKDE,
  getMonthlySeries,
  groupAndAggregate,
} from '../utils/analytics';
import {
  ILLUSTRATIVE_CANDLESTICK_DATA,
  ILLUSTRATIVE_FUNNEL_DATA,
  ILLUSTRATIVE_GANTT_DATA,
} from '../data/specializedDatasets';

type ChartCategory = 'Comparison' | 'Trends' | 'Composition' | 'Distribution' | 'Relationships' | 'Advanced';

interface ChartSpec {
  id: string;
  name: string;
  category: ChartCategory;
  usesPrimaryDataset: boolean;
  datasetNote?: string;
  supportsXY?: boolean;
  supportsGroup?: boolean;
  supportsAgg?: boolean;
  represents: string;
  requiredData: string;
  whenToUse: string;
  whenNotToUse: string;
  kpi: string;
  howToInterpret: string;
  application: string;
}

const CHART_SPECS: ChartSpec[] = [
  // Comparison
  {
    id: 'horizontal-bar',
    name: 'Horizontal Bar Chart',
    category: 'Comparison',
    usesPrimaryDataset: true,
    supportsXY: true,
    supportsAgg: true,
    represents: 'Magnitude differences across discrete categories plotted along a horizontal quantitative axis.',
    requiredData: '1 categorical variable + 1 numerical metric.',
    whenToUse: 'Comparing ranked categories, especially when category labels are long (e.g., country names).',
    whenNotToUse: 'Showing continuous time-series trends or relationships between two continuous variables.',
    kpi: 'Total Sales, Net Profit, or Units Sold by Country / Product.',
    howToInterpret: 'Compare bar lengths from a strict zero baseline; sorted order immediately highlights top and bottom performers.',
    application: 'Regional sales ranking, product line revenue comparison, market share benchmarking.',
  },
  {
    id: 'vertical-column',
    name: 'Vertical Column Chart',
    category: 'Comparison',
    usesPrimaryDataset: true,
    supportsXY: true,
    supportsAgg: true,
    represents: 'Discrete categorical quantities represented by vertical bar heights from a zero baseline.',
    requiredData: '1 categorical or discrete time variable + 1 numerical metric.',
    whenToUse: 'Comparing up to ~10 categories or discrete reporting intervals.',
    whenNotToUse: 'When there are 20+ categories causing cramped, rotated X-axis labels.',
    kpi: 'Profit by Product or Revenue by Customer Segment.',
    howToInterpret: 'Taller columns indicate larger values; compare relative heights directly because the Y-axis starts at zero.',
    application: 'Quarterly revenue comparison, product profitability review.',
  },
  {
    id: 'grouped-bar',
    name: 'Grouped Bar Chart',
    category: 'Comparison',
    usesPrimaryDataset: true,
    supportsXY: true,
    supportsGroup: true,
    supportsAgg: true,
    represents: 'Multi-category comparison placing sub-group bars side by side within each primary category.',
    requiredData: '2 categorical variables (primary + grouping) + 1 numerical metric.',
    whenToUse: 'Comparing sub-categories within each group (e.g., Segment revenue inside each Country).',
    whenNotToUse: 'When the grouping variable has more than 5–6 series, creating visual clutter.',
    kpi: 'Revenue by Country split by Customer Segment or Year.',
    howToInterpret: 'Compare bars within each cluster for local differences and same-colored bars across clusters for cross-market patterns.',
    application: 'Multi-region segment performance, year-over-year category audits.',
  },
  {
    id: 'stacked-bar',
    name: 'Stacked Bar Chart',
    category: 'Comparison',
    usesPrimaryDataset: true,
    supportsXY: true,
    supportsGroup: true,
    supportsAgg: true,
    represents: 'Part-to-whole composition and total magnitude combined across categories.',
    requiredData: '2 categorical variables + 1 additive numerical metric.',
    whenToUse: 'Showing total magnitude per category alongside the internal breakdown by sub-group.',
    whenNotToUse: 'When precise comparison of upper stacked segments is critical (they lack a shared baseline).',
    kpi: 'Total Sales by Country broken down by Discount Band or Segment.',
    howToInterpret: 'Read total height for overall volume and segment thickness for compositional contribution.',
    application: 'Revenue mix by market, cost structure breakdown.',
  },
  {
    id: 'lollipop',
    name: 'Lollipop Chart',
    category: 'Comparison',
    usesPrimaryDataset: true,
    supportsXY: true,
    supportsAgg: true,
    represents: 'Minimalist stem-and-dot alternative to bar charts with reduced visual ink.',
    requiredData: '1 categorical variable + 1 numerical metric.',
    whenToUse: 'Ranking many categories with similar values where heavy bars create visual clutter (high data-ink ratio).',
    whenNotToUse: 'When exact area emphasis is preferred by executive audiences unfamiliar with stem plots.',
    kpi: 'Average Profit or Total Sales by Product.',
    howToInterpret: 'Read dot position along the quantitative scale; stems guide the eye from each label to its value.',
    application: 'Clean executive rankings, survey score summaries, product performance tables.',
  },
  // Trends
  {
    id: 'line',
    name: 'Line Chart',
    category: 'Trends',
    usesPrimaryDataset: true,
    supportsAgg: true,
    represents: 'Continuous directional change of a single metric across ordered time periods.',
    requiredData: '1 temporal variable (Date/Month) + 1 numerical metric.',
    whenToUse: 'Tracking momentum, seasonality, inflection points, and growth trajectories over time.',
    whenNotToUse: 'Unordered categorical axes where connecting points implies a false sequence.',
    kpi: 'Monthly Net Sales or Monthly Net Profit.',
    howToInterpret: 'Slope encodes rate of change; steep upward segments indicate rapid acceleration, flat lines signal stability.',
    application: 'Financial forecasting, monthly KPI monitoring, macroeconomic indicators.',
  },
  {
    id: 'multi-line',
    name: 'Multi-Line Chart',
    category: 'Trends',
    usesPrimaryDataset: true,
    supportsGroup: true,
    represents: 'Parallel time-series comparison across multiple categories simultaneously.',
    requiredData: '1 temporal variable + 1 numerical metric + 1 categorical series variable.',
    whenToUse: 'Comparing trajectories of 2–6 markets, products, or segments on a shared time scale.',
    whenNotToUse: 'When 8+ overlapping lines create an unreadable "spaghetti chart".',
    kpi: 'Monthly Sales trajectories by Country or Segment.',
    howToInterpret: 'Look for divergence, convergence, crossovers, and synchronized seasonal peaks across lines.',
    application: 'Regional growth benchmarking, competitor revenue comparison.',
  },
  {
    id: 'area',
    name: 'Area Chart',
    category: 'Trends',
    usesPrimaryDataset: true,
    represents: 'Cumulative volume or magnitude of a single metric emphasized with shaded area below the trend line.',
    requiredData: '1 temporal variable + 1 non-negative numerical metric.',
    whenToUse: 'Emphasizing cumulative scale and volume growth over time.',
    whenNotToUse: 'Comparing multiple overlapping series without stacking (areas occlude one another).',
    kpi: 'Monthly Gross Revenue or Units Sold volume.',
    howToInterpret: 'Both the top boundary slope and shaded mass convey volume trajectory over time.',
    application: 'Revenue run-rate tracking, energy consumption, website traffic volume.',
  },
  {
    id: 'stacked-area',
    name: 'Stacked Area Chart',
    category: 'Trends',
    usesPrimaryDataset: true,
    supportsGroup: true,
    represents: 'Evolution of total volume and part-to-whole composition simultaneously across time.',
    requiredData: '1 temporal variable + 1 additive numerical metric + 1 grouping category.',
    whenToUse: 'Showing how total revenue grows while each segment’s share expands or contracts over time.',
    whenNotToUse: 'When metrics contain negative values (such as negative profit) or exact middle-band reading is needed.',
    kpi: 'Monthly Sales composition by Customer Segment.',
    howToInterpret: 'The top contour shows total volume; individual band heights represent each group’s contribution.',
    application: 'Portfolio revenue mix evolution, multi-channel demand monitoring.',
  },
  {
    id: 'rolling-average',
    name: 'Rolling Average Chart',
    category: 'Trends',
    usesPrimaryDataset: true,
    represents: 'Raw monthly metric overlaid with a 3-period moving average to smooth short-term noise.',
    requiredData: 'Ordered temporal series + 1 numerical metric.',
    whenToUse: 'Separating underlying structural trend from noisy month-to-month fluctuations.',
    whenNotToUse: 'Very short time series (fewer than 5 periods) where smoothing erases key turning points.',
    kpi: 'Monthly Sales with 3-Month Simple Moving Average (SMA).',
    howToInterpret: 'Compare raw bars/points against the smoothed trend line to see whether current performance is above or below trend.',
    application: 'Demand planning, financial smoothing, epidemiological and operational monitoring.',
  },
  // Composition
  {
    id: 'pie',
    name: 'Pie Chart',
    category: 'Composition',
    usesPrimaryDataset: true,
    supportsXY: true,
    represents: 'Proportional part-to-whole shares encoded as angular slices of a 100% circle.',
    requiredData: '1 categorical variable (ideally 2–5 slices) + 1 positive additive metric.',
    whenToUse: 'Highlighting a dominant share or simple 2–4 part budget breakdown.',
    whenNotToUse: 'Comparing many similar-sized categories or displaying negative values.',
    kpi: 'Revenue Share by Customer Segment.',
    howToInterpret: 'Assess slice area and percentage labels; avoid comparing nearly equal slices without data labels.',
    application: 'Budget allocation summaries, high-level market share snapshots.',
  },
  {
    id: 'donut',
    name: 'Donut Chart',
    category: 'Composition',
    usesPrimaryDataset: true,
    supportsXY: true,
    represents: 'Ring-shaped part-to-whole composition chart emphasizing arc length and clean center space.',
    requiredData: '1 categorical variable (3–6 slices) + 1 positive additive metric.',
    whenToUse: 'Modern executive dashboards where total KPI summary sits neatly alongside proportional shares.',
    whenNotToUse: 'When precise visual ranking across 7+ categories is required (use a sorted horizontal bar chart).',
    kpi: 'Net Sales Share by Segment or Country.',
    howToInterpret: 'Read arc proportions clockwise from 12 o’clock alongside percentage labels.',
    application: 'Executive portfolio mix, expense breakdowns.',
  },
  {
    id: 'treemap',
    name: 'Treemap',
    category: 'Composition',
    usesPrimaryDataset: true,
    represents: 'Hierarchical nested rectangles whose area encodes magnitude and color encodes a secondary metric.',
    requiredData: '1–2 hierarchical categorical variables + 1 positive size metric.',
    whenToUse: 'Comparing many hierarchical categories compactly (e.g., Segment → Product revenue).',
    whenNotToUse: 'Negative values or datasets where subtle 1–2% differences must be compared precisely.',
    kpi: 'Sales volume nested by Segment and Product.',
    howToInterpret: 'Larger rectangles represent higher share of the total; nested borders show parent-child hierarchy.',
    application: 'Portfolio allocation, disk/budget breakdown, retail SKU hierarchy.',
  },
  {
    id: 'waterfall',
    name: 'Waterfall Chart',
    category: 'Composition',
    usesPrimaryDataset: true,
    represents: 'Sequential cumulative effect of positive and negative contributions from an opening total to a closing balance.',
    requiredData: 'Ordered accounting steps with positive/negative deltas and subtotals.',
    whenToUse: 'Explaining financial bridges such as Gross Sales → Discounts → Net Sales → COGS → Profit.',
    whenNotToUse: 'Non-additive ratios or independent categories without sequential bridge logic.',
    kpi: 'Income Statement Bridge (Gross Sales to Net Profit).',
    howToInterpret: 'Teal bars add value, coral bars subtract cost/discounts, and blue columns anchor cumulative subtotals.',
    application: 'CFO variance analysis, P&L bridges, headcount and inventory reconciliations.',
  },
  // Distribution
  {
    id: 'histogram',
    name: 'Histogram',
    category: 'Distribution',
    usesPrimaryDataset: true,
    supportsXY: true,
    represents: 'Frequency distribution of a continuous numerical variable grouped into contiguous intervals (bins).',
    requiredData: '1 continuous numerical variable.',
    whenToUse: 'Inspecting skewness, modality (single vs. multiple peaks), spread, and potential outliers.',
    whenNotToUse: 'Categorical counts (use a bar chart with gaps between bars).',
    kpi: 'Distribution of Transaction Profit or Sales Size.',
    howToInterpret: 'Tall bars indicate densely populated value ranges; long tails indicate skewed distributions.',
    application: 'Order size profiling, quality control, risk distribution modeling.',
  },
  {
    id: 'box',
    name: 'Box-and-Whisker Plot',
    category: 'Distribution',
    usesPrimaryDataset: true,
    supportsXY: true,
    represents: 'Five-number summary (Min, Q1, Median, Q3, Max) plus statistical outliers across groups.',
    requiredData: '1 categorical grouping variable + 1 numerical variable.',
    whenToUse: 'Comparing spread, median, interquartile range (IQR), and outliers across multiple segments or products.',
    whenNotToUse: 'Detecting bimodal peaks inside a single group (pair with a violin plot).',
    kpi: 'Profit spread and outlier profile by Segment or Country.',
    howToInterpret: 'The center line is the median, box edges are Q1–Q3 (middle 50%), and dots beyond whiskers flag outliers.',
    application: 'Pricing dispersion audits, compensation bands, clinical and industrial QA.',
  },
  {
    id: 'violin',
    name: 'Violin Plot',
    category: 'Distribution',
    usesPrimaryDataset: true,
    supportsXY: true,
    represents: 'Mirrored kernel density estimate combined with an embedded box plot for each category.',
    requiredData: '1 categorical variable + 1 continuous numerical variable.',
    whenToUse: 'Comparing full probability density shapes (including multi-modal clusters) across groups.',
    whenNotToUse: 'Very small sample sizes (<15 observations per group) where density smoothing misleads.',
    kpi: 'Density shape of Profit or Units Sold across Segments.',
    howToInterpret: 'Wider sections indicate higher concentration of transactions at that value.',
    application: 'Customer spend segmentation, scientific experiment distribution comparison.',
  },
  {
    id: 'density',
    name: 'Density Plot (KDE)',
    category: 'Distribution',
    usesPrimaryDataset: true,
    supportsXY: true,
    represents: 'Smooth continuous probability density estimate derived via Gaussian Kernel Density Estimation.',
    requiredData: '1 continuous numerical variable.',
    whenToUse: 'Viewing overall distribution shape without arbitrary histogram bin edge artifacts.',
    whenNotToUse: 'When exact raw observation counts per bin must be read directly.',
    kpi: 'Smoothed density profile of Sales, Profit, or Units Sold.',
    howToInterpret: 'Peaks show the most probable transaction values; area under the curve equals 1.0.',
    application: 'Risk analytics, actuarial modeling, distribution benchmarking.',
  },
  {
    id: 'ecdf',
    name: 'ECDF Plot',
    category: 'Distribution',
    usesPrimaryDataset: true,
    supportsXY: true,
    represents: 'Empirical Cumulative Distribution Function showing the exact proportion of records ≤ any threshold.',
    requiredData: '1 continuous numerical variable.',
    whenToUse: 'Reading exact percentiles (e.g., "80% of transactions have Profit below X") without binning bias.',
    whenNotToUse: 'Audiences expecting simple frequency counts.',
    kpi: 'Cumulative percentile curve of Transaction Sales or Profit.',
    howToInterpret: 'Trace horizontally from 0.50 on the Y-axis to read the exact median; steep slopes denote concentrated values.',
    application: 'SLA latency analysis, credit risk percentiles, transaction threshold planning.',
  },
  // Relationships
  {
    id: 'scatter',
    name: 'Scatter Plot',
    category: 'Relationships',
    usesPrimaryDataset: true,
    supportsXY: true,
    supportsGroup: true,
    represents: 'Joint distribution of two continuous variables where each point represents one observation.',
    requiredData: '2 numerical variables (+ optional categorical color encoding).',
    whenToUse: 'Inspecting linear/non-linear relationships, clusters, heteroscedasticity, and bivariate outliers.',
    whenNotToUse: 'Huge datasets with tens of thousands of overlapping points without transparency or hexbinning.',
    kpi: 'Sales vs. Profit or Discounts vs. Profit.',
    howToInterpret: 'Upward slope suggests positive association, downward slope suggests negative association, random cloud implies weak correlation.',
    application: 'Discount elasticity analysis, price-volume studies, scientific regression diagnostics.',
  },
  {
    id: 'bubble',
    name: 'Bubble Chart',
    category: 'Relationships',
    usesPrimaryDataset: true,
    supportsGroup: true,
    represents: 'Multivariate scatter plot encoding a third quantitative variable as marker area and a fourth as color.',
    requiredData: '3 numerical variables (X, Y, Size) + optional categorical color.',
    whenToUse: 'Comparing aggregated entities (e.g., Country × Product) across Revenue, Profit, and Units Sold simultaneously.',
    whenNotToUse: 'Hundreds of overlapping bubbles where area comparisons become unreadable.',
    kpi: 'Sales (X) vs. Profit (Y) sized by Units Sold.',
    howToInterpret: 'Position shows X–Y relationship while bubble area signals transaction volume or unit scale.',
    application: 'Strategic portfolio matrices, market prioritization, Gapminder-style country comparisons.',
  },
  {
    id: 'regression',
    name: 'Regression Plot',
    category: 'Relationships',
    usesPrimaryDataset: true,
    supportsXY: true,
    represents: 'Scatter plot overlaid with an Ordinary Least Squares (OLS) linear trend line and R² goodness-of-fit.',
    requiredData: '2 continuous numerical variables.',
    whenToUse: 'Quantifying linear trend direction, slope, and variance explained (R²) between two metrics.',
    whenNotToUse: 'Strongly curved relationships or when correlation could be misinterpreted as causation.',
    kpi: 'Linear relationship between Sales and Profit (or Units Sold and Sales).',
    howToInterpret: 'Slope quantifies average Y change per unit X; R² indicates share of Y variance explained linearly. Correlation does not prove causation.',
    application: 'Cost-volume-profit modeling, econometric exploration, forecasting baselines.',
  },
  {
    id: 'correlation-heatmap',
    name: 'Correlation Heatmap',
    category: 'Relationships',
    usesPrimaryDataset: true,
    represents: 'Color-encoded symmetric matrix of Pearson correlation coefficients (r from -1 to +1) across all numerical variables.',
    requiredData: '3+ numerical variables.',
    whenToUse: 'Rapidly screening pairwise linear associations across an entire dataset during exploratory analysis.',
    whenNotToUse: 'Non-linear relationships (which can yield r ≈ 0 despite strong curvature).',
    kpi: 'Pairwise Pearson r across Units Sold, Gross Sales, Discounts, Sales, COGS, and Profit.',
    howToInterpret: 'Deep teal (+1.0) shows strong positive linear association; coral (-1.0) shows strong inverse association; near 0 indicates no linear link.',
    application: 'Feature selection, financial factor analysis, multicollinearity screening.',
  },
  {
    id: 'hexbin',
    name: '2D Density / Hexbin Contour Plot',
    category: 'Relationships',
    usesPrimaryDataset: true,
    supportsXY: true,
    represents: 'Two-dimensional binned density map resolving overplotting in dense bivariate scatter data.',
    requiredData: '2 continuous numerical variables with many observations.',
    whenToUse: 'Revealing high-density transaction hotspots where standard scatter markers overlap heavily.',
    whenNotToUse: 'Small datasets (<30 points) where individual observations should remain directly visible.',
    kpi: 'Joint density of Sales vs. Profit transactions.',
    howToInterpret: 'Darker intensity cells represent the highest concentration of transactions in that (X, Y) region.',
    application: 'High-volume transaction analytics, geospatial density, telemetry diagnostics.',
  },
  // Advanced
  {
    id: 'radar',
    name: 'Radar (Spider) Chart',
    category: 'Advanced',
    usesPrimaryDataset: true,
    represents: 'Multivariate radial profile comparing normalized KPIs across segments on concentric axes.',
    requiredData: '1 categorical group (2–4 items) + 4–6 normalized numerical metrics.',
    whenToUse: 'Comparing balanced multi-metric profiles (Revenue, Profit, Margin, Units, Discount Control) across segments.',
    whenNotToUse: 'More than 4 overlaid polygons or when exact quantitative precision is required.',
    kpi: 'Normalized multi-KPI profile by Top Customer Segments.',
    howToInterpret: 'Larger radial extension on a spoke indicates stronger relative performance on that normalized dimension (0–100 scale).',
    application: 'Balanced scorecards, vendor evaluation, product capability profiling.',
  },
  {
    id: 'funnel',
    name: 'Funnel Chart',
    category: 'Advanced',
    usesPrimaryDataset: false,
    datasetNote: 'Separately labelled Illustrative B2B Sales Pipeline Dataset (24,500 visitors → 312 closed-won deals).',
    represents: 'Sequential drop-off and conversion rate across ordered stages of a business process.',
    requiredData: 'Ordered sequential stages + monotonically decreasing counts.',
    whenToUse: 'Diagnosing conversion bottlenecks in sales, onboarding, recruitment, or e-commerce checkout.',
    whenNotToUse: 'Unordered categories or processes without sequential attrition.',
    kpi: 'Stage-to-stage conversion rate & overall win rate (1.3%).',
    howToInterpret: 'Compare narrowing bar widths and percentage retention between adjacent stages to spot the steepest drop-off.',
    application: 'CRM pipeline diagnostics, SaaS activation funnels, marketing attribution.',
  },
  {
    id: 'gantt',
    name: 'Gantt Chart',
    category: 'Advanced',
    usesPrimaryDataset: false,
    datasetNote: 'Separately labelled Illustrative BI Dashboard Rollout Schedule (58-day classroom project timeline).',
    represents: 'Horizontal timeline bars depicting task start dates, durations, overlaps, and phase dependencies.',
    requiredData: 'Task names + start dates/offsets + durations (+ phase/owner).',
    whenToUse: 'Planning project milestones, parallel workstreams, and critical-path delivery schedules.',
    whenNotToUse: 'Financial KPI reporting or non-scheduled categorical comparisons.',
    kpi: 'Project phase duration, schedule overlap, and delivery timeline.',
    howToInterpret: 'Bar left edge shows task start day, width shows duration, and vertical alignment reveals concurrent tasks.',
    application: 'BI implementation roadmaps, construction/engineering planning, product launch calendars.',
  },
  {
    id: 'candlestick',
    name: 'Candlestick Chart',
    category: 'Advanced',
    usesPrimaryDataset: false,
    datasetNote: 'Separately labelled Illustrative Weekly Equity OHLC Dataset (14 trading weeks).',
    represents: 'Four-dimensional periodic price action: Open, High, Low, and Close (OHLC) in a single glyph.',
    requiredData: 'Ordered dates + Open, High, Low, and Close prices.',
    whenToUse: 'Analyzing financial market volatility, intraday/weekly range, and bullish vs. bearish momentum.',
    whenNotToUse: 'Standard corporate monthly sales tables that lack Open/High/Low/Close market quotes.',
    kpi: 'Price Range (High − Low) and Period Return (Close − Open).',
    howToInterpret: 'Teal candles closed higher than open (bullish); coral candles closed lower than open (bearish); wicks mark high/low extremes.',
    application: 'Capital markets trading desks, commodity hedging, treasury risk monitoring.',
  },
  {
    id: 'sankey',
    name: 'Sankey Diagram',
    category: 'Advanced',
    usesPrimaryDataset: true,
    represents: 'Flow network where link width is proportional to quantitative flow between source and target nodes.',
    requiredData: 'Source nodes + Target nodes + positive Flow magnitude.',
    whenToUse: 'Tracing how total revenue flows across multi-stage hierarchies (Segment → Country → Product).',
    whenNotToUse: 'Dense many-to-many graphs with 30+ nodes where crossing bands become tangled.',
    kpi: 'Net Revenue Flow from Customer Segment → Country.',
    howToInterpret: 'Thicker ribbons indicate higher dollar volume moving between connected categories.',
    application: 'Revenue channel attribution, energy/supply-chain flow, budget allocation mapping.',
  },
];

const CATEGORIES: ChartCategory[] = [
  'Comparison',
  'Trends',
  'Composition',
  'Distribution',
  'Relationships',
  'Advanced',
];

const PALETTE = ['#0F766E', '#2563EB', '#E9A23B', '#E76F51', '#475569', '#0D9488'];

export const VisualizationLab2D: React.FC = () => {
  const { dataset, filteredRecords } = useDataset();
  const [selectedCategory, setSelectedCategory] = useState<ChartCategory>('Comparison');
  const [selectedChartId, setSelectedChartId] = useState<string>('horizontal-bar');

  const categoricalCols = useMemo(
    () => dataset.columns.filter((c) => c.type === 'categorical').map((c) => c.name),
    [dataset.columns]
  );
  const numericalCols = useMemo(
    () =>
      dataset.columns
        .filter((c) => c.type === 'numerical' && c.name !== 'Year' && c.name !== 'Month Number')
        .map((c) => c.name),
    [dataset.columns]
  );

  const [xCol, setXCol] = useState<string>('Country');
  const [yCol, setYCol] = useState<string>('Sales');
  const [yCol2, setYCol2] = useState<string>('Profit');
  const [groupCol, setGroupCol] = useState<string>('Segment');
  const [aggMethod, setAggMethod] = useState<AggregationMethod>('sum');

  const activeCategoryCharts = useMemo(
    () => CHART_SPECS.filter((c) => c.category === selectedCategory),
    [selectedCategory]
  );

  const activeSpec = useMemo(
    () => CHART_SPECS.find((c) => c.id === selectedChartId) ?? CHART_SPECS[0],
    [selectedChartId]
  );

  const handleSelectCategory = (cat: ChartCategory) => {
    setSelectedCategory(cat);
    const first = CHART_SPECS.find((c) => c.category === cat);
    if (first) setSelectedChartId(first.id);
  };

  // Safe active column fallbacks for arbitrary uploaded datasets
  const safeCat = categoricalCols.includes(xCol) ? xCol : categoricalCols[0] ?? 'Country';
  const safeGroup = categoricalCols.includes(groupCol) ? groupCol : categoricalCols[1] ?? safeCat;
  const safeNum = numericalCols.includes(yCol) ? yCol : numericalCols[0] ?? 'Sales';
  const safeNum2 = numericalCols.includes(yCol2) ? yCol2 : numericalCols[1] ?? safeNum;

  const { plotData, plotLayout } = useMemo<{ plotData: Data[]; plotLayout: Partial<Layout> }>(() => {
    const recs = filteredRecords.length > 0 ? filteredRecords : dataset.records;

    switch (activeSpec.id) {
      case 'horizontal-bar': {
        const grouped = groupAndAggregate(recs, safeCat, safeNum, aggMethod).sort((a, b) => a.value - b.value);
        return {
          plotData: [
            {
              type: 'bar',
              orientation: 'h',
              y: grouped.map((g) => g.key),
              x: grouped.map((g) => g.value),
              marker: { color: '#0F766E' },
              hovertemplate: '%{y}: %{x:,.2f}<extra></extra>',
            },
          ],
          plotLayout: {
            margin: { l: 130, r: 24, t: 20, b: 48 },
            xaxis: { title: { text: `${aggMethod.toUpperCase()}(${safeNum})` }, gridcolor: '#E2E8F0' },
          },
        };
      }

      case 'vertical-column': {
        const grouped = groupAndAggregate(recs, safeCat, safeNum, aggMethod).sort((a, b) => b.value - a.value);
        return {
          plotData: [
            {
              type: 'bar',
              x: grouped.map((g) => g.key),
              y: grouped.map((g) => g.value),
              marker: { color: '#2563EB' },
              hovertemplate: '%{x}: %{y:,.2f}<extra></extra>',
            },
          ],
          plotLayout: {
            yaxis: { title: { text: `${aggMethod.toUpperCase()}(${safeNum})` }, gridcolor: '#E2E8F0' },
          },
        };
      }

      case 'grouped-bar':
      case 'stacked-bar': {
        const xKeys = Array.from(new Set(recs.map((r) => String(r[safeCat] ?? 'Unknown')))).sort();
        const gKeys = Array.from(new Set(recs.map((r) => String(r[safeGroup] ?? 'Unknown')))).slice(0, 6);
        const traces: Data[] = gKeys.map((gk, idx) => {
          const sub = recs.filter((r) => String(r[safeGroup] ?? 'Unknown') === gk);
          const agg = new Map(groupAndAggregate(sub, safeCat, safeNum, aggMethod).map((i) => [i.key, i.value]));
          return {
            type: 'bar',
            name: gk,
            x: xKeys,
            y: xKeys.map((xk) => agg.get(xk) ?? 0),
            marker: { color: PALETTE[idx % PALETTE.length] },
          };
        });
        return {
          plotData: traces,
          plotLayout: {
            barmode: activeSpec.id === 'stacked-bar' ? 'stack' : 'group',
            yaxis: { title: { text: `${aggMethod.toUpperCase()}(${safeNum})` }, gridcolor: '#E2E8F0' },
            legend: { orientation: 'h', y: 1.12 },
          },
        };
      }

      case 'lollipop': {
        const grouped = groupAndAggregate(recs, safeCat, safeNum, aggMethod).sort((a, b) => a.value - b.value);
        const stems: Data = {
          type: 'scatter',
          mode: 'lines',
          showlegend: false,
          hoverinfo: 'skip',
          x: grouped.flatMap((g) => [0, g.value, null]) as (number | null)[],
          y: grouped.flatMap((g) => [g.key, g.key, null]) as (string | null)[],
          line: { color: '#94A3B8', width: 2 },
        };
        const dots: Data = {
          type: 'scatter',
          mode: 'markers',
          name: safeNum,
          x: grouped.map((g) => g.value),
          y: grouped.map((g) => g.key),
          marker: { color: '#0F766E', size: 11 },
          hovertemplate: '%{y}: %{x:,.2f}<extra></extra>',
        };
        return {
          plotData: [stems, dots],
          plotLayout: {
            margin: { l: 130, r: 24, t: 20, b: 48 },
            xaxis: { title: { text: `${aggMethod.toUpperCase()}(${safeNum})` }, rangemode: 'tozero', gridcolor: '#E2E8F0' },
            showlegend: false,
          },
        };
      }

      case 'line': {
        const monthly = getMonthlySeries(recs);
        return {
          plotData: [
            {
              type: 'scatter',
              mode: 'lines+markers',
              name: 'Monthly Sales',
              x: monthly.map((m) => m.label),
              y: monthly.map((m) => m.sales),
              line: { color: '#0F766E', width: 2.5 },
              marker: { size: 6 },
            },
          ],
          plotLayout: {
            yaxis: { title: { text: 'Net Sales ($)' }, gridcolor: '#E2E8F0' },
          },
        };
      }

      case 'multi-line': {
        const groups = Array.from(new Set(recs.map((r) => String(r[safeGroup] ?? 'Unknown')))).slice(0, 6);
        const allPeriods = getMonthlySeries(recs);
        const traces: Data[] = groups.map((g, idx) => {
          const sub = recs.filter((r) => String(r[safeGroup] ?? 'Unknown') === g);
          const mMap = new Map(getMonthlySeries(sub).map((m) => [m.period, m.sales]));
          return {
            type: 'scatter',
            mode: 'lines+markers',
            name: g,
            x: allPeriods.map((p) => p.label),
            y: allPeriods.map((p) => mMap.get(p.period) ?? 0),
            line: { color: PALETTE[idx % PALETTE.length], width: 2 },
            marker: { size: 5 },
          };
        });
        return {
          plotData: traces,
          plotLayout: {
            yaxis: { title: { text: 'Net Sales ($)' }, gridcolor: '#E2E8F0' },
            legend: { orientation: 'h', y: 1.12 },
          },
        };
      }

      case 'area': {
        const monthly = getMonthlySeries(recs);
        return {
          plotData: [
            {
              type: 'scatter',
              mode: 'lines',
              fill: 'tozeroy',
              name: 'Monthly Revenue',
              x: monthly.map((m) => m.label),
              y: monthly.map((m) => m.sales),
              line: { color: '#2563EB', width: 2 },
              fillcolor: 'rgba(37, 99, 235, 0.16)',
            },
          ],
          plotLayout: {
            yaxis: { title: { text: 'Net Sales ($)' }, gridcolor: '#E2E8F0' },
          },
        };
      }

      case 'stacked-area': {
        const groups = Array.from(new Set(recs.map((r) => String(r[safeGroup] ?? 'Unknown')))).slice(0, 5);
        const allPeriods = getMonthlySeries(recs);
        const traces: Data[] = groups.map((g, idx) => {
          const sub = recs.filter((r) => String(r[safeGroup] ?? 'Unknown') === g);
          const mMap = new Map(getMonthlySeries(sub).map((m) => [m.period, m.sales]));
          return {
            type: 'scatter',
            mode: 'lines',
            stackgroup: 'one',
            name: g,
            x: allPeriods.map((p) => p.label),
            y: allPeriods.map((p) => mMap.get(p.period) ?? 0),
            line: { width: 1.5, color: PALETTE[idx % PALETTE.length] },
          };
        });
        return {
          plotData: traces,
          plotLayout: {
            yaxis: { title: { text: 'Cumulative Net Sales ($)' }, gridcolor: '#E2E8F0' },
            legend: { orientation: 'h', y: 1.12 },
          },
        };
      }

      case 'rolling-average': {
        const monthly = getMonthlySeries(recs);
        const sma = monthly.map((_, i) => {
          const start = Math.max(0, i - 2);
          const slice = monthly.slice(start, i + 1);
          return slice.reduce((acc, s) => acc + s.sales, 0) / slice.length;
        });
        return {
          plotData: [
            {
              type: 'bar',
              name: 'Actual Monthly Sales',
              x: monthly.map((m) => m.label),
              y: monthly.map((m) => m.sales),
              marker: { color: '#CBD5E1' },
            },
            {
              type: 'scatter',
              mode: 'lines+markers',
              name: '3-Month Rolling Average',
              x: monthly.map((m) => m.label),
              y: sma,
              line: { color: '#0F766E', width: 3 },
              marker: { size: 6 },
            },
          ],
          plotLayout: {
            yaxis: { title: { text: 'Net Sales ($)' }, gridcolor: '#E2E8F0' },
            legend: { orientation: 'h', y: 1.12 },
          },
        };
      }

      case 'pie':
      case 'donut': {
        const grouped = groupAndAggregate(recs, safeCat, safeNum, 'sum')
          .filter((g) => g.value > 0)
          .sort((a, b) => b.value - a.value);
        return {
          plotData: [
            {
              type: 'pie',
              labels: grouped.map((g) => g.key),
              values: grouped.map((g) => g.value),
              hole: activeSpec.id === 'donut' ? 0.52 : 0,
              marker: { colors: PALETTE },
              textinfo: 'label+percent',
            },
          ],
          plotLayout: {
            margin: { l: 20, r: 20, t: 20, b: 20 },
          },
        };
      }

      case 'treemap': {
        const labels: string[] = ['All Sales'];
        const parents: string[] = [''];
        const values: number[] = [0];
        const segTotals = new Map<string, number>();
        const segProdTotals = new Map<string, number>();

        for (const r of recs) {
          const seg = r.Segment || 'Other';
          const prod = r.Product || 'Other';
          const s = Math.max(0, r.Sales ?? 0);
          segTotals.set(seg, (segTotals.get(seg) ?? 0) + s);
          const spKey = `${seg}|||${prod}`;
          segProdTotals.set(spKey, (segProdTotals.get(spKey) ?? 0) + s);
        }

        let grandTotal = 0;
        for (const [seg, val] of segTotals.entries()) {
          grandTotal += val;
          labels.push(seg);
          parents.push('All Sales');
          values.push(val);
        }
        values[0] = grandTotal;

        for (const [spKey, val] of segProdTotals.entries()) {
          const [seg, prod] = spKey.split('|||');
          labels.push(`${prod} (${seg})`);
          parents.push(seg);
          values.push(val);
        }

        return {
          plotData: [
            {
              type: 'treemap',
              labels,
              parents,
              values,
              branchvalues: 'total',
              textinfo: 'label+value+percent parent',
              marker: { colorscale: 'Teal' },
            } as unknown as Data,
          ],
          plotLayout: { margin: { l: 10, r: 10, t: 16, b: 10 } },
        };
      }

      case 'waterfall': {
        const gross = recs.reduce((a, r) => a + (r['Gross Sales'] ?? 0), 0);
        const disc = recs.reduce((a, r) => a + (r.Discounts ?? 0), 0);
        const sales = recs.reduce((a, r) => a + (r.Sales ?? 0), 0);
        const cogs = recs.reduce((a, r) => a + (r.COGS ?? 0), 0);
        const profit = recs.reduce((a, r) => a + (r.Profit ?? 0), 0);
        return {
          plotData: [
            {
              type: 'waterfall',
              measure: ['absolute', 'relative', 'total', 'relative', 'total'],
              x: ['Gross Sales', 'Discounts', 'Net Sales', 'COGS', 'Net Profit'],
              y: [gross, -disc, sales, -cogs, profit],
              increasing: { marker: { color: '#0F766E' } },
              decreasing: { marker: { color: '#E76F51' } },
              totals: { marker: { color: '#2563EB' } },
            },
          ],
          plotLayout: { yaxis: { title: { text: 'USD ($)' }, gridcolor: '#E2E8F0' } },
        };
      }

      case 'histogram': {
        const vals = recs.map((r) => r[safeNum]).filter((v): v is number => typeof v === 'number');
        return {
          plotData: [
            {
              type: 'histogram',
              x: vals,
              nbinsx: 24,
              marker: { color: '#0F766E', line: { color: '#FFFFFF', width: 1 } },
            },
          ],
          plotLayout: {
            xaxis: { title: { text: safeNum } },
            yaxis: { title: { text: 'Frequency (Records)' }, gridcolor: '#E2E8F0' },
          },
        };
      }

      case 'box': {
        const cats = Array.from(new Set(recs.map((r) => String(r[safeCat] ?? 'Unknown')))).slice(0, 7);
        return {
          plotData: cats.map((cat, idx) => ({
            type: 'box' as const,
            name: cat,
            y: recs
              .filter((r) => String(r[safeCat] ?? 'Unknown') === cat)
              .map((r) => r[safeNum])
              .filter((v): v is number => typeof v === 'number'),
            marker: { color: PALETTE[idx % PALETTE.length] },
            boxmean: true,
          })),
          plotLayout: {
            yaxis: { title: { text: safeNum }, gridcolor: '#E2E8F0' },
            showlegend: false,
          },
        };
      }

      case 'violin': {
        const cats = Array.from(new Set(recs.map((r) => String(r[safeCat] ?? 'Unknown')))).slice(0, 6);
        return {
          plotData: cats.map((cat, idx) => ({
            type: 'violin' as const,
            name: cat,
            y: recs
              .filter((r) => String(r[safeCat] ?? 'Unknown') === cat)
              .map((r) => r[safeNum])
              .filter((v): v is number => typeof v === 'number'),
            box: { visible: true },
            meanline: { visible: true },
            line: { color: PALETTE[idx % PALETTE.length] },
          })) as Data[],
          plotLayout: {
            yaxis: { title: { text: safeNum }, gridcolor: '#E2E8F0' },
            showlegend: false,
          },
        };
      }

      case 'density': {
        const vals = recs.map((r) => r[safeNum]).filter((v): v is number => typeof v === 'number');
        const kde = computeKDE(vals, 80);
        return {
          plotData: [
            {
              type: 'scatter',
              mode: 'lines',
              fill: 'tozeroy',
              name: `${safeNum} Density`,
              x: kde.x,
              y: kde.y,
              line: { color: '#0F766E', width: 2.5 },
              fillcolor: 'rgba(15, 118, 110, 0.16)',
            },
          ],
          plotLayout: {
            xaxis: { title: { text: safeNum }, gridcolor: '#E2E8F0' },
            yaxis: { title: { text: 'Probability Density' }, gridcolor: '#E2E8F0' },
          },
        };
      }

      case 'ecdf': {
        const vals = recs.map((r) => r[safeNum]).filter((v): v is number => typeof v === 'number');
        const ecdf = computeECDF(vals);
        return {
          plotData: [
            {
              type: 'scatter',
              mode: 'lines',
              line: { shape: 'hv', color: '#2563EB', width: 2.5 },
              x: ecdf.x,
              y: ecdf.y,
              name: 'ECDF',
            },
          ],
          plotLayout: {
            xaxis: { title: { text: safeNum }, gridcolor: '#E2E8F0' },
            yaxis: { title: { text: 'Cumulative Proportion (0–1)' }, range: [0, 1.02], gridcolor: '#E2E8F0' },
          },
        };
      }

      case 'scatter': {
        const groups = Array.from(new Set(recs.map((r) => String(r[safeGroup] ?? 'Unknown')))).slice(0, 6);
        return {
          plotData: groups.map((g, idx) => {
            const sub = recs.filter((r) => String(r[safeGroup] ?? 'Unknown') === g);
            return {
              type: 'scatter' as const,
              mode: 'markers' as const,
              name: g,
              x: sub.map((r) => Number(r[safeNum] ?? 0)),
              y: sub.map((r) => Number(r[safeNum2] ?? 0)),
              marker: { color: PALETTE[idx % PALETTE.length], size: 7, opacity: 0.78 },
            };
          }),
          plotLayout: {
            xaxis: { title: { text: safeNum }, gridcolor: '#E2E8F0' },
            yaxis: { title: { text: safeNum2 }, gridcolor: '#E2E8F0' },
            legend: { orientation: 'h', y: 1.12 },
          },
        };
      }

      case 'bubble': {
        const buckets = new Map<string, { country: string; product: string; sales: number; profit: number; units: number }>();
        for (const r of recs) {
          const k = `${r.Country}|${r.Product}`;
          if (!buckets.has(k)) {
            buckets.set(k, { country: r.Country, product: r.Product, sales: 0, profit: 0, units: 0 });
          }
          const b = buckets.get(k)!;
          b.sales += r.Sales ?? 0;
          b.profit += r.Profit ?? 0;
          b.units += r['Units Sold'] ?? 0;
        }
        const items = Array.from(buckets.values());
        const maxUnits = Math.max(...items.map((i) => i.units), 1);
        const countries = Array.from(new Set(items.map((i) => i.country)));
        return {
          plotData: countries.map((c, idx) => {
            const sub = items.filter((i) => i.country === c);
            return {
              type: 'scatter' as const,
              mode: 'markers' as const,
              name: c,
              x: sub.map((i) => i.sales),
              y: sub.map((i) => i.profit),
              text: sub.map((i) => `${i.country} · ${i.product}<br>Units: ${i.units.toLocaleString()}`),
              marker: {
                size: sub.map((i) => 10 + (i.units / maxUnits) * 32),
                opacity: 0.78,
                color: PALETTE[idx % PALETTE.length],
              },
            };
          }),
          plotLayout: {
            xaxis: { title: { text: 'Total Sales ($)' }, gridcolor: '#E2E8F0' },
            yaxis: { title: { text: 'Total Profit ($)' }, gridcolor: '#E2E8F0' },
            legend: { orientation: 'h', y: 1.12 },
          },
        };
      }

      case 'regression': {
        const reg = calculateLinearRegression(recs, safeNum, safeNum2);
        const xs = recs.map((r) => r[safeNum]).filter((v): v is number => typeof v === 'number');
        const minX = Math.min(...xs, 0);
        const maxX = Math.max(...xs, 1);
        return {
          plotData: [
            {
              type: 'scatter',
              mode: 'markers',
              name: 'Observations',
              x: recs.map((r) => Number(r[safeNum] ?? 0)),
              y: recs.map((r) => Number(r[safeNum2] ?? 0)),
              marker: { color: '#2563EB', size: 6, opacity: 0.55 },
            },
            {
              type: 'scatter',
              mode: 'lines',
              name: `OLS Fit (R² = ${reg.rSquared.toFixed(3)}, r = ${reg.r.toFixed(3)})`,
              x: [minX, maxX],
              y: [reg.slope * minX + reg.intercept, reg.slope * maxX + reg.intercept],
              line: { color: '#E76F51', width: 2.5 },
            },
          ],
          plotLayout: {
            xaxis: { title: { text: safeNum }, gridcolor: '#E2E8F0' },
            yaxis: { title: { text: safeNum2 }, gridcolor: '#E2E8F0' },
            legend: { orientation: 'h', y: 1.12 },
          },
        };
      }

      case 'correlation-heatmap': {
        const cols = numericalCols.slice(0, 8);
        const matrix = calculateCorrelationMatrix(recs, cols);
        return {
          plotData: [
            {
              type: 'heatmap',
              z: matrix,
              x: cols,
              y: cols,
              zmin: -1,
              zmax: 1,
              colorscale: [
                [0, '#E76F51'],
                [0.5, '#F8FAFC'],
                [1, '#0F766E'],
              ],
              text: matrix.map((row) => row.map((v) => v.toFixed(2))) as unknown as string[],
              texttemplate: '%{text}',
              hovertemplate: '%{x} vs %{y}: r = %{z:.3f}<extra></extra>',
            } as Data,
          ],
          plotLayout: {
            margin: { l: 120, r: 20, t: 20, b: 90 },
          },
        };
      }

      case 'hexbin': {
        return {
          plotData: [
            {
              type: 'histogram2dcontour',
              x: recs.map((r) => Number(r[safeNum] ?? 0)),
              y: recs.map((r) => Number(r[safeNum2] ?? 0)),
              colorscale: 'Teal',
              contours: { coloring: 'heatmap' },
            } as Data,
          ],
          plotLayout: {
            xaxis: { title: { text: safeNum } },
            yaxis: { title: { text: safeNum2 } },
          },
        };
      }

      case 'radar': {
        const segs = Array.from(new Set(recs.map((r) => r.Segment))).slice(0, 4);
        const rawMetrics = segs.map((seg) => {
          const sub = recs.filter((r) => r.Segment === seg);
          const sales = sub.reduce((a, r) => a + (r.Sales ?? 0), 0);
          const profit = sub.reduce((a, r) => a + (r.Profit ?? 0), 0);
          const units = sub.reduce((a, r) => a + (r['Units Sold'] ?? 0), 0);
          const disc = sub.reduce((a, r) => a + (r.Discounts ?? 0), 0);
          const margin = sales === 0 ? 0 : (profit / sales) * 100;
          return { seg, sales, profit, units, margin, count: sub.length, disc };
        });
        const maxSales = Math.max(...rawMetrics.map((m) => m.sales), 1);
        const maxProfit = Math.max(...rawMetrics.map((m) => Math.abs(m.profit)), 1);
        const maxUnits = Math.max(...rawMetrics.map((m) => m.units), 1);
        const maxMargin = Math.max(...rawMetrics.map((m) => Math.abs(m.margin)), 1);
        const maxCount = Math.max(...rawMetrics.map((m) => m.count), 1);

        const theta = ['Revenue', 'Profit', 'Units Sold', 'Margin %', 'Deal Count', 'Revenue'];
        return {
          plotData: rawMetrics.map((m, idx) => {
            const vals = [
              (m.sales / maxSales) * 100,
              Math.max(0, (m.profit / maxProfit) * 100),
              (m.units / maxUnits) * 100,
              Math.max(0, (m.margin / maxMargin) * 100),
              (m.count / maxCount) * 100,
            ];
            return {
              type: 'scatterpolar' as const,
              r: [...vals, vals[0]],
              theta,
              fill: 'toself' as const,
              name: m.seg,
              line: { color: PALETTE[idx % PALETTE.length] },
              opacity: 0.72,
            };
          }),
          plotLayout: {
            polar: { radialaxis: { visible: true, range: [0, 100] } },
            legend: { orientation: 'h', y: -0.1 },
          },
        };
      }

      case 'funnel': {
        return {
          plotData: [
            {
              type: 'funnel',
              y: ILLUSTRATIVE_FUNNEL_DATA.map((d) => d.stage),
              x: ILLUSTRATIVE_FUNNEL_DATA.map((d) => d.count),
              textinfo: 'value+percent initial',
              marker: { color: ['#0F766E', '#14847B', '#2563EB', '#3B82F6', '#E9A23B', '#E76F51'] },
            } as unknown as Data,
          ],
          plotLayout: { margin: { l: 150, r: 24, t: 16, b: 36 } },
        };
      }

      case 'gantt': {
        const phaseColors: Record<string, string> = {
          Discovery: '#0F766E',
          'Data Prep': '#2563EB',
          Design: '#0D9488',
          Build: '#3B82F6',
          Validation: '#E9A23B',
          Launch: '#E76F51',
        };
        return {
          plotData: [
            {
              type: 'bar',
              orientation: 'h',
              y: ILLUSTRATIVE_GANTT_DATA.map((t) => t.task).reverse(),
              base: ILLUSTRATIVE_GANTT_DATA.map((t) => t.startDay).reverse(),
              x: ILLUSTRATIVE_GANTT_DATA.map((t) => t.durationDays).reverse(),
              marker: {
                color: ILLUSTRATIVE_GANTT_DATA.map((t) => phaseColors[t.phase] ?? '#64748B').reverse(),
              },
              text: ILLUSTRATIVE_GANTT_DATA.map((t) => `${t.durationDays}d (${t.owner})`).reverse(),
              textposition: 'inside',
              hovertemplate: '%{y}<br>Start Day: %{base}<br>Duration: %{x} days<extra></extra>',
            },
          ],
          plotLayout: {
            margin: { l: 210, r: 24, t: 16, b: 48 },
            xaxis: { title: { text: 'Project Day' }, gridcolor: '#E2E8F0' },
          },
        };
      }

      case 'candlestick': {
        return {
          plotData: [
            {
              type: 'candlestick',
              x: ILLUSTRATIVE_CANDLESTICK_DATA.map((d) => d.date),
              open: ILLUSTRATIVE_CANDLESTICK_DATA.map((d) => d.open),
              high: ILLUSTRATIVE_CANDLESTICK_DATA.map((d) => d.high),
              low: ILLUSTRATIVE_CANDLESTICK_DATA.map((d) => d.low),
              close: ILLUSTRATIVE_CANDLESTICK_DATA.map((d) => d.close),
              increasing: { line: { color: '#0F766E' } },
              decreasing: { line: { color: '#E76F51' } },
            },
          ],
          plotLayout: {
            xaxis: { rangeslider: { visible: false }, title: { text: 'Trading Week' } },
            yaxis: { title: { text: 'Share Price ($)' }, gridcolor: '#E2E8F0' },
          },
        };
      }

      case 'sankey': {
        const segments = Array.from(new Set(recs.map((r) => r.Segment)));
        const countries = Array.from(new Set(recs.map((r) => r.Country)));
        const nodes = [...segments, ...countries];
        const flowMap = new Map<string, number>();
        for (const r of recs) {
          const key = `${r.Segment}|||${r.Country}`;
          flowMap.set(key, (flowMap.get(key) ?? 0) + Math.max(0, r.Sales ?? 0));
        }
        const source: number[] = [];
        const target: number[] = [];
        const value: number[] = [];
        for (const [k, v] of flowMap.entries()) {
          const [s, c] = k.split('|||');
          source.push(segments.indexOf(s));
          target.push(segments.length + countries.indexOf(c));
          value.push(v);
        }
        return {
          plotData: [
            {
              type: 'sankey',
              orientation: 'h',
              node: {
                pad: 16,
                thickness: 18,
                label: nodes,
                color: nodes.map((_, i) => (i < segments.length ? '#0F766E' : '#2563EB')),
              },
              link: {
                source,
                target,
                value,
                color: 'rgba(15, 118, 110, 0.22)',
              },
            } as Data,
          ],
          plotLayout: { margin: { l: 16, r: 16, t: 16, b: 16 } },
        };
      }

      default:
        return { plotData: [], plotLayout: {} };
    }
  }, [activeSpec.id, filteredRecords, dataset.records, safeCat, safeGroup, safeNum, safeNum2, aggMethod, numericalCols]);

  const showTwoNumerics = ['scatter', 'regression', 'hexbin'].includes(activeSpec.id);
  const showSingleNumeric = ['histogram', 'density', 'ecdf'].includes(activeSpec.id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-xs font-medium text-[#64748B]">03. 2D Visualization Lab</p>
        <h1 className="text-2xl font-bold text-[#111827] tracking-tight mt-0.5">
          Interactive 2D Chart Gallery &amp; Analytical Guide
        </h1>
        <p className="text-xs text-[#64748B] mt-1">
          Explore 28 chart types across six analytical families. Configure axes, groupings, and aggregation methods live.
        </p>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E2E8F0]/60 rounded-lg w-fit">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleSelectCategory(cat)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              selectedCategory === cat
                ? 'bg-white text-[#111827] shadow-sm'
                : 'text-[#475569] hover:text-[#111827]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Main layout: Chart picker + Canvas + Education Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left chart selector list */}
        <aside className="lg:col-span-3 bg-white border border-[#E2E8F0] rounded-lg p-3 space-y-1 h-fit">
          <div className="px-2 py-1.5 text-[11px] font-semibold text-[#64748B]">
            {selectedCategory} Charts ({activeCategoryCharts.length})
          </div>
          {activeCategoryCharts.map((spec) => {
            const active = spec.id === activeSpec.id;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => setSelectedChartId(spec.id)}
                className={`w-full text-left px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F766E] text-white'
                    : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#111827]'
                }`}
              >
                {spec.name}
              </button>
            );
          })}
        </aside>

        {/* Right workspace: Controls + Chart + Educational Info */}
        <div className="lg:col-span-9 space-y-5">
          {/* Dynamic Variable Controls */}
          {activeSpec.usesPrimaryDataset && (activeSpec.supportsXY || activeSpec.supportsGroup || activeSpec.supportsAgg) && (
            <section className="bg-white border border-[#E2E8F0] rounded-lg p-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {activeSpec.supportsXY && !showTwoNumerics && !showSingleNumeric && (
                  <div>
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">Category (X / Label)</label>
                    <select
                      value={safeCat}
                      onChange={(e) => setXCol(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs border border-[#E2E8F0] rounded-md bg-white"
                    >
                      {categoricalCols.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {activeSpec.supportsXY && (
                  <div>
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      {showTwoNumerics ? 'X-Axis Numerical' : 'Metric (Numerical)'}
                    </label>
                    <select
                      value={safeNum}
                      onChange={(e) => setYCol(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs border border-[#E2E8F0] rounded-md bg-white"
                    >
                      {numericalCols.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {showTwoNumerics && (
                  <div>
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">Y-Axis Numerical</label>
                    <select
                      value={safeNum2}
                      onChange={(e) => setYCol2(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs border border-[#E2E8F0] rounded-md bg-white"
                    >
                      {numericalCols.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {activeSpec.supportsGroup && (
                  <div>
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">Grouping Variable</label>
                    <select
                      value={safeGroup}
                      onChange={(e) => setGroupCol(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs border border-[#E2E8F0] rounded-md bg-white"
                    >
                      {categoricalCols.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {activeSpec.supportsAgg && (
                  <div>
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">Aggregation</label>
                    <select
                      value={aggMethod}
                      onChange={(e) => setAggMethod(e.target.value as AggregationMethod)}
                      className="w-full h-9 px-2.5 text-xs border border-[#E2E8F0] rounded-md bg-white"
                    >
                      <option value="sum">Sum</option>
                      <option value="avg">Average (Mean)</option>
                      <option value="median">Median</option>
                      <option value="count">Record Count</option>
                      <option value="max">Maximum</option>
                      <option value="min">Minimum</option>
                    </select>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Chart Canvas */}
          <section className="bg-white border border-[#E2E8F0] rounded-lg p-5">
            {!activeSpec.usesPrimaryDataset && activeSpec.datasetNote && (
              <div className="mb-3 px-3 py-2 bg-[#FFFBEB] border border-[#FDE68A] rounded-md text-xs text-[#92400E]">
                <strong>Specialized Illustrative Dataset:</strong> {activeSpec.datasetNote}
              </div>
            )}
            <PlotlyChart
              title={activeSpec.name}
              subtitle={`${activeSpec.category} · ${
                activeSpec.usesPrimaryDataset ? `Computed from ${dataset.name}` : 'Separately labelled teaching dataset'
              }`}
              showControls
              exportFilename={`2d-lab-${activeSpec.id}`}
              height={390}
              data={plotData}
              layout={plotLayout}
            />
          </section>

          {/* Educational Information Panel */}
          <section className="bg-white border border-[#E2E8F0] rounded-lg p-5">
            <div className="pb-3 mb-4 border-b border-[#E2E8F0] flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-[#111827]">{activeSpec.name} — Analytical Reference</h2>
              <span className="text-xs text-[#64748B]">{activeSpec.category} Family</span>
            </div>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-xs">
              <div>
                <dt className="font-semibold text-[#111827]">What It Represents</dt>
                <dd className="text-[#475569] mt-1 leading-relaxed">{activeSpec.represents}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#111827]">Required Data</dt>
                <dd className="text-[#475569] mt-1 leading-relaxed">{activeSpec.requiredData}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#0F766E]">When to Use It</dt>
                <dd className="text-[#475569] mt-1 leading-relaxed">{activeSpec.whenToUse}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#E76F51]">When Not to Use It</dt>
                <dd className="text-[#475569] mt-1 leading-relaxed">{activeSpec.whenNotToUse}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#111827]">Relevant KPI / Metric</dt>
                <dd className="text-[#475569] mt-1 leading-relaxed">{activeSpec.kpi}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#111827]">How to Interpret</dt>
                <dd className="text-[#475569] mt-1 leading-relaxed">{activeSpec.howToInterpret}</dd>
              </div>
              <div className="md:col-span-2 pt-2 border-t border-[#F1F5F9]">
                <dt className="font-semibold text-[#111827]">Business or Scientific Application</dt>
                <dd className="text-[#475569] mt-1 leading-relaxed">{activeSpec.application}</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
};
