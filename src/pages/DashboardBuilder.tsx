import React, { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js';
import { Plus, Trash2, ArrowUp, ArrowDown, Save, Download, Zap, CheckCircle2 } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { PlotlyChart } from '../components/PlotlyChart';
import type { AggregationMethod, CustomDashboardWidget } from '../types/data';
import {
  calculateKPIs,
  formatCurrency,
  formatNumber,
  formatPercent,
  getMonthlySeries,
  groupAndAggregate,
} from '../utils/analytics';

const WORKFLOW_STEPS = [
  '1. Select Data',
  '2. Define Business Question',
  '3. Select KPI',
  '4. Choose Chart',
  '5. Configure Variables',
  '6. Preview Visualization',
  '7. Add to Dashboard',
  '8. Interpret Findings',
];

const COLOR_SCHEMES: Record<'teal' | 'blue' | 'slate' | 'warm', string[]> = {
  teal: ['#0F766E', '#14B8A6', '#0D9488', '#2DD4BF', '#115E59'],
  blue: ['#2563EB', '#3B82F6', '#1D4ED8', '#60A5FA', '#1E40AF'],
  slate: ['#334155', '#475569', '#64748B', '#0F172A', '#94A3B8'],
  warm: ['#E9A23B', '#E76F51', '#D97706', '#F4A261', '#B45309'],
};

const STORAGE_KEY = 'data-to-decisions-custom-dashboard-v1';

const DEFAULT_WIDGETS: CustomDashboardWidget[] = [
  {
    id: 'kpi-rev',
    kind: 'kpi',
    title: 'Total Revenue',
    kpiMetric: 'totalRevenue',
  },
  {
    id: 'kpi-prof',
    kind: 'kpi',
    title: 'Total Profit',
    kpiMetric: 'totalProfit',
  },
  {
    id: 'chart-initial',
    kind: 'chart',
    title: 'Net Sales by Country',
    businessQuestion: 'Which country generates the highest net revenue?',
    chartType: 'bar',
    xColumn: 'Country',
    yColumn: 'Sales',
    groupColumn: '',
    aggregation: 'sum',
    colorScheme: 'teal',
  },
];

export const DashboardBuilder: React.FC = () => {
  const { dataset, distinctOptions } = useDataset();

  const [widgets, setWidgets] = useState<CustomDashboardWidget[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback to default
    }
    return DEFAULT_WIDGETS;
  });

  // Builder form state
  const [businessQuestion, setBusinessQuestion] = useState('Which product generates the highest net profit?');
  const [chartTitle, setChartTitle] = useState('Profit by Product');
  const [chartType, setChartType] = useState<'bar' | 'line' | 'area' | 'pie' | 'scatter' | 'box'>('bar');
  const [xColumn, setXColumn] = useState('Product');
  const [yColumn, setYColumn] = useState('Profit');
  const [groupColumn, setGroupColumn] = useState('');
  const [aggregation, setAggregation] = useState<AggregationMethod>('sum');
  const [colorScheme, setColorScheme] = useState<'teal' | 'blue' | 'slate' | 'warm'>('teal');
  const [kpiToAdd, setKpiToAdd] = useState<NonNullable<CustomDashboardWidget['kpiMetric']>>('profitMargin');

  // Dashboard-level filter
  const [dashCountryFilter, setDashCountryFilter] = useState<string>('');
  const [dashSegmentFilter, setDashSegmentFilter] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');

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

  const dashboardRecords = useMemo(() => {
    return dataset.records.filter((r) => {
      if (dashCountryFilter && r.Country !== dashCountryFilter) return false;
      if (dashSegmentFilter && r.Segment !== dashSegmentFilter) return false;
      return true;
    });
  }, [dataset.records, dashCountryFilter, dashSegmentFilter]);

  const dashKpis = useMemo(() => calculateKPIs(dashboardRecords), [dashboardRecords]);

  const buildPlotForConfig = (
    cfg: Pick<CustomDashboardWidget, 'chartType' | 'xColumn' | 'yColumn' | 'groupColumn' | 'aggregation' | 'colorScheme'>
  ): { data: Data[]; layout: Partial<Layout> } => {
    const type = cfg.chartType ?? 'bar';
    const xCol = cfg.xColumn || categoricalCols[0] || 'Country';
    const yCol = cfg.yColumn || numericalCols[0] || 'Sales';
    const agg = cfg.aggregation ?? 'sum';
    const palette = COLOR_SCHEMES[cfg.colorScheme ?? 'teal'];

    if (type === 'line' || type === 'area') {
      const monthly = getMonthlySeries(dashboardRecords);
      const metricKey = yCol === 'Profit' ? 'profit' : yCol === 'COGS' ? 'cogs' : yCol === 'Discounts' ? 'discounts' : 'sales';
      return {
        data: [
          {
            type: 'scatter',
            mode: type === 'line' ? 'lines+markers' : 'lines',
            fill: type === 'area' ? 'tozeroy' : undefined,
            x: monthly.map((m) => m.label),
            y: monthly.map((m) => m[metricKey]),
            line: { color: palette[0], width: 2.5 },
          },
        ],
        layout: { yaxis: { title: { text: yCol }, gridcolor: '#E2E8F0' } },
      };
    }

    if (type === 'pie') {
      const grouped = groupAndAggregate(dashboardRecords, xCol, yCol, 'sum').filter((g) => g.value > 0);
      return {
        data: [
          {
            type: 'pie',
            labels: grouped.map((g) => g.key),
            values: grouped.map((g) => g.value),
            hole: 0.45,
            marker: { colors: palette },
          },
        ],
        layout: { margin: { l: 12, r: 12, t: 12, b: 12 } },
      };
    }

    if (type === 'scatter') {
      const xNum = numericalCols.includes(xCol) ? xCol : numericalCols[0] ?? 'Sales';
      return {
        data: [
          {
            type: 'scatter',
            mode: 'markers',
            x: dashboardRecords.map((r) => Number(r[xNum] ?? 0)),
            y: dashboardRecords.map((r) => Number(r[yCol] ?? 0)),
            marker: { color: palette[0], size: 7, opacity: 0.72 },
          },
        ],
        layout: {
          xaxis: { title: { text: xNum }, gridcolor: '#E2E8F0' },
          yaxis: { title: { text: yCol }, gridcolor: '#E2E8F0' },
        },
      };
    }

    if (type === 'box') {
      const cats = Array.from(new Set(dashboardRecords.map((r) => String(r[xCol] ?? 'Unknown')))).slice(0, 6);
      return {
        data: cats.map((cat, idx) => ({
          type: 'box' as const,
          name: cat,
          y: dashboardRecords
            .filter((r) => String(r[xCol] ?? 'Unknown') === cat)
            .map((r) => r[yCol])
            .filter((v): v is number => typeof v === 'number'),
          marker: { color: palette[idx % palette.length] },
        })),
        layout: { yaxis: { title: { text: yCol }, gridcolor: '#E2E8F0' }, showlegend: false },
      };
    }

    // Default bar chart (with optional grouping)
    if (cfg.groupColumn) {
      const xKeys = Array.from(new Set(dashboardRecords.map((r) => String(r[xCol] ?? 'Unknown')))).sort();
      const gKeys = Array.from(new Set(dashboardRecords.map((r) => String(r[cfg.groupColumn!] ?? 'Unknown')))).slice(0, 5);
      return {
        data: gKeys.map((gk, idx) => {
          const sub = dashboardRecords.filter((r) => String(r[cfg.groupColumn!] ?? 'Unknown') === gk);
          const map = new Map(groupAndAggregate(sub, xCol, yCol, agg).map((i) => [i.key, i.value]));
          return {
            type: 'bar',
            name: gk,
            x: xKeys,
            y: xKeys.map((xk) => map.get(xk) ?? 0),
            marker: { color: palette[idx % palette.length] },
          };
        }),
        layout: {
          barmode: 'group',
          yaxis: { title: { text: `${agg.toUpperCase()}(${yCol})` }, gridcolor: '#E2E8F0' },
          legend: { orientation: 'h', y: 1.14 },
        },
      };
    }

    const grouped = groupAndAggregate(dashboardRecords, xCol, yCol, agg).sort((a, b) => b.value - a.value);
    return {
      data: [
        {
          type: 'bar',
          x: grouped.map((g) => g.key),
          y: grouped.map((g) => g.value),
          marker: { color: palette[0] },
        },
      ],
      layout: { yaxis: { title: { text: `${agg.toUpperCase()}(${yCol})` }, gridcolor: '#E2E8F0' } },
    };
  };

  const previewPlot = useMemo(
    () =>
      buildPlotForConfig({
        chartType,
        xColumn,
        yColumn,
        groupColumn,
        aggregation,
        colorScheme,
      }),
    [chartType, xColumn, yColumn, groupColumn, aggregation, colorScheme, dashboardRecords]
  );

  const flashStatus = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 2500);
  };

  const handleAddChart = () => {
    const newWidget: CustomDashboardWidget = {
      id: `chart-${Date.now()}`,
      kind: 'chart',
      title: chartTitle.trim() || `${yColumn} by ${xColumn}`,
      businessQuestion,
      chartType,
      xColumn,
      yColumn,
      groupColumn,
      aggregation,
      colorScheme,
    };
    setWidgets((prev) => [...prev, newWidget]);
    flashStatus(`Added "${newWidget.title}" to your custom dashboard.`);
  };

  const handleAddKpi = () => {
    const labelMap: Record<NonNullable<CustomDashboardWidget['kpiMetric']>, string> = {
      totalRevenue: 'Total Revenue',
      totalProfit: 'Total Profit',
      totalCost: 'Total Cost (COGS)',
      totalUnitsSold: 'Total Units Sold',
      profitMargin: 'Profit Margin %',
      totalDiscounts: 'Total Discounts',
    };
    setWidgets((prev) => [
      {
        id: `kpi-${Date.now()}`,
        kind: 'kpi',
        title: labelMap[kpiToAdd],
        kpiMetric: kpiToAdd,
      },
      ...prev,
    ]);
    flashStatus(`Added KPI card "${labelMap[kpiToAdd]}".`);
  };

  const handleQuickDemo = () => {
    setBusinessQuestion('How does revenue vary across customer segments?');
    setChartTitle('Revenue by Customer Segment');
    setChartType('bar');
    setXColumn('Segment');
    setYColumn('Sales');
    setGroupColumn('');
    setAggregation('sum');
    setColorScheme('blue');
    flashStatus('Loaded 30-second classroom demo configuration — click "Add Chart to Dashboard".');
  };

  const moveWidget = (index: number, dir: -1 | 1) => {
    setWidgets((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeWidget = (id: string) => {
    setWidgets((prev) => prev.filter((w) => w.id !== id));
  };

  const handleSaveConfig = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(widgets));
      flashStatus('Dashboard configuration saved locally in browser storage.');
    } catch {
      flashStatus('Unable to write to local storage.');
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      dataset: dataset.name,
      filters: { country: dashCountryFilter || 'All', segment: dashSegmentFilter || 'All' },
      kpis: dashKpis,
      widgets,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'custom-dashboard-config.json';
    link.click();
    URL.revokeObjectURL(url);
    flashStatus('Exported dashboard configuration JSON.');
  };

  const renderKpiValue = (metric?: CustomDashboardWidget['kpiMetric']) => {
    switch (metric) {
      case 'totalRevenue':
        return formatCurrency(dashKpis.totalRevenue, true);
      case 'totalProfit':
        return formatCurrency(dashKpis.totalProfit, true);
      case 'totalCost':
        return formatCurrency(dashKpis.totalCost, true);
      case 'totalUnitsSold':
        return formatNumber(dashKpis.totalUnitsSold);
      case 'profitMargin':
        return formatPercent(dashKpis.profitMargin, 1);
      case 'totalDiscounts':
        return formatCurrency(dashKpis.totalDiscounts, true);
      default:
        return '—';
    }
  };

  const kpiWidgets = widgets.filter((w) => w.kind === 'kpi');
  const chartWidgets = widgets.filter((w) => w.kind === 'chart');

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#64748B]">11. Build Your Dashboard</p>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight mt-0.5">
            Interactive Guided Dashboard Builder
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            Follow the 8-step analytical workflow to construct, preview, rearrange, filter, and export a custom BI dashboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleQuickDemo}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-[#E9A23B]" />
            30s Demo Preset
          </button>
          <button
            type="button"
            onClick={handleSaveConfig}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save Config
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#0D635C] whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Dashboard
          </button>
        </div>
      </div>

      {/* Guided 8-Step Strip */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#475569]">
          {WORKFLOW_STEPS.map((step, i) => (
            <React.Fragment key={step}>
              <span className="font-medium text-[#111827]">{step}</span>
              {i < WORKFLOW_STEPS.length - 1 && <span className="text-[#CBD5E1]">→</span>}
            </React.Fragment>
          ))}
        </div>
      </section>

      {statusMessage && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-md text-xs text-[#166534]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Builder Studio + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#111827]">Configure New Component</h2>

          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">
              Step 2 · Business Question
            </label>
            <input
              type="text"
              value={businessQuestion}
              onChange={(e) => setBusinessQuestion(e.target.value)}
              className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-md"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">Chart Title</label>
              <input
                type="text"
                value={chartTitle}
                onChange={(e) => setChartTitle(e.target.value)}
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">Step 4 · Chart Type</label>
              <select
                value={chartType}
                onChange={(e) => setChartType(e.target.value as typeof chartType)}
                className="w-full h-9 px-2 text-xs border border-[#E2E8F0] rounded-md bg-white"
              >
                <option value="bar">Bar / Column Chart</option>
                <option value="line">Monthly Line Chart</option>
                <option value="area">Monthly Area Chart</option>
                <option value="pie">Donut / Pie Chart</option>
                <option value="scatter">Scatter Plot</option>
                <option value="box">Box Plot</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">Step 5 · X-Axis Variable</label>
              <select
                value={xColumn}
                onChange={(e) => setXColumn(e.target.value)}
                className="w-full h-9 px-2 text-xs border border-[#E2E8F0] rounded-md bg-white"
              >
                {(chartType === 'scatter' ? numericalCols : categoricalCols).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">Y-Axis Metric</label>
              <select
                value={yColumn}
                onChange={(e) => setYColumn(e.target.value)}
                className="w-full h-9 px-2 text-xs border border-[#E2E8F0] rounded-md bg-white"
              >
                {numericalCols.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">Group By</label>
              <select
                value={groupColumn}
                onChange={(e) => setGroupColumn(e.target.value)}
                className="w-full h-9 px-2 text-xs border border-[#E2E8F0] rounded-md bg-white"
              >
                <option value="">None</option>
                {categoricalCols.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">Aggregation</label>
              <select
                value={aggregation}
                onChange={(e) => setAggregation(e.target.value as AggregationMethod)}
                className="w-full h-9 px-2 text-xs border border-[#E2E8F0] rounded-md bg-white"
              >
                <option value="sum">Sum</option>
                <option value="avg">Average</option>
                <option value="median">Median</option>
                <option value="count">Count</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">Color Scheme</label>
              <select
                value={colorScheme}
                onChange={(e) => setColorScheme(e.target.value as typeof colorScheme)}
                className="w-full h-9 px-2 text-xs border border-[#E2E8F0] rounded-md bg-white"
              >
                <option value="teal">Teal (Primary)</option>
                <option value="blue">Enterprise Blue</option>
                <option value="slate">Neutral Slate</option>
                <option value="warm">Amber / Coral</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddChart}
            className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#0D635C] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Step 7 · Add Chart to Dashboard
          </button>

          {/* Add KPI card sub-panel */}
          <div className="pt-4 border-t border-[#E2E8F0] space-y-2">
            <label className="block text-[11px] font-semibold text-[#111827]">Step 3 · Add KPI Card</label>
            <div className="flex gap-2">
              <select
                value={kpiToAdd}
                onChange={(e) => setKpiToAdd(e.target.value as typeof kpiToAdd)}
                className="flex-1 h-9 px-2 text-xs border border-[#E2E8F0] rounded-md bg-white"
              >
                <option value="totalRevenue">Total Revenue</option>
                <option value="totalProfit">Total Profit</option>
                <option value="totalCost">Total Cost (COGS)</option>
                <option value="totalUnitsSold">Total Units Sold</option>
                <option value="profitMargin">Profit Margin (%)</option>
                <option value="totalDiscounts">Total Discounts</option>
              </select>
              <button
                type="button"
                onClick={handleAddKpi}
                className="inline-flex items-center gap-1 px-3 h-9 text-xs font-semibold text-[#111827] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add KPI
              </button>
            </div>
          </div>
        </section>

        {/* Step 6: Live Chart Preview */}
        <section className="xl:col-span-7 bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title={`Step 6 · Live Preview: ${chartTitle || 'Untitled Chart'}`}
            subtitle={businessQuestion}
            showControls
            height={365}
            data={previewPlot.data}
            layout={previewPlot.layout}
          />
        </section>
      </div>

      {/* Assembled Custom Dashboard Canvas */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">
              Your Custom Dashboard ({widgets.length} Components)
            </h2>
            <p className="text-xs text-[#64748B]">
              Apply dashboard-level filters, reorder components, or inspect Step 8 findings live.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={dashCountryFilter}
              onChange={(e) => setDashCountryFilter(e.target.value)}
              className="h-9 px-2.5 text-xs bg-white border border-[#E2E8F0] rounded-md"
            >
              <option value="">All Countries</option>
              {distinctOptions.countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={dashSegmentFilter}
              onChange={(e) => setDashSegmentFilter(e.target.value)}
              className="h-9 px-2.5 text-xs bg-white border border-[#E2E8F0] rounded-md"
            >
              <option value="">All Segments</option>
              {distinctOptions.segments.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* KPI Row */}
        {kpiWidgets.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {kpiWidgets.map((w) => (
              <div key={w.id} className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex items-start justify-between">
                <div>
                  <div className="text-xs text-[#64748B]">{w.title}</div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-[#0F766E] mt-1">
                    {renderKpiValue(w.kpiMetric)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeWidget(w.id)}
                  aria-label={`Remove ${w.title}`}
                  className="p-1 text-[#94A3B8] hover:text-[#E76F51] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Chart Grid */}
        {chartWidgets.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-10 text-center text-xs text-[#64748B]">
            No charts added yet. Configure a chart above and click &quot;Add Chart to Dashboard&quot;.
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {chartWidgets.map((w) => {
              const globalIdx = widgets.findIndex((item) => item.id === w.id);
              const built = buildPlotForConfig(w);
              return (
                <div key={w.id} className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#111827]">{w.title}</h3>
                      {w.businessQuestion && (
                        <p className="text-xs text-[#64748B] mt-0.5">{w.businessQuestion}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveWidget(globalIdx, -1)}
                        title="Move earlier"
                        className="p-1 text-[#64748B] hover:text-[#111827] hover:bg-[#F1F5F9] rounded cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveWidget(globalIdx, 1)}
                        title="Move later"
                        className="p-1 text-[#64748B] hover:text-[#111827] hover:bg-[#F1F5F9] rounded cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeWidget(w.id)}
                        title="Remove chart"
                        className="p-1 text-[#64748B] hover:text-[#E76F51] hover:bg-[#FEF2F2] rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <PlotlyChart
                    height={300}
                    exportFilename={`custom-${w.id}`}
                    data={built.data}
                    layout={built.layout}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
