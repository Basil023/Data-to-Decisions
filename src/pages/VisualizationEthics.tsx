import React, { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js';
import { useDataset } from '../context/DatasetContext';
import { PlotlyChart } from '../components/PlotlyChart';
import { formatCurrency, getCountryPerformance, getMonthlySeries, getProductPerformance } from '../utils/analytics';

type EthicsCaseId =
  | 'truncated-axis'
  | '3d-pie'
  | 'cherry-picked'
  | 'excessive-colors'
  | 'dual-axis'
  | 'cluttered-dashboard'
  | 'missing-labels';

interface EthicsCase {
  id: EthicsCaseId;
  title: string;
  misleadingLabel: string;
  correctedLabel: string;
  whyDistorts: string;
  fixPrinciple: string;
}

const ETHICS_CASES: EthicsCase[] = [
  {
    id: 'truncated-axis',
    title: '1. Truncated Bar Axis vs. Zero Baseline',
    misleadingLabel: 'Misleading: Truncated Y-Axis',
    correctedLabel: 'Corrected: Zero-Baseline Axis',
    whyDistorts:
      'Bar charts encode quantitative values through length. Starting the Y-axis above zero visually exaggerates modest differences — making a ~15% lead appear like a 300% dominance.',
    fixPrinciple: 'Always start bar and column axes at zero so visual length stays strictly proportional to numerical magnitude.',
  },
  {
    id: '3d-pie',
    title: '2. Decorative 3D Pie vs. Accurate 2D Bar',
    misleadingLabel: 'Misleading: Tilted 3D Perspective Pie',
    correctedLabel: 'Corrected: Sorted 2D Horizontal Bar',
    whyDistorts:
      'Perspective tilt enlarges foreground slices and foreshortens rear slices, distorting perceived market share while making subtle rank comparisons almost impossible.',
    fixPrinciple: 'Replace decorative 3D pies with sorted 2D horizontal bar charts using direct data labels.',
  },
  {
    id: 'cherry-picked',
    title: '3. Cherry-Picked Time Period vs. Complete Context',
    misleadingLabel: 'Misleading: Selective 4-Month Window',
    correctedLabel: 'Corrected: Full Reporting Timeline',
    whyDistorts:
      'Selecting only a brief upward or downward slice hides broader seasonality and creates an illusion of permanent growth or collapse.',
    fixPrinciple: 'Display the full available reporting horizon and clearly disclose the start and end dates.',
  },
  {
    id: 'excessive-colors',
    title: '4. Excessive Rainbow Colours vs. Meaningful Highlighting',
    misleadingLabel: 'Misleading: Saturated Multi-Hue Rainbow',
    correctedLabel: 'Corrected: Focus Accent + Neutral Grey',
    whyDistorts:
      'Assigning bright, unrelated hues to every bar creates visual noise, obscures the focal message, and fails colour-vision deficiency accessibility.',
    fixPrinciple: 'Use muted neutral grey for context and reserve a single high-contrast accent colour to guide preattentive attention.',
  },
  {
    id: 'dual-axis',
    title: '5. Misleading Dual-Axis vs. Separate Aligned Charts',
    misleadingLabel: 'Misleading: Manipulated Dual Y-Axes',
    correctedLabel: 'Corrected: Synchronized Stacked Panels',
    whyDistorts:
      'Arbitrarily scaling two independent Y-axes can force unrelated series to cross or track together, fabricating false visual correlations.',
    fixPrinciple: 'Separate metrics with different scales into aligned small multiples sharing the same X-axis.',
  },
  {
    id: 'cluttered-dashboard',
    title: '6. Cluttered Chartjunk vs. Clean Visual Hierarchy',
    misleadingLabel: 'Misleading: Heavy Grids, Borders & Unsorted Bars',
    correctedLabel: 'Corrected: High Data-Ink Ratio Design',
    whyDistorts:
      'Heavy gridlines, redundant annotations, unsorted bars, and competing markers exhaust working memory and bury the actual signal.',
    fixPrinciple: 'Maximize Tufte’s data-ink ratio: remove unnecessary chartjunk, sort meaningfully, and establish crisp hierarchy.',
  },
  {
    id: 'missing-labels',
    title: '7. Missing Labels & Units vs. Properly Labelled Chart',
    misleadingLabel: 'Misleading: No Title, Axis Units or Source',
    correctedLabel: 'Corrected: Explicit Title, Units & Source',
    whyDistorts:
      'Without axis units (USD vs. units vs. %), timeframe, or data source, audiences guess the metric and routinely misread scale by orders of magnitude.',
    fixPrinciple: 'Every analytical chart must state what is measured, the exact units, time range, and source attribution.',
  },
];

export const VisualizationEthics: React.FC = () => {
  const { dataset, filteredRecords } = useDataset();
  const [selectedCaseId, setSelectedCaseId] = useState<EthicsCaseId>('truncated-axis');
  const [viewMode, setViewMode] = useState<'side-by-side' | 'toggle'>('side-by-side');
  const [toggleState, setToggleState] = useState<'misleading' | 'corrected'>('misleading');

  const recs = filteredRecords.length > 0 ? filteredRecords : dataset.records;
  const countries = useMemo(() => getCountryPerformance(recs), [recs]);
  const products = useMemo(() => getProductPerformance(recs), [recs]);
  const monthly = useMemo(() => getMonthlySeries(recs), [recs]);

  const activeCase = ETHICS_CASES.find((c) => c.id === selectedCaseId) ?? ETHICS_CASES[0];

  const comparisonCharts = useMemo(() => {
    switch (selectedCaseId) {
      case 'truncated-axis': {
        const minSales = Math.min(...countries.map((c) => c.sales), 0);
        const maxSales = Math.max(...countries.map((c) => c.sales), 1);
        const truncatedMin = Math.max(0, minSales * 0.9);
        const xs = countries.map((c) => c.country);
        const ys = countries.map((c) => c.sales);

        return {
          misleading: {
            data: [{ type: 'bar', x: xs, y: ys, marker: { color: '#E76F51' } }] as Data[],
            layout: {
              yaxis: {
                title: { text: 'Sales ($) — Truncated!' },
                range: [truncatedMin, maxSales * 1.04],
                gridcolor: '#E2E8F0',
              },
            } as Partial<Layout>,
          },
          corrected: {
            data: [{ type: 'bar', x: xs, y: ys, marker: { color: '#0F766E' } }] as Data[],
            layout: {
              yaxis: {
                title: { text: 'Sales ($) — Zero Baseline' },
                range: [0, maxSales * 1.1],
                gridcolor: '#E2E8F0',
              },
            } as Partial<Layout>,
          },
        };
      }

      case '3d-pie': {
        const sorted = [...products].sort((a, b) => a.profit - b.profit);
        return {
          misleading: {
            custom3DPie: true,
            data: [] as Data[],
            layout: {} as Partial<Layout>,
          },
          corrected: {
            data: [
              {
                type: 'bar',
                orientation: 'h',
                y: sorted.map((p) => p.product),
                x: sorted.map((p) => p.profit),
                text: sorted.map((p) => formatCurrency(p.profit, true)),
                textposition: 'outside',
                marker: { color: '#0F766E' },
              },
            ] as Data[],
            layout: {
              margin: { l: 84, r: 58, t: 16, b: 44 },
              xaxis: { title: { text: 'Total Profit ($)' }, rangemode: 'tozero', gridcolor: '#E2E8F0' },
            } as Partial<Layout>,
          },
        };
      }

      case 'cherry-picked': {
        const cherry = monthly.slice(Math.max(0, monthly.length - 5), Math.max(4, monthly.length - 1));
        return {
          misleading: {
            data: [
              {
                type: 'scatter',
                mode: 'lines+markers',
                x: cherry.map((m) => m.label),
                y: cherry.map((m) => m.sales),
                line: { color: '#E76F51', width: 3 },
              },
            ] as Data[],
            layout: {
              yaxis: { title: { text: 'Sales ($) — Selective Window' }, gridcolor: '#E2E8F0' },
            } as Partial<Layout>,
          },
          corrected: {
            data: [
              {
                type: 'scatter',
                mode: 'lines+markers',
                x: monthly.map((m) => m.label),
                y: monthly.map((m) => m.sales),
                line: { color: '#0F766E', width: 2.5 },
              },
            ] as Data[],
            layout: {
              yaxis: { title: { text: 'Sales ($) — Complete Context' }, rangemode: 'tozero', gridcolor: '#E2E8F0' },
            } as Partial<Layout>,
          },
        };
      }

      case 'excessive-colors': {
        const sorted = [...products].sort((a, b) => b.profit - a.profit);
        const topProd = sorted[0]?.product;
        const rainbow = ['#FF00FF', '#00FF00', '#FF6600', '#FFFF00', '#00FFFF', '#FF0066'];
        return {
          misleading: {
            data: [
              {
                type: 'bar',
                x: sorted.map((p) => p.product),
                y: sorted.map((p) => p.profit),
                marker: { color: sorted.map((_, i) => rainbow[i % rainbow.length]) },
              },
            ] as Data[],
            layout: {
              yaxis: { title: { text: 'Profit ($)' }, gridcolor: '#E2E8F0' },
            } as Partial<Layout>,
          },
          corrected: {
            data: [
              {
                type: 'bar',
                x: sorted.map((p) => p.product),
                y: sorted.map((p) => p.profit),
                marker: {
                  color: sorted.map((p) => (p.product === topProd ? '#0F766E' : '#CBD5E1')),
                },
              },
            ] as Data[],
            layout: {
              yaxis: { title: { text: 'Profit ($)' }, gridcolor: '#E2E8F0' },
            } as Partial<Layout>,
          },
        };
      }

      case 'dual-axis': {
        const maxSales = Math.max(...monthly.map((m) => m.sales), 1);
        const minDisc = Math.min(...monthly.map((m) => m.discounts), 0);
        const maxDisc = Math.max(...monthly.map((m) => m.discounts), 1);
        return {
          misleading: {
            data: [
              {
                type: 'scatter',
                mode: 'lines+markers',
                name: 'Sales (Left)',
                x: monthly.map((m) => m.label),
                y: monthly.map((m) => m.sales),
                line: { color: '#2563EB', width: 2.5 },
              },
              {
                type: 'scatter',
                mode: 'lines+markers',
                name: 'Discounts (Manipulated Right)',
                x: monthly.map((m) => m.label),
                y: monthly.map((m) => m.discounts),
                yaxis: 'y2',
                line: { color: '#E76F51', width: 2.5 },
              },
            ] as Data[],
            layout: {
              yaxis: { title: { text: 'Sales ($)' }, range: [0, maxSales * 1.15] },
              yaxis2: {
                title: { text: 'Discounts ($)' },
                overlaying: 'y',
                side: 'right',
                range: [minDisc * 0.85, maxDisc * 1.05],
              },
              legend: { orientation: 'h', y: 1.14 },
            } as Partial<Layout>,
          },
          corrected: {
            data: [
              {
                type: 'scatter',
                mode: 'lines+markers',
                name: 'Net Sales',
                x: monthly.map((m) => m.label),
                y: monthly.map((m) => m.sales),
                xaxis: 'x',
                yaxis: 'y',
                line: { color: '#0F766E', width: 2 },
              },
              {
                type: 'scatter',
                mode: 'lines+markers',
                name: 'Discounts',
                x: monthly.map((m) => m.label),
                y: monthly.map((m) => m.discounts),
                xaxis: 'x',
                yaxis: 'y2',
                line: { color: '#E9A23B', width: 2 },
              },
            ] as Data[],
            layout: {
              grid: { rows: 2, columns: 1, pattern: 'coupled', roworder: 'top to bottom' },
              yaxis: { title: { text: 'Sales ($)' }, rangemode: 'tozero', domain: [0.55, 1] },
              yaxis2: { title: { text: 'Discounts ($)' }, rangemode: 'tozero', domain: [0, 0.42] },
              legend: { orientation: 'h', y: 1.14 },
            } as Partial<Layout>,
          },
        };
      }

      case 'cluttered-dashboard': {
        const unsorted = [...countries].sort((a, b) => a.country.localeCompare(b.country));
        const sorted = [...countries].sort((a, b) => b.sales - a.sales);
        return {
          misleading: {
            data: [
              {
                type: 'bar',
                name: 'Sales',
                x: unsorted.map((c) => c.country),
                y: unsorted.map((c) => c.sales),
                marker: { color: '#7C3AED', line: { color: '#000000', width: 2 } },
              },
              {
                type: 'bar',
                name: 'COGS',
                x: unsorted.map((c) => c.country),
                y: unsorted.map((c) => c.cogs),
                marker: { color: '#F59E0B', line: { color: '#000000', width: 2 } },
              },
              {
                type: 'bar',
                name: 'Profit',
                x: unsorted.map((c) => c.country),
                y: unsorted.map((c) => c.profit),
                marker: { color: '#EC4899', line: { color: '#000000', width: 2 } },
              },
            ] as Data[],
            layout: {
              plot_bgcolor: '#E2E8F0',
              xaxis: { showgrid: true, gridcolor: '#64748B', gridwidth: 1.5 },
              yaxis: { showgrid: true, gridcolor: '#64748B', gridwidth: 1.5 },
            } as Partial<Layout>,
          },
          corrected: {
            data: [
              {
                type: 'bar',
                name: 'Net Revenue',
                x: sorted.map((c) => c.country),
                y: sorted.map((c) => c.sales),
                marker: { color: '#0F766E' },
              },
            ] as Data[],
            layout: {
              yaxis: { title: { text: 'Net Revenue ($)' }, gridcolor: '#E2E8F0' },
              xaxis: { showgrid: false },
            } as Partial<Layout>,
          },
        };
      }

      case 'missing-labels': {
        const sorted = [...countries].sort((a, b) => b.profit - a.profit);
        return {
          misleading: {
            data: [
              {
                type: 'bar',
                x: sorted.map((_, i) => `M${i + 1}`),
                y: sorted.map((c) => c.profit),
                marker: { color: '#94A3B8' },
                hoverinfo: 'none',
              },
            ] as Data[],
            layout: {
              xaxis: { title: { text: '' } },
              yaxis: { title: { text: '' }, showticklabels: false },
            } as Partial<Layout>,
          },
          corrected: {
            data: [
              {
                type: 'bar',
                x: sorted.map((c) => c.country),
                y: sorted.map((c) => c.profit),
                text: sorted.map((c) => formatCurrency(c.profit, true)),
                textposition: 'outside',
                marker: { color: '#0F766E' },
              },
            ] as Data[],
            layout: {
              xaxis: { title: { text: 'Country Market' } },
              yaxis: { title: { text: 'Net Profit (USD $)' }, gridcolor: '#E2E8F0' },
            } as Partial<Layout>,
          },
        };
      }
    }
  }, [selectedCaseId, countries, products, monthly]);

  // Custom tilted 3D-effect pie SVG using the exact same product profit shares
  const renderTilted3DPie = () => {
    const positives = products.filter((p) => p.profit > 0);
    const total = positives.reduce((a, p) => a + p.profit, 0) || 1;
    const colors = ['#E76F51', '#E9A23B', '#2563EB', '#0F766E', '#6366F1', '#64748B'];
    let angle = 0;
    const slices = positives.map((p, idx) => {
      const sweep = (p.profit / total) * Math.PI * 2;
      const start = angle;
      const end = angle + sweep;
      angle = end;
      const rx = 110;
      const ry = 54; // Severe elliptical tilt exaggerates front slices
      const cx = 175;
      const cy = 115;
      const x1 = cx + rx * Math.cos(start);
      const y1 = cy + ry * Math.sin(start);
      const x2 = cx + rx * Math.cos(end);
      const y2 = cy + ry * Math.sin(end);
      const largeArc = sweep > Math.PI ? 1 : 0;
      const d = `M ${cx} ${cy} L ${x1} ${y1} A ${rx} ${ry} 0 ${largeArc} 1 ${x2} ${y2} Z`;
      const dSide = `M ${x1} ${y1} A ${rx} ${ry} 0 ${largeArc} 1 ${x2} ${y2} L ${x2} ${y2 + 26} A ${rx} ${ry} 0 ${largeArc} 0 ${x1} ${y1 + 26} Z`;
      return { name: p.product, share: (p.profit / total) * 100, d, dSide, color: colors[idx % colors.length] };
    });

    return (
      <div className="h-[310px] flex flex-col items-center justify-center">
        <svg viewBox="0 0 350 220" className="w-full max-w-sm">
          {slices.map((s) => (
            <path key={`side-${s.name}`} d={s.dSide} fill={s.color} opacity={0.62} stroke="#FFFFFF" strokeWidth={0.6} />
          ))}
          {slices.map((s) => (
            <path key={s.name} d={s.d} fill={s.color} stroke="#FFFFFF" strokeWidth={1.2} />
          ))}
        </svg>
        <div className="flex flex-wrap justify-center gap-3 text-[11px] text-[#475569] mt-2">
          {slices.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 inline-block rounded-xs" style={{ backgroundColor: s.color }} />
              {s.name} ({s.share.toFixed(1)}%)
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#64748B]">08. Visualization Ethics</p>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight mt-0.5">Can Charts Lie?</h1>
          <p className="text-xs text-[#64748B] mt-1">
            Interactive before-and-after comparisons built from the exact same underlying dataset values.
          </p>
        </div>

        {/* View Mode Switch */}
        <div className="flex items-center gap-1 p-1 bg-[#E2E8F0]/60 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('side-by-side')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'side-by-side' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#475569]'
            }`}
          >
            Side-by-Side
          </button>
          <button
            type="button"
            onClick={() => setViewMode('toggle')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'toggle' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#475569]'
            }`}
          >
            Interactive Toggle
          </button>
        </div>
      </div>

      {/* Case Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {ETHICS_CASES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedCaseId(c.id)}
            className={`px-3 py-2 text-left text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
              selectedCaseId === c.id
                ? 'bg-[#111827] text-white border-[#111827]'
                : 'bg-white text-[#334155] border-[#E2E8F0] hover:bg-[#F8FAFC]'
            }`}
          >
            {c.title}
          </button>
        ))}
      </div>

      {/* Comparison Display */}
      {viewMode === 'side-by-side' ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <section className="bg-white border border-[#FECACA] rounded-lg p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-[#991B1B]">{activeCase.misleadingLabel}</h2>
              <span className="text-[11px] font-medium text-[#E76F51]">Distorted Encoding</span>
            </div>
            {'custom3DPie' in comparisonCharts.misleading && comparisonCharts.misleading.custom3DPie ? (
              renderTilted3DPie()
            ) : (
              <PlotlyChart
                height={310}
                data={comparisonCharts.misleading.data}
                layout={comparisonCharts.misleading.layout}
              />
            )}
          </section>

          <section className="bg-white border border-[#99F6E4] rounded-lg p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-[#0F766E]">{activeCase.correctedLabel}</h2>
              <span className="text-[11px] font-medium text-[#0F766E]">Accurate Encoding</span>
            </div>
            <PlotlyChart
              height={310}
              data={comparisonCharts.corrected.data}
              layout={comparisonCharts.corrected.layout}
            />
          </section>
        </div>
      ) : (
        <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-[#111827]">
              {toggleState === 'misleading' ? activeCase.misleadingLabel : activeCase.correctedLabel}
            </h2>
            <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-md">
              <button
                type="button"
                onClick={() => setToggleState('misleading')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  toggleState === 'misleading' ? 'bg-[#E76F51] text-white' : 'text-[#475569]'
                }`}
              >
                Show Misleading
              </button>
              <button
                type="button"
                onClick={() => setToggleState('corrected')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  toggleState === 'corrected' ? 'bg-[#0F766E] text-white' : 'text-[#475569]'
                }`}
              >
                Show Corrected
              </button>
            </div>
          </div>

          {toggleState === 'misleading' &&
          'custom3DPie' in comparisonCharts.misleading &&
          comparisonCharts.misleading.custom3DPie ? (
            renderTilted3DPie()
          ) : (
            <PlotlyChart
              height={340}
              data={
                toggleState === 'misleading'
                  ? comparisonCharts.misleading.data
                  : comparisonCharts.corrected.data
              }
              layout={
                toggleState === 'misleading'
                  ? comparisonCharts.misleading.layout
                  : comparisonCharts.corrected.layout
              }
            />
          )}
        </section>
      )}

      {/* Explanation of Selected Case */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div>
          <h3 className="font-bold text-[#991B1B]">Why This Visualization Distorts Interpretation</h3>
          <p className="text-[#475569] mt-1.5 leading-relaxed">{activeCase.whyDistorts}</p>
        </div>
        <div>
          <h3 className="font-bold text-[#0F766E]">Ethical Correction Principle</h3>
          <p className="text-[#475569] mt-1.5 leading-relaxed">{activeCase.fixPrinciple}</p>
        </div>
      </section>

      {/* Foundational Ethics & Visual Perception Curriculum */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
        <div className="border-b border-[#E2E8F0] pb-3">
          <h2 className="text-base font-bold text-[#111827]">
            Foundations of Honest &amp; Accessible Data Visualization
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Core perceptual and ethical principles governing enterprise business intelligence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
          <div>
            <h3 className="font-semibold text-[#111827]">Gestalt Principles</h3>
            <p className="text-[#475569] mt-1 leading-relaxed">
              Proximity, similarity, enclosure, continuity, and closure explain how the human brain automatically groups marks before conscious reading begins.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-[#111827]">Preattentive Attributes</h3>
            <p className="text-[#475569] mt-1 leading-relaxed">
              Position, length, hue contrast, size, and orientation are processed in under 250ms. Reserve high-contrast accents for the single insight you want seen first.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-[#111827]">Visual Hierarchy</h3>
            <p className="text-[#475569] mt-1 leading-relaxed">
              Guide readers cleanly from takeaway headline → KPI summary → primary chart → supporting detail using typography, alignment, and generous whitespace.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-[#111827]">Accessibility &amp; Colour-Vision Deficiency</h3>
            <p className="text-[#475569] mt-1 leading-relaxed">
              ~8% of men experience red-green deficiency. Pair teal/blue/amber/coral contrast with direct labels, shapes, or text — never rely on red/green hue alone.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-[#111827]">Data Integrity</h3>
            <p className="text-[#475569] mt-1 leading-relaxed">
              Never drop unfavourable rows, fabricate estimates, or conceal missing data. Document exclusions and report sample size (n) transparently.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-[#111827]">Source Transparency</h3>
            <p className="text-[#475569] mt-1 leading-relaxed">
              Always state data provenance, collection timeframe, and whether values are actual operational records or illustrative teaching examples.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-[#111827]">Ethical Communication</h3>
            <p className="text-[#475569] mt-1 leading-relaxed">
              Distinguish clearly between observed correlation and proven causation. State uncertainty and caveats alongside recommendations.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-[#111827]">Colour-Safe Palette Reference</h3>
            <div className="mt-2 space-y-1.5">
              {[
                { name: 'Teal (Setup / Primary)', hex: '#0F766E' },
                { name: 'Blue (Secondary)', hex: '#2563EB' },
                { name: 'Amber (Resolution)', hex: '#E9A23B' },
                { name: 'Coral (Conflict)', hex: '#E76F51' },
              ].map((sw) => (
                <div key={sw.hex} className="flex items-center gap-2 font-mono text-[11px] text-[#334155]">
                  <span className="w-3.5 h-3.5 rounded-xs shrink-0" style={{ backgroundColor: sw.hex }} />
                  <span>{sw.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
