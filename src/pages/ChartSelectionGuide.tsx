import React, { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js';
import { useDataset } from '../context/DatasetContext';
import { PlotlyChart } from '../components/PlotlyChart';
import {
  calculateCorrelationMatrix,
  getCountryPerformance,
  getMonthlySeries,
  getProductPerformance,
  getSegmentPerformance,
} from '../utils/analytics';

type ObjectiveId =
  | 'compare'
  | 'trends'
  | 'composition'
  | 'distribution'
  | 'relationships'
  | 'correlation'
  | 'geographical'
  | 'flow'
  | 'hierarchy'
  | 'spatial'
  | 'monitor';

type DataTypeId = 'categorical' | 'numerical' | 'temporal' | 'geographical' | 'hierarchical' | 'multivariate';

interface Recommendation {
  chartName: string;
  exampleType:
    | 'bar'
    | 'line'
    | 'donut'
    | 'histogram'
    | 'scatter'
    | 'heatmap'
    | 'geo-bar'
    | 'sankey'
    | 'treemap'
    | 'scatter3d'
    | 'waterfall';
  explanation: string;
  requiredVariables: string;
  alternativeChart: string;
  commonMistakes: string;
  businessApplications: string;
  rulePath: string;
}

const OBJECTIVES: { id: ObjectiveId; label: string }[] = [
  { id: 'compare', label: 'Compare categories' },
  { id: 'trends', label: 'Understand trends' },
  { id: 'composition', label: 'Show composition' },
  { id: 'distribution', label: 'Understand distribution' },
  { id: 'relationships', label: 'Identify relationships' },
  { id: 'correlation', label: 'Analyse correlation' },
  { id: 'geographical', label: 'Show geographical patterns' },
  { id: 'flow', label: 'Explain flow' },
  { id: 'hierarchy', label: 'Analyse hierarchy' },
  { id: 'spatial', label: 'Explore spatial relationships' },
  { id: 'monitor', label: 'Monitor performance' },
];

const DATA_TYPES: { id: DataTypeId; label: string }[] = [
  { id: 'categorical', label: 'Categorical' },
  { id: 'numerical', label: 'Numerical' },
  { id: 'temporal', label: 'Temporal' },
  { id: 'geographical', label: 'Geographical' },
  { id: 'hierarchical', label: 'Hierarchical' },
  { id: 'multivariate', label: 'Multivariate' },
];

function getRuleBasedRecommendation(objective: ObjectiveId, dataType: DataTypeId): Recommendation {
  const rulePath = `Objective = "${OBJECTIVES.find((o) => o.id === objective)?.label}" AND Data Type = "${
    DATA_TYPES.find((d) => d.id === dataType)?.label
  }"`;

  switch (objective) {
    case 'compare':
      return {
        chartName: dataType === 'temporal' ? 'Grouped Column Chart' : 'Sorted Horizontal Bar Chart',
        exampleType: 'bar',
        explanation:
          'Position along a common zero baseline is the most accurate human perceptual encoding for magnitude comparison.',
        requiredVariables: '1 categorical dimension (e.g., Product or Country) + 1 numerical KPI (e.g., Profit or Sales).',
        alternativeChart: 'Lollipop chart (for 10+ categories) or Grouped Bar Chart (for two categorical dimensions).',
        commonMistakes: 'Truncating the value axis away from zero, leaving bars unsorted, or adding decorative 3D depth.',
        businessApplications: 'Regional revenue rankings, product profitability reviews, sales rep leaderboards.',
        rulePath,
      };
    case 'trends':
      return {
        chartName: dataType === 'multivariate' ? 'Multi-Line Time-Series Chart' : 'Line Chart',
        exampleType: 'line',
        explanation:
          'Continuous slopes directly convey velocity, acceleration, inflection points, and seasonal cycles across ordered time.',
        requiredVariables: '1 ordered temporal axis (Date/Month) + 1 numerical metric (+ optional grouping category).',
        alternativeChart: 'Area chart (to emphasize cumulative volume) or Rolling Average chart (for noisy series).',
        commonMistakes: 'Connecting unordered categories with lines, or plotting 10+ overlapping series ("spaghetti chart").',
        businessApplications: 'Monthly revenue tracking, profit margin momentum, demand seasonality analysis.',
        rulePath,
      };
    case 'composition':
      return {
        chartName: dataType === 'hierarchical' ? 'Treemap' : 'Donut Chart (or Stacked Bar)',
        exampleType: dataType === 'hierarchical' ? 'treemap' : 'donut',
        explanation:
          dataType === 'hierarchical'
            ? 'Nested rectangles represent multi-level part-to-whole composition compactly without cluttered slices.'
            : 'Shows proportional contribution of 3–5 segments to a 100% total, paired with clear percentage labels.',
        requiredVariables: '1–2 categorical dimensions + 1 positive additive numerical metric.',
        alternativeChart: '100% Stacked Bar Chart (especially when comparing composition across multiple time periods or countries).',
        commonMistakes: 'Using a pie chart for 8+ slices, including negative profit values, or applying 3D tilt.',
        businessApplications: 'Revenue mix by customer segment, budget allocation, cost structure breakdown.',
        rulePath,
      };
    case 'distribution':
      return {
        chartName: dataType === 'categorical' ? 'Box-and-Whisker Plot' : 'Histogram',
        exampleType: 'histogram',
        explanation:
          'Reveals skewness, central tendency, spread, modality, and extreme tails that simple averages conceal.',
        requiredVariables: '1 continuous numerical variable (+ optional categorical grouping for box/violin plots).',
        alternativeChart: 'Violin plot (to expose multi-modal peaks) or ECDF plot (for exact percentile thresholds).',
        commonMistakes: 'Using too few or too many bins, or confusing a histogram with a categorical bar chart.',
        businessApplications: 'Transaction profit distribution, pricing dispersion audits, quality control.',
        rulePath,
      };
    case 'relationships':
      return {
        chartName: dataType === 'multivariate' ? 'Bubble Chart / Scatter with Color' : 'Scatter Plot',
        exampleType: 'scatter',
        explanation:
          'Plots paired continuous measurements directly in Cartesian coordinates to reveal linear trends, clusters, and outliers.',
        requiredVariables: '2 continuous numerical variables (X and Y) + optional categorical color or size metric.',
        alternativeChart: '2D Density / Hexbin plot when thousands of points overlap heavily.',
        commonMistakes: 'Implying causation from an observed visual trend without experimental or domain evidence.',
        businessApplications: 'Discount vs. profitability analysis, price-volume elasticity, spend vs. return studies.',
        rulePath,
      };
    case 'correlation':
      return {
        chartName: 'Correlation Matrix Heatmap',
        exampleType: 'heatmap',
        explanation:
          'Color-encodes pairwise Pearson correlation coefficients (r from −1 to +1) across all numerical variables simultaneously.',
        requiredVariables: '3 or more continuous numerical variables.',
        alternativeChart: 'Scatter plot matrix (SPLOM) to verify whether low r hides a curved non-linear relationship.',
        commonMistakes: 'Relying solely on Pearson r for non-linear relationships or asserting causation.',
        businessApplications: 'Financial factor diagnostics, feature engineering, portfolio risk covariance.',
        rulePath,
      };
    case 'geographical':
      return {
        chartName: 'Ranked Market Bar Chart / Choropleth Map',
        exampleType: 'geo-bar',
        explanation:
          'When comparing 5–15 discrete countries, a sorted horizontal bar chart avoids geographic area distortion (where large countries visually dominate regardless of revenue).',
        requiredVariables: '1 geographical identifier (Country / Region) + 1 numerical KPI.',
        alternativeChart: 'Choropleth map (best for 30+ contiguous administrative regions normalized per capita).',
        commonMistakes: 'Mapping raw totals instead of rates on choropleths, or letting large land areas overpower small high-revenue markets.',
        businessApplications: 'International sales performance, market entry prioritization, supply footprint analysis.',
        rulePath,
      };
    case 'flow':
      return {
        chartName: 'Sankey Diagram',
        exampleType: 'sankey',
        explanation:
          'Encodes directional volume flow using proportional ribbon widths between sequential stages or categories.',
        requiredVariables: 'Source category + Target category + positive numerical flow magnitude.',
        alternativeChart: 'Funnel chart (for strictly linear single-path conversion attrition).',
        commonMistakes: 'Including too many crossing links or mixing incompatible units across stages.',
        businessApplications: 'Segment-to-market revenue flows, customer journey attribution, budget allocation.',
        rulePath,
      };
    case 'hierarchy':
      return {
        chartName: 'Interactive Treemap',
        exampleType: 'treemap',
        explanation:
          'Nested area partitioning communicates parent-child taxonomy and quantitative share simultaneously.',
        requiredVariables: '2+ hierarchical categorical levels (e.g., Country → Segment → Product) + positive size metric.',
        alternativeChart: 'Sunburst chart (radial ring hierarchy) or collapsible table.',
        commonMistakes: 'Using treemaps when negative values exist or when exact 1% comparisons across branches matter.',
        businessApplications: 'Product portfolio trees, organizational budget rollups, SKU category audits.',
        rulePath,
      };
    case 'spatial':
      return {
        chartName: 'Interactive 3D Scatter Plot',
        exampleType: 'scatter3d',
        explanation:
          'Enables interactive rotation across three continuous dimensions (e.g., Sales × Discounts × Profit) to inspect spatial clustering.',
        requiredVariables: '3 continuous numerical variables (+ optional color/size encoding).',
        alternativeChart: 'Small-multiple 2D scatter plots (preferred for static printed reports).',
        commonMistakes: 'Presenting static un-rotatable 3D screenshots where perspective distortion hides true values.',
        businessApplications: 'Multivariate cluster exploration, engineering response surfaces, geospatial terrain.',
        rulePath,
      };
    case 'monitor':
    default:
      return {
        chartName: 'KPI Scorecard + Revenue-to-Profit Waterfall',
        exampleType: 'waterfall',
        explanation:
          'Combines high-visibility KPI totals with a bridge chart quantifying exact variance drivers from Gross Sales to Net Profit.',
        requiredVariables: 'Aggregated KPI totals + sequential positive/negative financial bridge components.',
        alternativeChart: 'Bullet chart (actual vs. target performance) or monthly trend sparklines.',
        commonMistakes: 'Overloading executive views with 15+ unrelated charts lacking clear visual hierarchy.',
        businessApplications: 'Monthly board packs, P&L variance reviews, operational KPI governance.',
        rulePath,
      };
  }
}

export const ChartSelectionGuide: React.FC = () => {
  const { dataset, filteredRecords } = useDataset();
  const [objective, setObjective] = useState<ObjectiveId>('compare');
  const [dataType, setDataType] = useState<DataTypeId>('categorical');

  const recs = filteredRecords.length > 0 ? filteredRecords : dataset.records;
  const rec = useMemo(() => getRuleBasedRecommendation(objective, dataType), [objective, dataType]);

  const { previewData, previewLayout } = useMemo<{ previewData: Data[]; previewLayout: Partial<Layout> }>(() => {
    switch (rec.exampleType) {
      case 'bar':
      case 'geo-bar': {
        const countries = getCountryPerformance(recs).reverse();
        return {
          previewData: [
            {
              type: 'bar',
              orientation: 'h',
              y: countries.map((c) => c.country),
              x: countries.map((c) => c.sales),
              marker: { color: '#0F766E' },
            },
          ],
          previewLayout: {
            margin: { l: 120, r: 20, t: 16, b: 44 },
            xaxis: { title: { text: 'Net Sales ($)' }, gridcolor: '#E2E8F0' },
          },
        };
      }
      case 'line': {
        const monthly = getMonthlySeries(recs);
        return {
          previewData: [
            {
              type: 'scatter',
              mode: 'lines+markers',
              x: monthly.map((m) => m.label),
              y: monthly.map((m) => m.sales),
              line: { color: '#2563EB', width: 2.5 },
            },
          ],
          previewLayout: { yaxis: { title: { text: 'Net Sales ($)' }, gridcolor: '#E2E8F0' } },
        };
      }
      case 'donut': {
        const segs = getSegmentPerformance(recs);
        return {
          previewData: [
            {
              type: 'pie',
              labels: segs.map((s) => s.segment),
              values: segs.map((s) => s.sales),
              hole: 0.5,
              marker: { colors: ['#0F766E', '#2563EB', '#E9A23B', '#E76F51', '#475569'] },
            },
          ],
          previewLayout: { margin: { l: 16, r: 16, t: 16, b: 16 } },
        };
      }
      case 'histogram': {
        return {
          previewData: [
            {
              type: 'histogram',
              x: recs.map((r) => r.Profit ?? 0),
              nbinsx: 22,
              marker: { color: '#0F766E', line: { color: '#FFFFFF', width: 1 } },
            },
          ],
          previewLayout: {
            xaxis: { title: { text: 'Profit ($)' } },
            yaxis: { title: { text: 'Frequency' }, gridcolor: '#E2E8F0' },
          },
        };
      }
      case 'scatter': {
        return {
          previewData: [
            {
              type: 'scatter',
              mode: 'markers',
              x: recs.map((r) => r.Discounts ?? 0),
              y: recs.map((r) => r.Profit ?? 0),
              marker: { color: '#2563EB', size: 7, opacity: 0.7 },
            },
          ],
          previewLayout: {
            xaxis: { title: { text: 'Discounts ($)' }, gridcolor: '#E2E8F0' },
            yaxis: { title: { text: 'Profit ($)' }, gridcolor: '#E2E8F0' },
          },
        };
      }
      case 'heatmap': {
        const cols = ['Units Sold', 'Gross Sales', 'Discounts', 'Sales', 'COGS', 'Profit'];
        const z = calculateCorrelationMatrix(recs, cols);
        return {
          previewData: [
            {
              type: 'heatmap',
              z,
              x: cols,
              y: cols,
              zmin: -1,
              zmax: 1,
              colorscale: [
                [0, '#E76F51'],
                [0.5, '#F8FAFC'],
                [1, '#0F766E'],
              ],
              text: z.map((r) => r.map((v) => v.toFixed(2))) as unknown as string[],
              texttemplate: '%{text}',
            } as Data,
          ],
          previewLayout: { margin: { l: 96, r: 12, t: 12, b: 74 } },
        };
      }
      case 'sankey': {
        const segs = Array.from(new Set(recs.map((r) => r.Segment)));
        const prods = Array.from(new Set(recs.map((r) => r.Product)));
        const nodes = [...segs, ...prods];
        const map = new Map<string, number>();
        for (const r of recs) {
          const k = `${r.Segment}|||${r.Product}`;
          map.set(k, (map.get(k) ?? 0) + Math.max(0, r.Sales ?? 0));
        }
        const source: number[] = [];
        const target: number[] = [];
        const value: number[] = [];
        for (const [k, v] of map.entries()) {
          const [s, p] = k.split('|||');
          source.push(segs.indexOf(s));
          target.push(segs.length + prods.indexOf(p));
          value.push(v);
        }
        return {
          previewData: [
            {
              type: 'sankey',
              node: { label: nodes, pad: 12, thickness: 16, color: '#0F766E' },
              link: { source, target, value, color: 'rgba(15, 118, 110, 0.25)' },
            } as Data,
          ],
          previewLayout: { margin: { l: 10, r: 10, t: 10, b: 10 } },
        };
      }
      case 'treemap': {
        const prods = getProductPerformance(recs);
        return {
          previewData: [
            {
              type: 'treemap',
              labels: ['All Products', ...prods.map((p) => p.product)],
              parents: ['', ...prods.map(() => 'All Products')],
              values: [prods.reduce((a, p) => a + p.sales, 0), ...prods.map((p) => p.sales)],
              branchvalues: 'total',
              marker: { colorscale: 'Teal' },
            } as Data,
          ],
          previewLayout: { margin: { l: 8, r: 8, t: 8, b: 8 } },
        };
      }
      case 'scatter3d': {
        return {
          previewData: [
            {
              type: 'scatter3d',
              mode: 'markers',
              x: recs.map((r) => r.Sales ?? 0),
              y: recs.map((r) => r.Discounts ?? 0),
              z: recs.map((r) => r.Profit ?? 0),
              marker: { size: 4, color: '#0F766E', opacity: 0.78 },
            },
          ],
          previewLayout: {
            margin: { l: 0, r: 0, t: 8, b: 0 },
            scene: {
              xaxis: { title: { text: 'Sales' } },
              yaxis: { title: { text: 'Discounts' } },
              zaxis: { title: { text: 'Profit' } },
            },
          },
        };
      }
      case 'waterfall':
      default: {
        const gross = recs.reduce((a, r) => a + (r['Gross Sales'] ?? 0), 0);
        const disc = recs.reduce((a, r) => a + (r.Discounts ?? 0), 0);
        const sales = recs.reduce((a, r) => a + (r.Sales ?? 0), 0);
        const cogs = recs.reduce((a, r) => a + (r.COGS ?? 0), 0);
        const profit = recs.reduce((a, r) => a + (r.Profit ?? 0), 0);
        return {
          previewData: [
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
          previewLayout: { yaxis: { title: { text: 'USD ($)' }, gridcolor: '#E2E8F0' } },
        };
      }
    }
  }, [rec.exampleType, recs]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#64748B]">07. Chart Selection Guide</p>
        <h1 className="text-2xl font-bold text-[#111827] tracking-tight mt-0.5">
          Which Chart Should I Use?
        </h1>
        <p className="text-xs text-[#64748B] mt-1">
          Transparent rule-based chart decision tool — select your analytical objective and data type to get an immediate visual recommendation.
        </p>
      </div>

      {/* Step 1 & Step 2 Selectors */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-lg p-5">
          <h2 className="text-xs font-semibold text-[#111827] mb-3">Step 1 — Select Analytical Objective</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {OBJECTIVES.map((obj) => (
              <button
                key={obj.id}
                type="button"
                onClick={() => setObjective(obj.id)}
                className={`px-3 py-2 text-left text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  objective === obj.id
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-white text-[#334155] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                }`}
              >
                {obj.label}
              </button>
            ))}
          </div>
        </section>

        <section className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-lg p-5">
          <h2 className="text-xs font-semibold text-[#111827] mb-3">Step 2 — Select Primary Data Type</h2>
          <div className="grid grid-cols-2 gap-2">
            {DATA_TYPES.map((dt) => (
              <button
                key={dt.id}
                type="button"
                onClick={() => setDataType(dt.id)}
                className={`px-3 py-2 text-left text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  dataType === dt.id
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-white text-[#334155] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                }`}
              >
                {dt.label}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Recommendation Output */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
          <div className="pb-3 border-b border-[#E2E8F0]">
            <div className="text-[11px] font-mono text-[#64748B]">Rule-Based Recommendation</div>
            <h2 className="text-xl font-bold text-[#0F766E] mt-1">{rec.chartName}</h2>
            <p className="text-[11px] text-[#64748B] mt-1 font-mono">{rec.rulePath}</p>
          </div>

          <dl className="space-y-3 text-xs">
            <div>
              <dt className="font-semibold text-[#111827]">Why This Chart Works</dt>
              <dd className="text-[#475569] mt-0.5 leading-relaxed">{rec.explanation}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#111827]">Required Variables</dt>
              <dd className="text-[#475569] mt-0.5 leading-relaxed">{rec.requiredVariables}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#2563EB]">Alternative Chart</dt>
              <dd className="text-[#475569] mt-0.5 leading-relaxed">{rec.alternativeChart}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#E76F51]">Common Mistakes to Avoid</dt>
              <dd className="text-[#475569] mt-0.5 leading-relaxed">{rec.commonMistakes}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#111827]">Relevant Business Applications</dt>
              <dd className="text-[#475569] mt-0.5 leading-relaxed">{rec.businessApplications}</dd>
            </div>
          </dl>
        </section>

        <section className="xl:col-span-7 bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title={`Live Example: ${rec.chartName}`}
            subtitle={`Rendered dynamically using your active dataset (${dataset.recordCount} records)`}
            showControls
            exportFilename={`recommended-${rec.exampleType}`}
            height={370}
            data={previewData}
            layout={previewLayout}
          />
        </section>
      </div>
    </div>
  );
};
