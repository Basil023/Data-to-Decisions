import React, { useMemo, useState } from 'react';
import { Download, Copy, Check } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import {
  calculateKPIs,
  calculateLinearRegression,
  formatCurrency,
  formatNumber,
  formatPercent,
  getCountryPerformance,
  getDiscountBandPerformance,
  getMonthlySeries,
  getProductPerformance,
  getSegmentPerformance,
} from '../utils/analytics';

interface RecommendationCard {
  id: string;
  category: string;
  metricBadge: string;
  evidence: string;
  insight: string;
  implication: string;
  action: string;
}

export const BusinessRecommendations: React.FC = () => {
  const { dataset, filteredRecords } = useDataset();
  const [copied, setCopied] = useState(false);

  const recs = filteredRecords.length > 0 ? filteredRecords : dataset.records;
  const kpis = useMemo(() => calculateKPIs(recs), [recs]);

  const findings = useMemo<RecommendationCard[]>(() => {
    const countries = getCountryPerformance(recs);
    const products = getProductPerformance(recs);
    const segments = getSegmentPerformance(recs);
    const monthly = getMonthlySeries(recs);
    const discountBands = getDiscountBandPerformance(recs);
    const discReg = calculateLinearRegression(recs, 'Discounts', 'Profit');

    const topCountry = countries[0];
    const bottomCountry = countries[countries.length - 1];
    const topProduct = products[0];
    const lowestMarginProduct = [...products].sort((a, b) => a.margin - b.margin)[0];
    const topSegment = segments[0];
    const peakPeriod = [...monthly].sort((a, b) => b.sales - a.sales)[0];
    const noneBand = discountBands.find((b) => b.band === 'None');
    const highBand = discountBands.find((b) => b.band === 'High');

    const list: RecommendationCard[] = [];

    if (topCountry) {
      const share = kpis.totalRevenue > 0 ? (topCountry.sales / kpis.totalRevenue) * 100 : 0;
      list.push({
        id: 'highest-revenue-country',
        category: '1. Highest-Revenue Country',
        metricBadge: `${topCountry.country} · ${formatCurrency(topCountry.sales, true)} (${formatPercent(share, 1)} share)`,
        evidence: `${topCountry.country} recorded ${formatCurrency(topCountry.sales)} in net sales and ${formatCurrency(
          topCountry.profit
        )} in net profit (${formatPercent(topCountry.margin, 1)} margin across ${formatNumber(topCountry.units)} units). By comparison, ${
          bottomCountry?.country ?? 'the smallest market'
        } generated ${formatCurrency(bottomCountry?.sales ?? 0)}.`,
        insight: `Commercial volume is anchored in ${topCountry.country}, which maintains consistent order scale while preserving healthy unit economics.`,
        implication: `Disruptions to distribution or pricing in ${topCountry.country} carry disproportionate revenue exposure, while lower-volume markets may offer untapped growth if unit economics hold.`,
        action: `Protect commercial continuity in ${topCountry.country} through quarterly account reviews, and evaluate whether its product-segment mix can be piloted selectively in ${
          bottomCountry?.country ?? 'lower-revenue regions'
        }.`,
      });
    }

    if (topProduct) {
      const profitShare = kpis.totalProfit !== 0 ? (topProduct.profit / kpis.totalProfit) * 100 : 0;
      list.push({
        id: 'most-profitable-product',
        category: '2. Most Profitable Product',
        metricBadge: `${topProduct.product} · ${formatCurrency(topProduct.profit, true)} Profit`,
        evidence: `${topProduct.product} delivered ${formatCurrency(topProduct.profit)} in cumulative profit on ${formatCurrency(
          topProduct.sales
        )} in sales (${formatPercent(topProduct.margin, 1)} margin, ${formatPercent(profitShare, 1)} of total portfolio profit).`,
        insight: `${topProduct.product} is the primary profit engine of the active product catalogue, combining strong unit volume (${formatNumber(
          topProduct.units
        )} units) with resilient net contribution.`,
        implication: `Inventory stockouts, cost inflation, or unmonitored discounting on ${topProduct.product} would directly compress overall operating profit.`,
        action: `Prioritize supply reliability and disciplined price governance for ${topProduct.product}, and benchmark its channel distribution practices against other product lines.`,
      });
    }

    if (lowestMarginProduct) {
      list.push({
        id: 'lowest-margin-product',
        category: '3. Lowest-Margin Product',
        metricBadge: `${lowestMarginProduct.product} · ${formatPercent(lowestMarginProduct.margin, 1)} Margin`,
        evidence: `${lowestMarginProduct.product} generated ${formatCurrency(
          lowestMarginProduct.sales
        )} in revenue but only ${formatCurrency(lowestMarginProduct.profit)} in net profit, yielding a ${formatPercent(
          lowestMarginProduct.margin,
          1
        )} profit margin versus the portfolio average of ${formatPercent(kpis.profitMargin, 1)}.`,
        insight: `A wider share of ${lowestMarginProduct.product} revenue is absorbed by COGS (${formatCurrency(
          lowestMarginProduct.cogs
        )}) and discounts (${formatCurrency(lowestMarginProduct.discounts)}).`,
        implication: `Expanding unit volume in ${lowestMarginProduct.product} under current pricing or cost terms yields lower incremental profit per dollar of sales than peer products.`,
        action: `Conduct a focused unit-cost and discount-band audit for ${lowestMarginProduct.product} across segments before allocating additional promotional spend.`,
      });
    }

    if (topSegment) {
      list.push({
        id: 'highest-segment',
        category: '4. Highest-Performing Segment',
        metricBadge: `${topSegment.segment} · ${formatCurrency(topSegment.sales, true)} (${formatPercent(topSegment.share, 1)})`,
        evidence: `The ${topSegment.segment} segment accounts for ${formatCurrency(topSegment.sales)} in net sales (${formatPercent(
          topSegment.share,
          1
        )} of total) and ${formatCurrency(topSegment.profit)} in profit (${formatPercent(topSegment.margin, 1)} margin).`,
        insight: `${topSegment.segment} represents the core revenue pillar of the business, combining substantial contract scale with ${formatPercent(
          topSegment.margin,
          1
        )} net profitability.`,
        implication: `Heavy dependence on a single customer segment increases sensitivity to procurement cycles and pricing shifts in that vertical.`,
        action: `Maintain dedicated retention and renewal governance for ${topSegment.segment} while monitoring margin stability in secondary segments to diversify revenue risk.`,
      });
    }

    if (peakPeriod) {
      const avgMonthly = monthly.length > 0 ? kpis.totalRevenue / monthly.length : 0;
      const pctAboveAvg = avgMonthly > 0 ? ((peakPeriod.sales - avgMonthly) / avgMonthly) * 100 : 0;
      list.push({
        id: 'strongest-period',
        category: '5. Strongest Sales Period',
        metricBadge: `${peakPeriod.label} · ${formatCurrency(peakPeriod.sales, true)}`,
        evidence: `${peakPeriod.label} achieved the highest monthly net revenue at ${formatCurrency(
          peakPeriod.sales
        )} and ${formatCurrency(peakPeriod.profit)} in profit — ${formatPercent(
          pctAboveAvg,
          1
        )} above the average monthly run-rate of ${formatCurrency(avgMonthly)}.`,
        insight: `Revenue exhibits clear periodic clustering rather than flat monthly demand across the ${monthly.length}-month reporting window.`,
        implication: `Static inventory and staffing plans risk stockouts during peak months and idle working capital during slower periods.`,
        action: `Align inventory replenishment, fulfillment capacity, and commercial review cadences ahead of historically stronger quarters while validating whether peaks reflect recurring seasonality.`,
      });
    }

    list.push({
      id: 'discount-profitability',
      category: '6. Discount & Profitability Relationship',
      metricBadge: `High Band Margin: ${formatPercent(highBand?.margin ?? 0, 1)} vs. None: ${formatPercent(
        noneBand?.margin ?? 0,
        1
      )}`,
      evidence: `Total discounts equalled ${formatCurrency(kpis.totalDiscounts)}. Transactions in the "None" discount tier averaged a ${formatPercent(
        noneBand?.margin ?? 0,
        1
      )} margin, compared to ${formatPercent(
        highBand?.margin ?? 0,
        1
      )} in the "High" tier. Transaction-level Pearson correlation between Discounts and Profit is r = ${discReg.r.toFixed(3)}.`,
      insight: `Higher percentage discount tiers are associated with noticeably compressed profit margins in aggregate, though transaction-level dollar correlation reflects confounding from order size and customer segment.`,
      implication: `Untargeted High-tier discounts risk eroding net profit if they are applied to transactions that would have closed at lower discount tiers.`,
      action: `Review approval thresholds for "High" discount-band deals and run controlled A/B or regional pricing evaluations to test whether discounts generate incremental volume rather than margin leakage.`,
    });

    return list;
  }, [recs, kpis]);

  const summaryText = useMemo(() => {
    const lines = [
      `DATA TO DECISIONS — EXECUTIVE ANALYTICAL SUMMARY`,
      `Dataset: ${dataset.name}`,
      `Source: ${dataset.sourceLabel}`,
      `Date Range: ${dataset.dateRange.start} to ${dataset.dateRange.end}`,
      `Records Analysed: ${kpis.recordCount} | Revenue: ${formatCurrency(kpis.totalRevenue)} | Profit: ${formatCurrency(
        kpis.totalProfit
      )} | Margin: ${formatPercent(kpis.profitMargin, 1)}`,
      `====================================================================`,
      '',
    ];
    for (const f of findings) {
      lines.push(`${f.category} (${f.metricBadge})`);
      lines.push(`- Evidence: ${f.evidence}`);
      lines.push(`- Insight: ${f.insight}`);
      lines.push(`- Business Implication: ${f.implication}`);
      lines.push(`- Recommended Action: ${f.action}`);
      lines.push('');
    }
    lines.push(
      `Methodological Note: Findings are calculated directly from historical records in the loaded dataset. Statistical associations do not independently prove causation; recommendations should be validated through domain review and controlled pilots.`
    );
    return lines.join('\n');
  }, [dataset, kpis, findings]);

  const handleDownloadSummary = () => {
    const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'executive-summary-recommendations.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#64748B]">10. Business Recommendations</p>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight mt-0.5">
            Evidence-Based Analytical Findings &amp; Management Actions
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            Structured strictly as Evidence → Insight → Business Implication → Recommended Action from live dataset calculations.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Summary' : 'Copy Summary'}
          </button>
          <button
            type="button"
            onClick={handleDownloadSummary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#0D635C] whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Executive Summary
          </button>
        </div>
      </div>

      {/* Findings List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {findings.map((f) => (
          <article key={f.id} className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3.5">
            <div className="pb-3 border-b border-[#E2E8F0] flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-bold text-[#111827]">{f.category}</h2>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#0F766E]">{f.metricBadge}</span>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div>
                <dt className="font-semibold text-[#111827]">Evidence</dt>
                <dd className="text-[#475569] mt-0.5 leading-relaxed">{f.evidence}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#2563EB]">Insight</dt>
                <dd className="text-[#475569] mt-0.5 leading-relaxed">{f.insight}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#B45309]">Business Implication</dt>
                <dd className="text-[#475569] mt-0.5 leading-relaxed">{f.implication}</dd>
              </div>
              <div className="pt-2 border-t border-[#F1F5F9]">
                <dt className="font-semibold text-[#0F766E]">Recommended Action</dt>
                <dd className="text-[#111827] mt-0.5 leading-relaxed">{f.action}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      {/* Evidence Disclaimer */}
      <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-[#64748B] leading-relaxed">
        <strong className="text-[#111827]">Analytical Discipline:</strong> All figures above are computed directly from the currently loaded dataset ({dataset.sourceLabel}). Recommendations are intentionally cautious and hypothesis-driven — no unverified revenue uplift percentages or fabricated operational problems are claimed.
      </div>
    </div>
  );
};
