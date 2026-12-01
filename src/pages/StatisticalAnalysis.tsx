import React, { useMemo, useState } from 'react';
import type { Data } from 'plotly.js';
import { useDataset } from '../context/DatasetContext';
import { PlotlyChart } from '../components/PlotlyChart';
import {
  calculateCorrelationMatrix,
  calculateDescriptiveStats,
  calculateLinearRegression,
  formatNumber,
} from '../utils/analytics';

export const StatisticalAnalysis: React.FC = () => {
  const { dataset, filteredRecords } = useDataset();
  const activeRecords = filteredRecords.length > 0 ? filteredRecords : dataset.records;

  const numericCols = useMemo(
    () =>
      dataset.columns
        .filter((c) => c.type === 'numerical' && c.name !== 'Year' && c.name !== 'Month Number')
        .map((c) => c.name),
    [dataset.columns]
  );

  const [primaryVar, setPrimaryVar] = useState<string>('Profit');
  const [secondaryVar, setSecondaryVar] = useState<string>('Sales');
  const [groupVar, setGroupVar] = useState<'Segment' | 'Country' | 'Product'>('Segment');

  const safeVarX = numericCols.includes(secondaryVar) ? secondaryVar : numericCols[0] ?? 'Sales';
  const safeVarY = numericCols.includes(primaryVar) ? primaryVar : numericCols[1] ?? safeVarX;

  const primaryStats = useMemo(
    () => calculateDescriptiveStats(activeRecords, safeVarY),
    [activeRecords, safeVarY]
  );

  const allStats = useMemo(
    () => numericCols.map((col) => calculateDescriptiveStats(activeRecords, col)),
    [activeRecords, numericCols]
  );

  const corrMatrix = useMemo(
    () => calculateCorrelationMatrix(activeRecords, numericCols),
    [activeRecords, numericCols]
  );

  const regression = useMemo(
    () => calculateLinearRegression(activeRecords, safeVarX, safeVarY),
    [activeRecords, safeVarX, safeVarY]
  );

  const primaryValues = useMemo(
    () => activeRecords.map((r) => r[safeVarY]).filter((v): v is number => typeof v === 'number'),
    [activeRecords, safeVarY]
  );

  const regPlotData = useMemo<Data[]>(() => {
    const xs = activeRecords.map((r) => r[safeVarX]).filter((v): v is number => typeof v === 'number');
    const minX = Math.min(...xs, 0);
    const maxX = Math.max(...xs, 1);
    return [
      {
        type: 'scatter',
        mode: 'markers',
        name: 'Records',
        x: activeRecords.map((r) => Number(r[safeVarX] ?? 0)),
        y: activeRecords.map((r) => Number(r[safeVarY] ?? 0)),
        text: activeRecords.map((r) => `${r.Country} · ${r.Product} (${r.Segment})`),
        marker: { color: '#2563EB', size: 6, opacity: 0.58 },
      },
      {
        type: 'scatter',
        mode: 'lines',
        name: `Linear Fit (R² = ${regression.rSquared.toFixed(3)})`,
        x: [minX, maxX],
        y: [regression.slope * minX + regression.intercept, regression.slope * maxX + regression.intercept],
        line: { color: '#E76F51', width: 2.5 },
      },
    ];
  }, [activeRecords, safeVarX, safeVarY, regression]);

  const groupCategories = useMemo(
    () => Array.from(new Set(activeRecords.map((r) => String(r[groupVar] ?? 'Unknown')))).slice(0, 6),
    [activeRecords, groupVar]
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#64748B]">06. Statistical Analysis</p>
        <h1 className="text-2xl font-bold text-[#111827] tracking-tight mt-0.5">
          Descriptive Statistics, Correlation, Regression &amp; Outlier Diagnostics
        </h1>
        <p className="text-xs text-[#64748B] mt-1">
          Every metric is calculated directly from the {formatNumber(activeRecords.length)} active records in your dataset.
        </p>
      </div>

      {/* Variable Selectors */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">
              Primary Variable (Distribution / Y-Axis)
            </label>
            <select
              value={safeVarY}
              onChange={(e) => setPrimaryVar(e.target.value)}
              className="w-full h-9 px-2.5 text-xs border border-[#E2E8F0] rounded-md bg-white"
            >
              {numericCols.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">
              Explanatory Variable (Regression X-Axis)
            </label>
            <select
              value={safeVarX}
              onChange={(e) => setSecondaryVar(e.target.value)}
              className="w-full h-9 px-2.5 text-xs border border-[#E2E8F0] rounded-md bg-white"
            >
              {numericCols.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">
              Grouping Variable (Box &amp; Violin Plots)
            </label>
            <select
              value={groupVar}
              onChange={(e) => setGroupVar(e.target.value as 'Segment' | 'Country' | 'Product')}
              className="w-full h-9 px-2.5 text-xs border border-[#E2E8F0] rounded-md bg-white"
            >
              <option value="Segment">Segment</option>
              <option value="Country">Country</option>
              <option value="Product">Product</option>
            </select>
          </div>
        </div>
      </section>

      {/* Primary Variable Descriptive Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { label: 'Mean', val: formatNumber(primaryStats.mean, 2) },
          { label: 'Median', val: formatNumber(primaryStats.median, 2) },
          { label: 'Std Dev', val: formatNumber(primaryStats.stdDev, 2) },
          { label: 'Min', val: formatNumber(primaryStats.min, 2) },
          { label: 'Q1 (25%)', val: formatNumber(primaryStats.q1, 2) },
          { label: 'Q3 (75%)', val: formatNumber(primaryStats.q3, 2) },
          { label: 'Max', val: formatNumber(primaryStats.max, 2) },
          { label: 'IQR Outliers', val: formatNumber(primaryStats.outlierCount, 0), warn: primaryStats.outlierCount > 0 },
        ].map((item) => (
          <div key={item.label} className="bg-white border border-[#E2E8F0] rounded-lg p-3.5">
            <div className="text-[11px] text-[#64748B]">{item.label}</div>
            <div
              className={`text-base font-bold font-mono tabular-nums mt-1 truncate ${
                item.warn ? 'text-[#E76F51]' : 'text-[#111827]'
              }`}
              title={item.val}
            >
              {item.val}
            </div>
          </div>
        ))}
      </div>

      {/* Correlation ≠ Causation Notice */}
      <div className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg text-xs text-[#92400E] leading-relaxed">
        <strong>Statistical Rigor — Correlation Is Not Causation:</strong> A strong Pearson correlation (r ={' '}
        <span className="font-mono font-semibold">{regression.r.toFixed(3)}</span>, R² ={' '}
        <span className="font-mono font-semibold">{regression.rSquared.toFixed(3)}</span> between {safeVarX} and{' '}
        {safeVarY}) measures linear statistical association only. Observational sales data cannot independently prove that changing one variable causes a change in another without controlled experimentation or domain causal modeling.
      </div>

      {/* Row 1: Correlation Matrix + Regression Scatter */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title="Pearson Correlation Matrix"
            subtitle="Pairwise linear correlation coefficients (r from -1.0 to +1.0)"
            showControls
            exportFilename="stat-correlation-matrix"
            height={360}
            data={[
              {
                type: 'heatmap',
                z: corrMatrix,
                x: numericCols,
                y: numericCols,
                zmin: -1,
                zmax: 1,
                colorscale: [
                  [0, '#E76F51'],
                  [0.5, '#F8FAFC'],
                  [1, '#0F766E'],
                ],
                text: corrMatrix.map((row) => row.map((v) => v.toFixed(2))) as unknown as string[],
                texttemplate: '%{text}',
                hovertemplate: '%{x} × %{y}: r = %{z:.3f}<extra></extra>',
              } as Data,
            ]}
            layout={{ margin: { l: 120, r: 16, t: 10, b: 90 } }}
          />
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title={`Linear Regression: ${safeVarX} vs. ${safeVarY}`}
            subtitle={`y = ${regression.slope.toFixed(4)}x + ${formatNumber(regression.intercept, 1)} · Pearson r = ${regression.r.toFixed(3)} · R² = ${regression.rSquared.toFixed(3)}`}
            showControls
            exportFilename="stat-regression-scatter"
            height={360}
            data={regPlotData}
            layout={{
              xaxis: { title: { text: safeVarX }, gridcolor: '#E2E8F0' },
              yaxis: { title: { text: safeVarY }, gridcolor: '#E2E8F0' },
              legend: { orientation: 'h', y: 1.12 },
            }}
          />
        </div>
      </div>

      {/* Row 2: Histogram + Box Plot + Violin Plot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title={`Histogram of ${safeVarY}`}
            subtitle="Frequency distribution across binned intervals"
            showControls
            height={300}
            data={[
              {
                type: 'histogram',
                x: primaryValues,
                nbinsx: 24,
                marker: { color: '#0F766E', line: { color: '#FFFFFF', width: 1 } },
              } as unknown as Data,
            ]}
            layout={{
              xaxis: { title: { text: safeVarY } },
              yaxis: { title: { text: 'Count' }, gridcolor: '#E2E8F0' },
            }}
          />
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title={`Box Plot by ${groupVar}`}
            subtitle="Quartiles, median, whiskers, and 1.5×IQR outliers"
            showControls
            height={300}
            data={groupCategories.map((cat) => ({
              type: 'box' as const,
              name: cat,
              y: activeRecords
                .filter((r) => String(r[groupVar] ?? 'Unknown') === cat)
                .map((r) => r[safeVarY])
                .filter((v): v is number => typeof v === 'number'),
              marker: { color: '#2563EB' },
            }))}
            layout={{
              yaxis: { title: { text: safeVarY }, gridcolor: '#E2E8F0' },
              showlegend: false,
            }}
          />
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
          <PlotlyChart
            title={`Violin Plot by ${groupVar}`}
            subtitle="Kernel density profile combined with internal quartiles"
            showControls
            height={300}
            data={
              groupCategories.map((cat) => ({
                type: 'violin' as const,
                name: cat,
                y: activeRecords
                  .filter((r) => String(r[groupVar] ?? 'Unknown') === cat)
                  .map((r) => r[safeVarY])
                  .filter((v): v is number => typeof v === 'number'),
                box: { visible: true },
                meanline: { visible: true },
                line: { color: '#0F766E' },
              })) as Data[]
            }
            layout={{
              yaxis: { title: { text: safeVarY }, gridcolor: '#E2E8F0' },
              showlegend: false,
            }}
          />
        </div>
      </div>

      {/* Full Descriptive Statistics Table & Outlier Inspection */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 bg-white border border-[#E2E8F0] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#111827]">Full Numerical Summary Table</h2>
          <p className="text-xs text-[#64748B] mt-0.5 mb-3">
            Complete descriptive statistics computed across all numeric variables.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-2 pr-3 text-left font-semibold">Variable</th>
                  <th className="py-2 px-2 text-right font-semibold">Mean</th>
                  <th className="py-2 px-2 text-right font-semibold">Median</th>
                  <th className="py-2 px-2 text-right font-semibold">Std Dev</th>
                  <th className="py-2 px-2 text-right font-semibold">Min</th>
                  <th className="py-2 px-2 text-right font-semibold">Max</th>
                  <th className="py-2 pl-2 text-right font-semibold">Outliers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {allStats.map((st) => (
                  <tr key={st.variable} className="hover:bg-[#F8FAFC]">
                    <td className="py-2 pr-3 font-medium text-[#111827] whitespace-nowrap">{st.variable}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{formatNumber(st.mean, 1)}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{formatNumber(st.median, 1)}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{formatNumber(st.stdDev, 1)}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{formatNumber(st.min, 1)}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{formatNumber(st.max, 1)}</td>
                    <td
                      className={`py-2 pl-2 text-right font-mono tabular-nums ${
                        st.outlierCount > 0 ? 'text-[#E76F51] font-semibold' : 'text-[#64748B]'
                      }`}
                    >
                      {st.outlierCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#111827]">
            Outlier Analysis — {safeVarY} (1.5 × IQR Rule)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5 mb-3 font-mono tabular-nums">
            Fences: [{formatNumber(primaryStats.lowerFence, 1)}, {formatNumber(primaryStats.upperFence, 1)}] ·{' '}
            {primaryStats.outlierCount} flagged
          </p>
          {primaryStats.outliers.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#64748B]">
              No statistical outliers detected for {safeVarY} under the 1.5 × IQR fence rule.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-64 overflow-y-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                    <th className="py-2 pr-2 text-left font-semibold">Row</th>
                    <th className="py-2 px-2 text-left font-semibold">Country</th>
                    <th className="py-2 px-2 text-left font-semibold">Product</th>
                    <th className="py-2 pl-2 text-right font-semibold">{safeVarY}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {primaryStats.outliers.slice(0, 15).map((o) => (
                    <tr key={`${o.rowIndex}-${o.value}`}>
                      <td className="py-1.5 pr-2 font-mono text-[#64748B]">#{o.rowIndex}</td>
                      <td className="py-1.5 px-2 text-[#111827]">{o.country}</td>
                      <td className="py-1.5 px-2 text-[#334155]">{o.product}</td>
                      <td className="py-1.5 pl-2 text-right font-mono tabular-nums font-semibold text-[#E76F51]">
                        {formatNumber(o.value, 1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Educational Concept Reference */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5">
        <h2 className="text-sm font-semibold text-[#111827] mb-3">Statistical Concepts Guide</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          <div>
            <h3 className="font-semibold text-[#111827]">Distribution &amp; Variability</h3>
            <p className="text-[#475569] mt-1 leading-relaxed">
              Averages alone conceal risk. Comparing the mean against the median reveals skewness, while Standard Deviation and Interquartile Range (IQR = Q3 − Q1) quantify spread around the center.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-[#111827]">Correlation &amp; Regression</h3>
            <p className="text-[#475569] mt-1 leading-relaxed">
              Pearson’s r measures linear strength (−1 to +1). Ordinary Least Squares (OLS) regression estimates a line of best fit; R² indicates the proportion of Y variance linearly explained by X.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-[#111827]">Outliers &amp; Statistical Relationships</h3>
            <p className="text-[#475569] mt-1 leading-relaxed">
              Values outside Q1 − 1.5×IQR or Q3 + 1.5×IQR warrant inspection: they may represent genuine high-value enterprise contracts, pricing anomalies, or data-entry errors — never delete them blindly.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
