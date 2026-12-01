import React, { useEffect, useMemo, useState } from 'react';
import type { Data } from 'plotly.js';
import { Play, Pause, RotateCcw, MousePointerClick } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { PlotlyChart } from '../components/PlotlyChart';
import {
  calculateKPIs,
  formatCurrency,
  formatNumber,
  formatPercent,
  getCountryPerformance,
  getMonthlySeries,
  getProductPerformance,
  getSegmentPerformance,
} from '../utils/analytics';
import { generateSurfaceGrid } from '../data/specializedDatasets';

const PALETTE = ['#0F766E', '#2563EB', '#E9A23B', '#E76F51', '#475569', '#0D9488'];

export const InteractiveLab: React.FC = () => {
  const { dataset } = useDataset();
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [interactionMessage, setInteractionMessage] = useState<string>(
    'Click any country bar below to trigger live cross-filtering across all connected financial charts and KPIs.'
  );

  // Animated scatter controls
  const [isPlaying, setIsPlaying] = useState(false);
  const [frameIndex, setFrameIndex] = useState(0);

  // Dynamic 3D axis & surface frequency controls
  const [axisX3D, setAxisX3D] = useState<'Sales' | 'Gross Sales' | 'COGS'>('Sales');
  const [axisY3D, setAxisY3D] = useState<'Discounts' | 'Units Sold' | 'Sale Price'>('Discounts');
  const [surfaceFreq, setSurfaceFreq] = useState<number>(1.0);

  const allMonthly = useMemo(() => getMonthlySeries(dataset.records), [dataset.records]);

  useEffect(() => {
    if (!isPlaying || allMonthly.length === 0) return;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % allMonthly.length);
    }, 850);
    return () => window.clearInterval(timer);
  }, [isPlaying, allMonthly.length]);

  const connectedRecords = useMemo(() => {
    if (!selectedCountry) return dataset.records;
    return dataset.records.filter((r) => r.Country === selectedCountry);
  }, [dataset.records, selectedCountry]);

  const connectedKpis = useMemo(() => calculateKPIs(connectedRecords), [connectedRecords]);
  const countryPerf = useMemo(() => getCountryPerformance(dataset.records), [dataset.records]);
  const productPerf = useMemo(() => getProductPerformance(connectedRecords), [connectedRecords]);
  const segmentPerf = useMemo(() => getSegmentPerformance(connectedRecords), [connectedRecords]);
  const connectedMonthly = useMemo(() => getMonthlySeries(connectedRecords), [connectedRecords]);

  const handleSelectCountry = (country: string) => {
    if (selectedCountry === country) {
      setSelectedCountry(null);
      setInteractionMessage('Country filter cleared. All connected financial visualizations now display global totals.');
    } else {
      setSelectedCountry(country);
      setInteractionMessage(
        `${country} selected. All connected financial visualizations and KPIs have been filtered to ${country}.`
      );
    }
  };

  // Current animation frame data
  const activePeriod = allMonthly[frameIndex % Math.max(allMonthly.length, 1)];
  const animatedFrameRecords = useMemo(() => {
    if (!activePeriod) return connectedRecords;
    return connectedRecords.filter((r) => {
      const p =
        r.Date && /^\d{4}-\d{2}/.test(r.Date)
          ? r.Date.slice(0, 7)
          : `${r.Year ?? 0}-${String(r['Month Number'] ?? 0).padStart(2, '0')}`;
      return p === activePeriod.period;
    });
  }, [connectedRecords, activePeriod]);

  // Interactive Treemap & Sunburst hierarchy (Country -> Segment -> Product)
  const hierarchyData = useMemo(() => {
    const labels: string[] = ['Global Revenue'];
    const parents: string[] = [''];
    const values: number[] = [0];

    const cMap = new Map<string, number>();
    const csMap = new Map<string, number>();

    for (const r of connectedRecords) {
      const c = r.Country;
      const s = r.Segment;
      const val = Math.max(0, r.Sales ?? 0);
      cMap.set(c, (cMap.get(c) ?? 0) + val);
      csMap.set(`${c}|||${s}`, (csMap.get(`${c}|||${s}`) ?? 0) + val);
    }

    let total = 0;
    for (const [c, val] of cMap.entries()) {
      total += val;
      labels.push(c);
      parents.push('Global Revenue');
      values.push(val);
    }
    values[0] = total;

    for (const [k, val] of csMap.entries()) {
      const [c, s] = k.split('|||');
      labels.push(`${s} · ${c}`);
      parents.push(c);
      values.push(val);
    }

    return { labels, parents, values };
  }, [connectedRecords]);

  // Interactive Sankey (Segment -> Product)
  const sankeyTrace = useMemo<Data[]>(() => {
    const segs = Array.from(new Set(connectedRecords.map((r) => r.Segment)));
    const prods = Array.from(new Set(connectedRecords.map((r) => r.Product)));
    const nodes = [...segs, ...prods];
    const flowMap = new Map<string, number>();
    for (const r of connectedRecords) {
      const k = `${r.Segment}|||${r.Product}`;
      flowMap.set(k, (flowMap.get(k) ?? 0) + Math.max(0, r.Sales ?? 0));
    }
    const source: number[] = [];
    const target: number[] = [];
    const value: number[] = [];
    for (const [k, v] of flowMap.entries()) {
      const [s, p] = k.split('|||');
      source.push(segs.indexOf(s));
      target.push(segs.length + prods.indexOf(p));
      value.push(v);
    }
    return [
      {
        type: 'sankey',
        orientation: 'h',
        node: {
          pad: 14,
          thickness: 16,
          label: nodes,
          color: nodes.map((_, i) => (i < segs.length ? '#0F766E' : '#2563EB')),
        },
        link: {
          source,
          target,
          value,
          color: 'rgba(37, 99, 235, 0.2)',
        },
      } as Data,
    ];
  }, [connectedRecords]);

  // Interactive 3D Surface scaled by frequency slider
  const interactiveSurface = useMemo(() => {
    const base = generateSurfaceGrid(26);
    const zScaled = base.z.map((row, j) =>
      row.map((_, i) => {
        const x = base.x[i];
        const y = base.y[j];
        const r = Math.sqrt(x * x + y * y);
        return Number((Math.sin(r * surfaceFreq) / (0.3 * r + 0.65)).toFixed(4));
      })
    );
    return { x: base.x, y: base.y, z: zScaled };
  }, [surfaceFreq]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#64748B]">05. Interactive Visualization Lab</p>
        <h1 className="text-2xl font-bold text-[#111827] tracking-tight mt-0.5">
          Live Cross-Filtering, Drill-Down &amp; Dynamic Exploration
        </h1>
        <p className="text-xs text-[#64748B] mt-1">
          Demonstrates hover tooltips, zoom, pan, range sliders, animation, drill-down, legend filtering, and cross-filtering.
        </p>
      </div>

      {/* Live Interaction Explanation Banner */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <MousePointerClick className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-semibold text-[#111827]">Interaction Feedback: </span>
            <span className="text-[#334155]">{interactionMessage}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {countryPerf.map((c) => (
            <button
              key={c.country}
              type="button"
              onClick={() => handleSelectCountry(c.country)}
              className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                selectedCountry === c.country
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : 'bg-white text-[#334155] border-[#E2E8F0] hover:bg-[#F8FAFC]'
              }`}
            >
              {c.country}
            </button>
          ))}
          {selectedCountry && (
            <button
              type="button"
              onClick={() => {
                setSelectedCountry(null);
                setInteractionMessage('Selection cleared. Displaying global dataset across all markets.');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#E76F51] border border-[#FECACA] rounded hover:bg-[#FEF2F2] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>
      </section>

      {/* Connected KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4">
          <div className="text-xs text-[#64748B]">Active Scope Revenue</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#0F766E] mt-1">
            {formatCurrency(connectedKpis.totalRevenue, true)}
          </div>
          <div className="text-[11px] text-[#64748B] mt-0.5">{selectedCountry ?? 'All Countries'}</div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4">
          <div className="text-xs text-[#64748B]">Active Scope Profit</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#111827] mt-1">
            {formatCurrency(connectedKpis.totalProfit, true)}
          </div>
          <div className="text-[11px] text-[#64748B] mt-0.5">
            Margin: {formatPercent(connectedKpis.profitMargin, 1)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4">
          <div className="text-xs text-[#64748B]">Active Scope Units Sold</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#111827] mt-1">
            {formatNumber(connectedKpis.totalUnitsSold)}
          </div>
          <div className="text-[11px] text-[#64748B] mt-0.5">{connectedKpis.recordCount} records</div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4">
          <div className="text-xs text-[#64748B]">Active Scope Discounts</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#E76F51] mt-1">
            {formatCurrency(connectedKpis.totalDiscounts, true)}
          </div>
          <div className="text-[11px] text-[#64748B] mt-0.5">Click any country bar to filter</div>
        </div>
      </div>

      {/* Cross-Filtering Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title="1. Click a Country to Cross-Filter"
            subtitle="Click any bar to isolate that market across all panels"
            showControls
            height={280}
            onPointClick={(pt) => {
              if (typeof pt.x === 'string') handleSelectCountry(pt.x);
            }}
            data={[
              {
                type: 'bar',
                x: countryPerf.map((c) => c.country),
                y: countryPerf.map((c) => c.sales),
                marker: {
                  color: countryPerf.map((c) =>
                    !selectedCountry || c.country === selectedCountry ? '#0F766E' : '#CBD5E1'
                  ),
                },
                hovertemplate: '%{x}: $%{y:,.0f}<br>Click to filter<extra></extra>',
              },
            ]}
            layout={{
              margin: { l: 52, r: 12, t: 12, b: 64 },
              yaxis: { gridcolor: '#E2E8F0' },
            }}
          />
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title={`2. Connected Profit by Product (${selectedCountry ?? 'Global'})`}
            subtitle="Updates automatically when a country is selected"
            showControls
            height={280}
            data={[
              {
                type: 'bar',
                x: productPerf.map((p) => p.product),
                y: productPerf.map((p) => p.profit),
                marker: { color: '#2563EB' },
              },
            ]}
            layout={{
              margin: { l: 52, r: 12, t: 12, b: 48 },
              yaxis: { gridcolor: '#E2E8F0' },
            }}
          />
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title={`3. Connected Segment Mix (${selectedCountry ?? 'Global'})`}
            subtitle="Click legend entries to toggle individual segments"
            showControls
            height={280}
            data={[
              {
                type: 'pie',
                labels: segmentPerf.map((s) => s.segment),
                values: segmentPerf.map((s) => s.sales),
                hole: 0.48,
                marker: { colors: PALETTE },
              },
            ]}
            layout={{ margin: { l: 10, r: 10, t: 10, b: 10 } }}
          />
        </div>
      </div>

      {/* Animated Scatter + Interactive Time-Series with Range Slider */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#111827]">Animated Monthly Scatter Plot</h3>
              <p className="text-xs text-[#64748B]">
                Step through reporting months to observe Sales vs. Profit evolution ({activePeriod?.label ?? 'N/A'})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying((p) => !p);
                  setInteractionMessage(
                    !isPlaying ? 'Started monthly scatter animation.' : 'Paused monthly scatter animation.'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#0D635C] cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="font-mono text-[#111827] w-20 shrink-0">{activePeriod?.label ?? ''}</span>
            <input
              type="range"
              min={0}
              max={Math.max(0, allMonthly.length - 1)}
              value={frameIndex}
              onChange={(e) => {
                setIsPlaying(false);
                setFrameIndex(Number(e.target.value));
                setInteractionMessage(`Animation scrubbed to ${allMonthly[Number(e.target.value)]?.label}.`);
              }}
              className="flex-1 accent-[#0F766E]"
            />
          </div>

          <PlotlyChart
            height={300}
            exportFilename="interactive-animated-scatter"
            data={[
              {
                type: 'scatter',
                mode: 'markers',
                x: animatedFrameRecords.map((r) => r.Sales ?? 0),
                y: animatedFrameRecords.map((r) => r.Profit ?? 0),
                text: animatedFrameRecords.map(
                  (r) => `${r.Country} · ${r.Product} (${r.Segment})<br>Units: ${r['Units Sold']}`
                ),
                marker: {
                  size: animatedFrameRecords.map((r) => Math.max(7, Math.min(26, (r['Units Sold'] ?? 0) / 140))),
                  color: '#2563EB',
                  opacity: 0.78,
                },
              },
            ]}
            layout={{
              margin: { l: 56, r: 16, t: 10, b: 46 },
              xaxis: { title: { text: 'Sales ($)' }, gridcolor: '#E2E8F0' },
              yaxis: { title: { text: 'Profit ($)' }, gridcolor: '#E2E8F0' },
            }}
          />
        </section>

        <section className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title="Interactive Time-Series with Range Slider"
            subtitle="Drag the lower range handles or box-zoom on the chart to inspect specific periods"
            showControls
            exportFilename="interactive-range-slider-timeseries"
            height={365}
            data={[
              {
                type: 'scatter',
                mode: 'lines+markers',
                name: 'Sales',
                x: connectedMonthly.map((m) => m.period),
                y: connectedMonthly.map((m) => m.sales),
                line: { color: '#2563EB', width: 2.2 },
              },
              {
                type: 'scatter',
                mode: 'lines+markers',
                name: 'Profit',
                x: connectedMonthly.map((m) => m.period),
                y: connectedMonthly.map((m) => m.profit),
                line: { color: '#0F766E', width: 2.2 },
              },
            ]}
            layout={{
              margin: { l: 56, r: 16, t: 14, b: 30 },
              xaxis: {
                rangeslider: { visible: true, thickness: 0.14 },
              },
              yaxis: { title: { text: 'USD ($)' }, gridcolor: '#E2E8F0' },
              legend: { orientation: 'h', y: 1.12 },
            }}
          />
        </section>
      </div>

      {/* Hierarchical Drill-Down: Treemap + Sunburst + Sankey */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title="Interactive Treemap (Click to Drill Down)"
            subtitle="Click any market block to zoom into customer segments"
            showControls
            exportFilename="interactive-treemap"
            height={320}
            data={[
              {
                type: 'treemap',
                labels: hierarchyData.labels,
                parents: hierarchyData.parents,
                values: hierarchyData.values,
                branchvalues: 'total',
                marker: { colorscale: 'Teal' },
              } as Data,
            ]}
            layout={{ margin: { l: 6, r: 6, t: 8, b: 6 } }}
          />
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title="Interactive Sunburst Chart"
            subtitle="Click inner or outer rings to drill down hierarchically"
            showControls
            exportFilename="interactive-sunburst"
            height={320}
            data={[
              {
                type: 'sunburst',
                labels: hierarchyData.labels,
                parents: hierarchyData.parents,
                values: hierarchyData.values,
                branchvalues: 'total',
                marker: { colorscale: 'YlGnBu' },
              } as Data,
            ]}
            layout={{ margin: { l: 6, r: 6, t: 8, b: 6 } }}
          />
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title="Interactive Sankey Diagram"
            subtitle="Drag nodes or hover ribbons to inspect Segment → Product revenue flow"
            showControls
            exportFilename="interactive-sankey"
            height={320}
            data={sankeyTrace}
            layout={{ margin: { l: 10, r: 10, t: 10, b: 10 } }}
          />
        </div>
      </div>

      {/* Interactive 3D Scatter + Interactive 3D Surface */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#111827]">Interactive 3D Scatter Plot (Dynamic Axes)</h3>
              <p className="text-xs text-[#64748B]">Switch X and Y variables live while rotating in 3D</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={axisX3D}
                onChange={(e) => {
                  const val = e.target.value as 'Sales' | 'Gross Sales' | 'COGS';
                  setAxisX3D(val);
                  setInteractionMessage(`3D Scatter X-axis changed to ${val}.`);
                }}
                className="h-8 px-2 text-xs border border-[#E2E8F0] rounded bg-white"
              >
                <option value="Sales">X: Sales</option>
                <option value="Gross Sales">X: Gross Sales</option>
                <option value="COGS">X: COGS</option>
              </select>
              <select
                value={axisY3D}
                onChange={(e) => {
                  const val = e.target.value as 'Discounts' | 'Units Sold' | 'Sale Price';
                  setAxisY3D(val);
                  setInteractionMessage(`3D Scatter Y-axis changed to ${val}.`);
                }}
                className="h-8 px-2 text-xs border border-[#E2E8F0] rounded bg-white"
              >
                <option value="Discounts">Y: Discounts</option>
                <option value="Units Sold">Y: Units Sold</option>
                <option value="Sale Price">Y: Sale Price</option>
              </select>
            </div>
          </div>

          <PlotlyChart
            height={340}
            exportFilename="interactive-3d-scatter"
            data={[
              {
                type: 'scatter3d',
                mode: 'markers',
                x: connectedRecords.map((r) => r[axisX3D] ?? 0),
                y: connectedRecords.map((r) => r[axisY3D] ?? 0),
                z: connectedRecords.map((r) => r.Profit ?? 0),
                text: connectedRecords.map((r) => `${r.Country} · ${r.Product}`),
                marker: {
                  size: 4.5,
                  color: connectedRecords.map((r) => r.Profit ?? 0),
                  colorscale: 'Teal',
                  opacity: 0.8,
                },
              },
            ]}
            layout={{
              margin: { l: 0, r: 0, t: 4, b: 0 },
              scene: {
                xaxis: { title: { text: axisX3D } },
                yaxis: { title: { text: axisY3D } },
                zaxis: { title: { text: 'Profit' } },
              },
            }}
          />
        </section>

        <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#111827]">Interactive 3D Surface Plot (Mathematical Demo)</h3>
              <p className="text-xs text-[#64748B]">Adjust wave frequency live to inspect parametric 3D surface response</p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#64748B]">Freq:</span>
              <input
                type="range"
                min={0.5}
                max={2.2}
                step={0.1}
                value={surfaceFreq}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSurfaceFreq(val);
                  setInteractionMessage(`3D mathematical surface frequency updated to ${val.toFixed(1)}×.`);
                }}
                className="w-24 accent-[#0F766E]"
              />
              <span className="font-mono tabular-nums w-8">{surfaceFreq.toFixed(1)}×</span>
            </div>
          </div>

          <PlotlyChart
            height={340}
            exportFilename="interactive-3d-surface"
            data={[
              {
                type: 'surface',
                x: interactiveSurface.x,
                y: interactiveSurface.y,
                z: interactiveSurface.z,
                colorscale: 'Teal',
                showscale: false,
              } as Data,
            ]}
            layout={{
              margin: { l: 0, r: 0, t: 4, b: 0 },
              scene: {
                xaxis: { title: { text: 'X' } },
                yaxis: { title: { text: 'Y' } },
                zaxis: { title: { text: 'Z' } },
              },
            }}
          />
        </section>
      </div>
    </div>
  );
};
