import React, { useEffect, useMemo, useState } from 'react';
import type { Data } from 'plotly.js';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { PlotlyChart } from './PlotlyChart';
import {
  calculateKPIs,
  formatCurrency,
  formatNumber,
  formatPercent,
  getCountryPerformance,
  getMonthlySeries,
  getProductPerformance,
} from '../utils/analytics';
import { LAB_ATTENDANCE_DATA } from '../data/specializedDatasets';

const STAGES = [
  { num: 1, title: 'Raw Data', subtitle: 'How raw spreadsheet records become structured analytical tables' },
  { num: 2, title: 'Executive Dashboard', subtitle: 'Turning 700+ transactions into 6 KPIs and decision-ready visuals' },
  { num: 3, title: 'Choosing the Right Chart', subtitle: 'Matching analytical intent and data type to perceptual accuracy' },
  { num: 4, title: '2D and 3D Visualization', subtitle: 'Interactive 3D exploration versus accurate 2D orthogonal comparison' },
  { num: 5, title: 'Interactive Filtering', subtitle: 'Click a market to cross-filter every connected metric instantaneously' },
  { num: 6, title: 'Visualization Ethics', subtitle: 'Can charts lie? Comparing truncated axes against an honest zero baseline' },
  { num: 7, title: 'Data Storytelling & Decisions', subtitle: 'From ordinary chart to ABT narrative and evidence-based action' },
];

export const PresentationMode: React.FC = () => {
  const { dataset, isPresentationMode, setPresentationMode } = useDataset();
  const [stageIdx, setStageIdx] = useState(0);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);

  // Interactive demo states inside presentation stages
  const [stage3Goal, setStage3Goal] = useState<'compare' | 'trend' | 'relationship'>('compare');
  const [stage5Country, setStage5Country] = useState<string | null>(null);
  const [stage6Mode, setStage6Mode] = useState<'misleading' | 'corrected'>('misleading');
  const [stage7StoryMode, setStage7StoryMode] = useState<'storytelling' | 'ordinary'>('storytelling');

  useEffect(() => {
    if (!isPresentationMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        setStageIdx((i) => Math.min(STAGES.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setStageIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Escape') {
        setPresentationMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPresentationMode, setPresentationMode]);

  useEffect(() => {
    const onFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const kpis = useMemo(() => calculateKPIs(dataset.records), [dataset.records]);
  const countries = useMemo(() => getCountryPerformance(dataset.records), [dataset.records]);
  const monthly = useMemo(() => getMonthlySeries(dataset.records), [dataset.records]);

  const stage5Records = useMemo(
    () => (stage5Country ? dataset.records.filter((r) => r.Country === stage5Country) : dataset.records),
    [dataset.records, stage5Country]
  );
  const stage5Kpis = useMemo(() => calculateKPIs(stage5Records), [stage5Records]);
  const stage5Products = useMemo(() => getProductPerformance(stage5Records), [stage5Records]);

  if (!isPresentationMode) return null;

  const currentStage = STAGES[stageIdx];

  const handleToggleBrowserFs = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // fullscreen may be restricted in iframe sandboxes
    }
  };

  const handleResetDemo = () => {
    setStageIdx(0);
    setStage3Goal('compare');
    setStage5Country(null);
    setStage6Mode('misleading');
    setStage7StoryMode('storytelling');
  };

  const handleExit = async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // ignore
      }
    }
    setPresentationMode(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#F7F8FA] flex flex-col overflow-hidden">
      {/* Clean Classroom Top Header */}
      <header className="h-16 px-6 bg-white border-b border-[#E2E8F0] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <span className="text-base font-bold text-[#111827] whitespace-nowrap">Data to Decisions</span>
          <span className="text-[#CBD5E1]" aria-hidden="true">/</span>
          <span className="text-sm font-semibold text-[#0F766E] truncate">
            Stage {currentStage.num} of {STAGES.length} — {currentStage.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetDemo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111827] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo
          </button>
          <button
            type="button"
            onClick={handleToggleBrowserFs}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111827] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
          >
            {isBrowserFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {isBrowserFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </button>
          <button
            type="button"
            onClick={handleExit}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#111827] rounded-md hover:bg-[#1E293B] whitespace-nowrap cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Exit Presentation
          </button>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="h-1.5 bg-[#E2E8F0] w-full shrink-0">
        <div
          className="h-full bg-[#0F766E] transition-all duration-200"
          style={{ width: `${((stageIdx + 1) / STAGES.length) * 100}%` }}
        />
      </div>

      {/* Main Classroom Stage Viewport */}
      <main className="flex-1 overflow-y-auto p-6 lg:p-10">
        <div className="max-w-7xl mx-auto space-y-6">
          <div>
            <p className="text-sm font-mono font-semibold text-[#0F766E]">
              STAGE 0{currentStage.num} / 0{STAGES.length}
            </p>
            <h1 className="text-3xl lg:text-4xl font-bold text-[#111827] tracking-tight mt-1">
              {currentStage.title}
            </h1>
            <p className="text-base text-[#475569] mt-1">{currentStage.subtitle}</p>
          </div>

          {/* STAGE 1 — Raw Data */}
          {stageIdx === 0 && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                  <div className="text-sm text-[#64748B]">Records Loaded</div>
                  <div className="text-3xl font-bold font-mono tabular-nums text-[#111827] mt-1">
                    {formatNumber(dataset.recordCount)}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                  <div className="text-sm text-[#64748B]">Variables Detected</div>
                  <div className="text-3xl font-bold font-mono tabular-nums text-[#0F766E] mt-1">
                    {dataset.variableCount}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                  <div className="text-sm text-[#64748B]">Missing Cells</div>
                  <div className="text-3xl font-bold font-mono tabular-nums text-[#111827] mt-1">
                    {dataset.missingCellCount}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                  <div className="text-sm text-[#64748B]">Date Coverage</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#111827] mt-2">
                    {dataset.dateRange.start} → {dataset.dateRange.end}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
                <div className="px-5 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] text-sm font-semibold text-[#111827]">
                  Sample Raw Financial Records (First 7 Rows · {dataset.sourceLabel})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-[#64748B] text-left">
                        <th className="py-3 px-4">Segment</th>
                        <th className="py-3 px-4">Country</th>
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Discount Band</th>
                        <th className="py-3 px-4 text-right">Units Sold</th>
                        <th className="py-3 px-4 text-right">Sales</th>
                        <th className="py-3 px-4 text-right">Profit</th>
                        <th className="py-3 px-4">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {dataset.records.slice(0, 7).map((r) => (
                        <tr key={r._rowIndex}>
                          <td className="py-2.5 px-4 font-medium">{r.Segment}</td>
                          <td className="py-2.5 px-4">{r.Country}</td>
                          <td className="py-2.5 px-4">{r.Product}</td>
                          <td className="py-2.5 px-4">{r['Discount Band']}</td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                            {formatNumber(r['Units Sold'] ?? 0)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                            {formatCurrency(r.Sales ?? 0)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#0F766E] font-semibold">
                            {formatCurrency(r.Profit ?? 0)}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-[#64748B]">{r.Date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 2 — Executive Dashboard */}
          {stageIdx === 1 && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
                {[
                  { label: 'Total Revenue', val: formatCurrency(kpis.totalRevenue, true), color: 'text-[#0F766E]' },
                  { label: 'Total Profit', val: formatCurrency(kpis.totalProfit, true), color: 'text-[#0F766E]' },
                  { label: 'Total Cost', val: formatCurrency(kpis.totalCost, true), color: 'text-[#111827]' },
                  { label: 'Units Sold', val: formatNumber(kpis.totalUnitsSold), color: 'text-[#111827]' },
                  { label: 'Profit Margin', val: formatPercent(kpis.profitMargin, 1), color: 'text-[#2563EB]' },
                  { label: 'Total Discounts', val: formatCurrency(kpis.totalDiscounts, true), color: 'text-[#E76F51]' },
                ].map((c) => (
                  <div key={c.label} className="bg-white border border-[#E2E8F0] rounded-lg p-4">
                    <div className="text-xs font-medium text-[#64748B]">{c.label}</div>
                    <div className={`text-2xl font-bold font-mono tabular-nums mt-1.5 ${c.color}`}>{c.val}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                  <PlotlyChart
                    title="Monthly Net Sales & Profit"
                    height={330}
                    data={[
                      {
                        type: 'scatter',
                        mode: 'lines+markers',
                        name: 'Sales',
                        x: monthly.map((m) => m.label),
                        y: monthly.map((m) => m.sales),
                        line: { color: '#2563EB', width: 3 },
                      },
                      {
                        type: 'scatter',
                        mode: 'lines+markers',
                        name: 'Profit',
                        x: monthly.map((m) => m.label),
                        y: monthly.map((m) => m.profit),
                        line: { color: '#0F766E', width: 3 },
                      },
                    ]}
                    layout={{ legend: { orientation: 'h', y: 1.12 }, yaxis: { gridcolor: '#E2E8F0' } }}
                  />
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                  <PlotlyChart
                    title="Sales by Country"
                    height={330}
                    data={[
                      {
                        type: 'bar',
                        orientation: 'h',
                        y: [...countries].reverse().map((c) => c.country),
                        x: [...countries].reverse().map((c) => c.sales),
                        marker: { color: '#0F766E' },
                      },
                    ]}
                    layout={{ margin: { l: 130, r: 20, t: 10, b: 44 }, xaxis: { gridcolor: '#E2E8F0' } }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STAGE 3 — Choosing the Right Chart */}
          {stageIdx === 2 && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-3">
                {(
                  [
                    { id: 'compare', label: 'Objective: Compare Categories → Horizontal Bar' },
                    { id: 'trend', label: 'Objective: Understand Trends → Line Chart' },
                    { id: 'relationship', label: 'Objective: Identify Relationships → Scatter Plot' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setStage3Goal(g.id)}
                    className={`px-4 py-2.5 text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
                      stage3Goal === g.id
                        ? 'bg-[#0F766E] text-white border-[#0F766E]'
                        : 'bg-white text-[#111827] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-lg p-6">
                <PlotlyChart
                  height={370}
                  data={
                    stage3Goal === 'compare'
                      ? [
                          {
                            type: 'bar',
                            orientation: 'h',
                            y: [...countries].reverse().map((c) => c.country),
                            x: [...countries].reverse().map((c) => c.sales),
                            marker: { color: '#0F766E' },
                          },
                        ]
                      : stage3Goal === 'trend'
                        ? [
                            {
                              type: 'scatter',
                              mode: 'lines+markers',
                              x: monthly.map((m) => m.label),
                              y: monthly.map((m) => m.sales),
                              line: { color: '#2563EB', width: 3 },
                            },
                          ]
                        : [
                            {
                              type: 'scatter',
                              mode: 'markers',
                              x: dataset.records.map((r) => r.Discounts ?? 0),
                              y: dataset.records.map((r) => r.Profit ?? 0),
                              marker: { color: '#0F766E', size: 8, opacity: 0.7 },
                            },
                          ]
                  }
                  layout={
                    stage3Goal === 'compare'
                      ? { margin: { l: 140, r: 24, t: 16, b: 48 }, xaxis: { title: { text: 'Net Sales ($)' } } }
                      : stage3Goal === 'trend'
                        ? { yaxis: { title: { text: 'Monthly Net Sales ($)' } } }
                        : {
                            xaxis: { title: { text: 'Discounts ($)' } },
                            yaxis: { title: { text: 'Profit ($)' } },
                          }
                  }
                />
              </div>
            </div>
          )}

          {/* STAGE 4 — 2D and 3D Visualization */}
          {stageIdx === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                  <PlotlyChart
                    title="2D Scatter: Sales vs. Profit (Precise Orthogonal Axes)"
                    height={360}
                    data={[
                      {
                        type: 'scatter',
                        mode: 'markers',
                        x: dataset.records.map((r) => r.Sales ?? 0),
                        y: dataset.records.map((r) => r.Profit ?? 0),
                        marker: { color: '#2563EB', size: 7, opacity: 0.65 },
                      },
                    ]}
                    layout={{
                      xaxis: { title: { text: 'Sales ($)' }, gridcolor: '#E2E8F0' },
                      yaxis: { title: { text: 'Profit ($)' }, gridcolor: '#E2E8F0' },
                    }}
                  />
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                  <PlotlyChart
                    title="Interactive 3D Scatter: Sales × Discounts × Profit (Drag to Rotate)"
                    height={360}
                    data={[
                      {
                        type: 'scatter3d',
                        mode: 'markers',
                        x: dataset.records.map((r) => r.Sales ?? 0),
                        y: dataset.records.map((r) => r.Discounts ?? 0),
                        z: dataset.records.map((r) => r.Profit ?? 0),
                        marker: {
                          size: 4.5,
                          color: dataset.records.map((r) => r.Profit ?? 0),
                          colorscale: 'Teal',
                          opacity: 0.8,
                        },
                      },
                    ]}
                    layout={{
                      margin: { l: 0, r: 0, t: 10, b: 0 },
                      scene: {
                        xaxis: { title: { text: 'Sales' } },
                        yaxis: { title: { text: 'Discounts' } },
                        zaxis: { title: { text: 'Profit' } },
                      },
                    }}
                  />
                </div>
              </div>
              <div className="p-4 bg-white border border-[#E2E8F0] rounded-lg text-sm text-[#334155]">
                <strong className="text-[#111827]">Key Teaching Point:</strong> Interactive 3D reveals three-variable spatial structure when rotated, but never use decorative 3D for simple 2D business comparisons where perspective distortion reduces reading accuracy.
              </div>
            </div>
          )}

          {/* STAGE 5 — Interactive Filtering */}
          {stageIdx === 4 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E2E8F0] rounded-lg p-4">
                <div className="text-sm text-[#111827]">
                  {stage5Country ? (
                    <>
                      <strong>{stage5Country} selected.</strong> All connected KPIs and product profitability updated live.
                    </>
                  ) : (
                    <>Select any country below to demonstrate live cross-filtering:</>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setStage5Country(null)}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md border cursor-pointer ${
                      !stage5Country ? 'bg-[#111827] text-white border-[#111827]' : 'bg-white text-[#334155] border-[#E2E8F0]'
                    }`}
                  >
                    All Countries
                  </button>
                  {countries.map((c) => (
                    <button
                      key={c.country}
                      type="button"
                      onClick={() => setStage5Country(c.country)}
                      className={`px-3 py-1.5 text-sm font-medium rounded-md border cursor-pointer ${
                        stage5Country === c.country
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-white text-[#334155] border-[#E2E8F0]'
                      }`}
                    >
                      {c.country}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                  <div className="text-sm text-[#64748B]">Filtered Revenue</div>
                  <div className="text-3xl font-bold font-mono tabular-nums text-[#0F766E] mt-1">
                    {formatCurrency(stage5Kpis.totalRevenue, true)}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                  <div className="text-sm text-[#64748B]">Filtered Profit</div>
                  <div className="text-3xl font-bold font-mono tabular-nums text-[#111827] mt-1">
                    {formatCurrency(stage5Kpis.totalProfit, true)}
                  </div>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                  <div className="text-sm text-[#64748B]">Filtered Margin</div>
                  <div className="text-3xl font-bold font-mono tabular-nums text-[#2563EB] mt-1">
                    {formatPercent(stage5Kpis.profitMargin, 1)}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
                <PlotlyChart
                  title={`Profit by Product (${stage5Country ?? 'All Countries'})`}
                  height={300}
                  data={[
                    {
                      type: 'bar',
                      x: stage5Products.map((p) => p.product),
                      y: stage5Products.map((p) => p.profit),
                      marker: { color: '#2563EB' },
                    },
                  ]}
                  layout={{ yaxis: { title: { text: 'Net Profit ($)' }, gridcolor: '#E2E8F0' } }}
                />
              </div>
            </div>
          )}

          {/* STAGE 6 — Visualization Ethics */}
          {stageIdx === 5 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-3 bg-white border border-[#E2E8F0] rounded-lg p-4">
                <div className="text-sm font-medium text-[#111827]">
                  Same Country Sales data — toggle to expose how truncating the Y-axis distorts perception:
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-md">
                  <button
                    type="button"
                    onClick={() => setStage6Mode('misleading')}
                    className={`px-4 py-1.5 text-sm font-semibold rounded cursor-pointer ${
                      stage6Mode === 'misleading' ? 'bg-[#E76F51] text-white' : 'text-[#475569]'
                    }`}
                  >
                    Misleading (Truncated Axis)
                  </button>
                  <button
                    type="button"
                    onClick={() => setStage6Mode('corrected')}
                    className={`px-4 py-1.5 text-sm font-semibold rounded cursor-pointer ${
                      stage6Mode === 'corrected' ? 'bg-[#0F766E] text-white' : 'text-[#475569]'
                    }`}
                  >
                    Corrected (Zero Baseline)
                  </button>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-lg p-6">
                <PlotlyChart
                  title={
                    stage6Mode === 'misleading'
                      ? 'MISLEADING: Truncated Y-Axis exaggerates differences between countries'
                      : 'CORRECTED: Zero-Baseline Y-Axis reveals proportional market scale'
                  }
                  height={360}
                  data={[
                    {
                      type: 'bar',
                      x: countries.map((c) => c.country),
                      y: countries.map((c) => c.sales),
                      marker: { color: stage6Mode === 'misleading' ? '#E76F51' : '#0F766E' },
                    },
                  ]}
                  layout={{
                    yaxis: {
                      title: { text: 'Net Sales ($)' },
                      range:
                        stage6Mode === 'misleading'
                          ? [Math.min(...countries.map((c) => c.sales)) * 0.9, Math.max(...countries.map((c) => c.sales)) * 1.04]
                          : [0, Math.max(...countries.map((c) => c.sales)) * 1.12],
                      gridcolor: '#E2E8F0',
                    },
                  }}
                />
              </div>
            </div>
          )}

          {/* STAGE 7 — Data Storytelling and Decisions */}
          {stageIdx === 6 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E2E8F0] rounded-lg p-4">
                <div className="text-sm text-[#111827]">
                  <strong>Illustrative Lab Attendance Story (ABT Framework):</strong> Toggle Ordinary vs. Storytelling Chart
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-md">
                  <button
                    type="button"
                    onClick={() => setStage7StoryMode('ordinary')}
                    className={`px-4 py-1.5 text-sm font-semibold rounded cursor-pointer ${
                      stage7StoryMode === 'ordinary' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#475569]'
                    }`}
                  >
                    Ordinary Chart
                  </button>
                  <button
                    type="button"
                    onClick={() => setStage7StoryMode('storytelling')}
                    className={`px-4 py-1.5 text-sm font-semibold rounded cursor-pointer ${
                      stage7StoryMode === 'storytelling' ? 'bg-[#0F766E] text-white' : 'text-[#475569]'
                    }`}
                  >
                    Storytelling Chart (AND · BUT · THEREFORE)
                  </button>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-lg p-6">
                <PlotlyChart
                  title={
                    stage7StoryMode === 'ordinary'
                      ? 'Weekly Lab Attendance (%)'
                      : 'Attendance plunged from 90% to 45%, then rebounded to 87% after pair programming'
                  }
                  height={340}
                  data={
                    stage7StoryMode === 'ordinary'
                      ? [
                          {
                            type: 'scatter',
                            mode: 'lines+markers',
                            x: LAB_ATTENDANCE_DATA.map((d) => d.label),
                            y: LAB_ATTENDANCE_DATA.map((d) => d.attendance),
                            line: { color: '#64748B', width: 2.5 },
                          },
                        ]
                      : ([
                          {
                            type: 'scatter',
                            mode: 'lines+markers',
                            name: 'Setup (Teal)',
                            x: LAB_ATTENDANCE_DATA.slice(0, 4).map((d) => d.label),
                            y: LAB_ATTENDANCE_DATA.slice(0, 4).map((d) => d.attendance),
                            line: { color: '#0F766E', width: 4 },
                            marker: { size: 10 },
                          },
                          {
                            type: 'scatter',
                            mode: 'lines+markers',
                            name: 'Conflict (Coral)',
                            x: LAB_ATTENDANCE_DATA.slice(3, 8).map((d) => d.label),
                            y: LAB_ATTENDANCE_DATA.slice(3, 8).map((d) => d.attendance),
                            line: { color: '#E76F51', width: 4 },
                            marker: { size: 10 },
                          },
                          {
                            type: 'scatter',
                            mode: 'lines+markers',
                            name: 'Resolution (Amber)',
                            x: LAB_ATTENDANCE_DATA.slice(7, 12).map((d) => d.label),
                            y: LAB_ATTENDANCE_DATA.slice(7, 12).map((d) => d.attendance),
                            line: { color: '#E9A23B', width: 4 },
                            marker: { size: 10 },
                          },
                        ] as Data[])
                  }
                  layout={{
                    yaxis: { title: { text: 'Attendance (%)' }, range: [25, 105], gridcolor: '#E2E8F0' },
                    legend: { orientation: 'h', y: 1.12 },
                  }}
                />
              </div>

              <div className="p-4 bg-[#F0FDFA] border border-[#CCFBF1] rounded-lg text-sm text-[#111827]">
                <strong>Visualize. Analyse. Communicate. Decide.</strong> — Data becomes a decision only when accurate analysis is paired with honest visual encoding and clear narrative framing (remembering that observational recovery does not independently prove causation).
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Classroom Navigation Controls */}
      <footer className="h-16 px-6 bg-white border-t border-[#E2E8F0] flex items-center justify-between gap-4 shrink-0">
        <button
          type="button"
          disabled={stageIdx === 0}
          onClick={() => setStageIdx((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#111827] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] disabled:opacity-40 whitespace-nowrap cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Previous Stage
        </button>

        <div className="hidden md:flex items-center gap-1.5">
          {STAGES.map((st, idx) => (
            <button
              key={st.num}
              type="button"
              onClick={() => setStageIdx(idx)}
              title={`Stage ${st.num}: ${st.title}`}
              className={`px-2.5 py-1 text-xs font-mono font-semibold rounded transition-colors cursor-pointer ${
                idx === stageIdx
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-[#F1F5F9] text-[#64748B] hover:text-[#111827]'
              }`}
            >
              0{st.num}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={stageIdx === STAGES.length - 1}
          onClick={() => setStageIdx((i) => Math.min(STAGES.length - 1, i + 1))}
          className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#0D635C] disabled:opacity-40 whitespace-nowrap cursor-pointer"
        >
          Next Stage
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
};
