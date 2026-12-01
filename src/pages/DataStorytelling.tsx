import React, { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { PlotlyChart } from '../components/PlotlyChart';
import { LAB_ATTENDANCE_DATA } from '../data/specializedDatasets';
import {
  calculateKPIs,
  calculateLinearRegression,
  formatCurrency,
  formatPercent,
  getCountryPerformance,
  getDiscountBandPerformance,
  getMonthlySeries,
  getProductPerformance,
  getSegmentPerformance,
} from '../utils/analytics';

const STORY_ARC = ['Context', 'Conflict', 'Evidence', 'Insight', 'Resolution', 'Action'];

export const DataStorytelling: React.FC = () => {
  const { dataset, filteredRecords } = useDataset();
  const [activeStory, setActiveStory] = useState<'story-a' | 'story-b'>('story-a');

  // Story A state
  const [storyAAct, setStoryAAct] = useState<1 | 2 | 3>(3);
  const [storyAChartMode, setStoryAChartMode] = useState<'storytelling' | 'ordinary'>('storytelling');

  // Story B state (5 analytical chapters)
  const [storyBStep, setStoryBStep] = useState<number>(0);

  const recs = filteredRecords.length > 0 ? filteredRecords : dataset.records;
  const kpis = useMemo(() => calculateKPIs(recs), [recs]);
  const countries = useMemo(() => getCountryPerformance(recs), [recs]);
  const products = useMemo(() => getProductPerformance(recs), [recs]);
  const segments = useMemo(() => getSegmentPerformance(recs), [recs]);
  const monthly = useMemo(() => getMonthlySeries(recs), [recs]);
  const discountBands = useMemo(() => getDiscountBandPerformance(recs), [recs]);
  const discReg = useMemo(() => calculateLinearRegression(recs, 'Discounts', 'Profit'), [recs]);

  // Story A plot data
  const storyAPlot = useMemo<{ data: Data[]; layout: Partial<Layout> }>(() => {
    const weeks = LAB_ATTENDANCE_DATA.map((d) => d.label);
    const values = LAB_ATTENDANCE_DATA.map((d) => d.attendance);

    if (storyAChartMode === 'ordinary') {
      return {
        data: [
          {
            type: 'scatter',
            mode: 'lines+markers',
            name: 'Attendance (%)',
            x: weeks,
            y: values,
            line: { color: '#64748B', width: 2 },
            marker: { color: '#64748B', size: 6 },
          },
        ],
        layout: {
          yaxis: { title: { text: 'Attendance (%)' }, range: [0, 105], gridcolor: '#E2E8F0' },
          xaxis: { title: { text: 'Week' } },
          showlegend: false,
        },
      };
    }

    const traces: Data[] = [];
    const annotations: NonNullable<Layout['annotations']> = [];

    // Full muted context backbone
    traces.push({
      type: 'scatter',
      mode: 'lines',
      x: weeks,
      y: values,
      line: { color: '#CBD5E1', width: 2, dash: 'dot' },
      hoverinfo: 'skip',
      showlegend: false,
    });

    // Act 1: Setup (Weeks 1–4) in Teal
    traces.push({
      type: 'scatter',
      mode: 'lines+markers',
      name: 'Act 1 · Setup (Teal)',
      x: weeks.slice(0, 4),
      y: values.slice(0, 4),
      line: { color: '#0F766E', width: 3.5 },
      marker: { color: '#0F766E', size: 9 },
      hovertemplate: '%{x}: %{y}%<extra>Setup</extra>',
    });

    annotations.push({
      x: 'Week 2',
      y: 94,
      text: 'Strong start: 94% peak',
      showarrow: true,
      arrowhead: 2,
      ax: 10,
      ay: -28,
      font: { color: '#0F766E', size: 11 },
      bgcolor: '#FFFFFF',
      bordercolor: '#0F766E',
      borderpad: 4,
    });

    // Act 2: Conflict (Weeks 4–8) in Coral
    if (storyAAct >= 2) {
      traces.push({
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Act 2 · Conflict (Coral)',
        x: weeks.slice(3, 8),
        y: values.slice(3, 8),
        line: { color: '#E76F51', width: 3.5 },
        marker: { color: '#E76F51', size: 9 },
        hovertemplate: '%{x}: %{y}%<extra>Conflict</extra>',
      });
      annotations.push({
        x: 'Week 6',
        y: 61,
        text: 'Sharp drop (-25 pts)',
        showarrow: true,
        arrowhead: 2,
        ax: 48,
        ay: -24,
        font: { color: '#E76F51', size: 11 },
        bgcolor: '#FFFFFF',
        bordercolor: '#E76F51',
        borderpad: 4,
      });
      annotations.push({
        x: 'Week 8',
        y: 45,
        text: 'Low point: 45% (Pair programming introduced)',
        showarrow: true,
        arrowhead: 2,
        ax: 0,
        ay: 36,
        font: { color: '#E76F51', size: 11 },
        bgcolor: '#FFFFFF',
        bordercolor: '#E76F51',
        borderpad: 4,
      });
    }

    // Act 3: Resolution (Weeks 8–12) in Amber
    if (storyAAct >= 3) {
      traces.push({
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Act 3 · Resolution (Amber)',
        x: weeks.slice(7, 12),
        y: values.slice(7, 12),
        line: { color: '#E9A23B', width: 3.5 },
        marker: { color: '#E9A23B', size: 9 },
        hovertemplate: '%{x}: %{y}%<extra>Resolution</extra>',
      });
      annotations.push({
        x: 'Week 12',
        y: 87,
        text: 'Recovered to 87% (+42 pts)',
        showarrow: true,
        arrowhead: 2,
        ax: -46,
        ay: -28,
        font: { color: '#B45309', size: 11 },
        bgcolor: '#FFFFFF',
        bordercolor: '#E9A23B',
        borderpad: 4,
      });
    }

    return {
      data: traces,
      layout: {
        yaxis: { title: { text: 'Lab Attendance (%)' }, range: [25, 108], gridcolor: '#E2E8F0' },
        xaxis: { title: { text: 'Semester Week' } },
        legend: { orientation: 'h', y: 1.13 },
        annotations,
      },
    };
  }, [storyAAct, storyAChartMode]);

  // Story B dynamic chapters calculated from current dataset
  const storyBChapters = useMemo(() => {
    const topCountry = countries[0];
    const bottomCountry = countries[countries.length - 1];
    const topProduct = products[0];
    const lowestMarginProd = [...products].sort((a, b) => a.margin - b.margin)[0];
    const topSegment = segments[0];
    const lowestMarginSeg = [...segments].sort((a, b) => a.margin - b.margin)[0];
    const peakMonth = [...monthly].sort((a, b) => b.sales - a.sales)[0];

    const noDiscBand = discountBands.find((b) => b.band === 'None');
    const highDiscBand = discountBands.find((b) => b.band === 'High');

    return [
      {
        step: '1 of 5 · Overall Performance',
        question: 'How is the business performing overall?',
        headline: `The portfolio generated ${formatCurrency(kpis.totalRevenue, true)} in net revenue and ${formatCurrency(
          kpis.totalProfit,
          true
        )} in net profit (${formatPercent(kpis.profitMargin, 1)} margin) across ${monthly.length} periods.`,
        narrative: `Across ${kpis.recordCount.toLocaleString()} historical transactions, total COGS reached ${formatCurrency(
          kpis.totalCost,
          true
        )} and discounts totalled ${formatCurrency(kpis.totalDiscounts, true)}. Peak monthly revenue occurred in ${
          peakMonth?.label ?? 'N/A'
        } (${formatCurrency(peakMonth?.sales ?? 0, true)}).`,
        chartData: [
          {
            type: 'scatter',
            mode: 'lines+markers',
            name: 'Net Sales',
            x: monthly.map((m) => m.label),
            y: monthly.map((m) => m.sales),
            line: { color: '#2563EB', width: 2.5 },
          },
          {
            type: 'scatter',
            mode: 'lines+markers',
            name: 'Net Profit',
            x: monthly.map((m) => m.label),
            y: monthly.map((m) => m.profit),
            line: { color: '#0F766E', width: 2.5 },
          },
        ] as Data[],
        chartLayout: {
          yaxis: { title: { text: 'USD ($)' }, gridcolor: '#E2E8F0' },
          legend: { orientation: 'h', y: 1.12 },
        } as Partial<Layout>,
      },
      {
        step: '2 of 5 · Top Contributors',
        question: 'Which markets and products contribute most?',
        headline: `${topCountry?.country ?? 'Top Market'} leads revenue at ${formatCurrency(
          topCountry?.sales ?? 0,
          true
        )}, while ${topProduct?.product ?? 'Top Product'} drives ${formatCurrency(
          topProduct?.profit ?? 0,
          true
        )} in profit.`,
        narrative: `Customer demand concentrates heavily in the ${topSegment?.segment ?? 'leading'} segment (${formatPercent(
          topSegment?.share ?? 0,
          1
        )} of total revenue). Highlighting top contributors focuses executive capital where scale already works.`,
        chartData: [
          {
            type: 'bar',
            x: products.map((p) => p.product),
            y: products.map((p) => p.profit),
            marker: {
              color: products.map((p) => (p.product === topProduct?.product ? '#0F766E' : '#CBD5E1')),
            },
          },
        ] as Data[],
        chartLayout: { yaxis: { title: { text: 'Net Profit ($)' }, gridcolor: '#E2E8F0' } } as Partial<Layout>,
      },
      {
        step: '3 of 5 · Performance Gaps',
        question: 'Where are the performance gaps?',
        headline: `${lowestMarginSeg?.segment ?? 'Lowest Segment'} shows the tightest margin (${formatPercent(
          lowestMarginSeg?.margin ?? 0,
          1
        )}), and ${bottomCountry?.country ?? 'smallest market'} trails revenue at ${formatCurrency(
          bottomCountry?.sales ?? 0,
          true
        )}.`,
        narrative: `Comparing margin % rather than raw revenue reveals where high sales volume fails to translate into proportionate net profit. Among products, ${
          lowestMarginProd?.product ?? 'N/A'
        } records the lowest margin at ${formatPercent(lowestMarginProd?.margin ?? 0, 1)}.`,
        chartData: [
          {
            type: 'bar',
            x: segments.map((s) => s.segment),
            y: segments.map((s) => Number(s.margin.toFixed(2))),
            marker: {
              color: segments.map((s) =>
                s.segment === lowestMarginSeg?.segment ? '#E76F51' : '#0F766E'
              ),
            },
          },
        ] as Data[],
        chartLayout: { yaxis: { title: { text: 'Profit Margin (%)' }, gridcolor: '#E2E8F0' } } as Partial<Layout>,
      },
      {
        step: '4 of 5 · Patterns to Investigate',
        question: 'What relationships or patterns deserve investigation?',
        headline: `Profit margin shifts from ${formatPercent(
          noDiscBand?.margin ?? 0,
          1
        )} in the "None" discount tier to ${formatPercent(
          highDiscBand?.margin ?? 0,
          1
        )} in the "High" discount tier.`,
        narrative: `At the transaction level, Discounts and Profit show Pearson r = ${discReg.r.toFixed(
          3
        )} (R² = ${discReg.rSquared.toFixed(
          3
        )}). Because discount bands often coincide with specific segments and order sizes, this pattern merits pricing review rather than assuming a single causal mechanism.`,
        chartData: [
          {
            type: 'bar',
            x: discountBands.map((b) => b.band),
            y: discountBands.map((b) => Number(b.margin.toFixed(2))),
            marker: {
              color: discountBands.map((b) =>
                b.band === 'High' ? '#E76F51' : b.band === 'Medium' ? '#E9A23B' : '#0F766E'
              ),
            },
          },
        ] as Data[],
        chartLayout: {
          xaxis: { title: { text: 'Discount Band' } },
          yaxis: { title: { text: 'Average Profit Margin (%)' }, gridcolor: '#E2E8F0' },
        } as Partial<Layout>,
      },
      {
        step: '5 of 5 · Management Considerations',
        question: 'What should management consider doing?',
        headline: `Prioritize margin audit in ${lowestMarginSeg?.segment ?? 'low-margin segments'}, review High-band discounting, and protect core ${topProduct?.product ?? 'top product'} execution.`,
        narrative: `Evidence-based next steps: (1) Audit pricing and COGS structure inside ${
          lowestMarginSeg?.segment ?? 'the lowest-margin segment'
        }; (2) Evaluate whether High-tier discounts actually expand incremental unit volume enough to justify lower margin (${formatPercent(
          highDiscBand?.margin ?? 0,
          1
        )}); (3) Replicate ${topCountry?.country ?? 'top market'} channel mix in ${
          bottomCountry?.country ?? 'trailing markets'
        } through controlled pilots before scaling.`,
        chartData: [
          {
            type: 'bar',
            name: 'Revenue',
            x: countries.map((c) => c.country),
            y: countries.map((c) => c.sales),
            marker: { color: '#CBD5E1' },
          },
          {
            type: 'bar',
            name: 'Profit',
            x: countries.map((c) => c.country),
            y: countries.map((c) => c.profit),
            marker: { color: '#0F766E' },
          },
        ] as Data[],
        chartLayout: {
          barmode: 'group',
          yaxis: { title: { text: 'USD ($)' }, gridcolor: '#E2E8F0' },
          legend: { orientation: 'h', y: 1.12 },
        } as Partial<Layout>,
      },
    ];
  }, [kpis, countries, products, segments, monthly, discountBands, discReg]);

  const currentStoryB = storyBChapters[storyBStep] ?? storyBChapters[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#64748B]">09. Data Storytelling</p>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight mt-0.5">
            Turning Analytical Findings into Decision Narratives
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            Structured around Context → Conflict → Evidence → Insight → Resolution → Action and the ABT framework.
          </p>
        </div>

        {/* Next Story / Previous Story Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveStory('story-a')}
            className={`inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
              activeStory === 'story-a'
                ? 'bg-[#0F766E] text-white border-[#0F766E]'
                : 'bg-white text-[#111827] border-[#E2E8F0] hover:bg-[#F8FAFC]'
            }`}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Previous Story (Lab Attendance)
          </button>
          <button
            type="button"
            onClick={() => setActiveStory('story-b')}
            className={`inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
              activeStory === 'story-b'
                ? 'bg-[#0F766E] text-white border-[#0F766E]'
                : 'bg-white text-[#111827] border-[#E2E8F0] hover:bg-[#F8FAFC]'
            }`}
          >
            Next Story (Business Performance)
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Narrative Framework & ABT Reference */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {STORY_ARC.map((step, i) => (
            <React.Fragment key={step}>
              <span className="font-semibold text-[#111827]">{step}</span>
              {i < STORY_ARC.length - 1 && <span className="text-[#94A3B8]">→</span>}
            </React.Fragment>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-[#E2E8F0] text-xs">
          <div className="p-3.5 bg-[#F0FDFA] border border-[#CCFBF1] rounded-md">
            <div className="font-bold text-[#0F766E]">AND — Establish the Context</div>
            <p className="text-[#334155] mt-1">
              Ground the audience in the baseline situation, stakes, and verified measurements before introducing change.
            </p>
          </div>
          <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-md">
            <div className="font-bold text-[#E76F51]">BUT — Introduce the Conflict</div>
            <p className="text-[#334155] mt-1">
              Expose the unexpected drop, variance, or margin gap that demands attention and investigation.
            </p>
          </div>
          <div className="p-3.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-md">
            <div className="font-bold text-[#B45309]">THEREFORE — Present the Response</div>
            <p className="text-[#334155] mt-1">
              Connect evidence directly to the observed resolution or cautious management recommendation.
            </p>
          </div>
        </div>
      </section>

      {/* STORY A: Laboratory Attendance */}
      {activeStory === 'story-a' ? (
        <div className="space-y-5">
          <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#64748B]">
                  Story A · Illustrative Teaching Dataset (12-Week University Lab Attendance)
                </div>
                <h2 className="text-lg font-bold text-[#111827] mt-1">
                  {storyAChartMode === 'ordinary'
                    ? 'Weekly Lab Attendance (%)'
                    : storyAAct === 1
                      ? 'Act 1 (Setup): Lab attendance opened strong, averaging 91.8% across Weeks 1–4'
                      : storyAAct === 2
                        ? 'Act 2 (Conflict): Attendance fell sharply from 90% in Week 4 to 45% by Week 8'
                        : 'Act 3 (Resolution): Following pair programming in Week 8, attendance recovered to 87% by Week 12'}
                </h2>
              </div>

              {/* Ordinary vs Storytelling Toggle */}
              <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-md shrink-0">
                <button
                  type="button"
                  onClick={() => setStoryAChartMode('ordinary')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    storyAChartMode === 'ordinary' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#64748B]'
                  }`}
                >
                  Ordinary Chart
                </button>
                <button
                  type="button"
                  onClick={() => setStoryAChartMode('storytelling')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    storyAChartMode === 'storytelling' ? 'bg-[#0F766E] text-white' : 'text-[#64748B]'
                  }`}
                >
                  Storytelling Chart
                </button>
              </div>
            </div>

            {/* Progressive 3-Act Controls */}
            {storyAChartMode === 'storytelling' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(
                  [
                    {
                      act: 1 as const,
                      title: 'Act 1 — Setup (AND)',
                      text: 'Weeks 1–4 held steady at 92%, 94%, 91%, and 90% attendance.',
                      activeBg: 'bg-[#0F766E] text-white border-[#0F766E]',
                    },
                    {
                      act: 2 as const,
                      title: 'Act 2 — Conflict (BUT)',
                      text: 'Weeks 5–8 dropped sharply from 86% down to 45% mid-semester.',
                      activeBg: 'bg-[#E76F51] text-white border-[#E76F51]',
                    },
                    {
                      act: 3 as const,
                      title: 'Act 3 — Resolution (THEREFORE)',
                      text: 'After introducing pair programming in Week 8, attendance climbed to 87% by Week 12.',
                      activeBg: 'bg-[#E9A23B] text-[#111827] border-[#E9A23B]',
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.act}
                    type="button"
                    onClick={() => setStoryAAct(item.act)}
                    className={`p-3.5 text-left rounded-md border transition-colors cursor-pointer ${
                      storyAAct === item.act
                        ? item.activeBg
                        : 'bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    <div className="text-xs font-bold">{item.title}</div>
                    <div className="text-[11px] mt-1 opacity-90">{item.text}</div>
                  </button>
                ))}
              </div>
            )}

            <PlotlyChart
              height={370}
              showControls
              exportFilename={`story-a-${storyAChartMode}-act-${storyAAct}`}
              data={storyAPlot.data}
              layout={storyAPlot.layout}
            />

            {/* Methodological Caveat */}
            <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md text-xs text-[#475569] leading-relaxed">
              <strong className="text-[#111827]">Illustrative Data &amp; Causal Caveat:</strong> These 12-week figures are an illustrative classroom teaching dataset. While attendance rebounded from 45% (Week 8) to 87% (Week 12) following the introduction of pair programming, a single before-and-after time series <strong>does not independently prove</strong> that the intervention caused the improvement (confounding factors such as approaching final exams or midterm project deadlines could also contribute).
            </div>
          </section>
        </div>
      ) : (
        /* STORY B: Dynamic Business Performance Story */
        <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <div className="text-xs font-medium text-[#64748B]">
                Story B · Computed Dynamically from {dataset.name} ({formatPercent(kpis.profitMargin, 1)} Portfolio Margin)
              </div>
              <div className="text-xs font-mono text-[#0F766E] mt-1">{currentStoryB.step}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={storyBStep === 0}
                onClick={() => setStoryBStep((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous Chapter
              </button>
              <button
                type="button"
                disabled={storyBStep === storyBChapters.length - 1}
                onClick={() => setStoryBStep((s) => Math.min(storyBChapters.length - 1, s + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#0D635C] disabled:opacity-40 cursor-pointer"
              >
                Next Chapter
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 5-step progress pills (interactive buttons) */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {storyBChapters.map((ch, idx) => (
              <button
                key={ch.step}
                type="button"
                onClick={() => setStoryBStep(idx)}
                className={`p-2.5 text-left text-xs rounded-md border transition-colors cursor-pointer ${
                  storyBStep === idx
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-[#F1F5F9]'
                }`}
              >
                <div className="font-mono text-[10px] opacity-75">Step {idx + 1}</div>
                <div className="font-semibold truncate mt-0.5">{ch.question}</div>
              </button>
            ))}
          </div>

          {/* Insight-Driven Headline & Narrative */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#2563EB]">{currentStoryB.question}</div>
            <h2 className="text-xl font-bold text-[#111827] leading-snug">{currentStoryB.headline}</h2>
            <p className="text-sm text-[#475569] leading-relaxed max-w-4xl">{currentStoryB.narrative}</p>
          </div>

          <PlotlyChart
            height={360}
            showControls
            exportFilename={`story-b-step-${storyBStep + 1}`}
            data={currentStoryB.chartData}
            layout={currentStoryB.chartLayout}
          />
        </section>
      )}
    </div>
  );
};
