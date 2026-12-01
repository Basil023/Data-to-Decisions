import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download, RotateCcw, ArrowUpDown, AlertTriangle } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { ChartCard } from '../components/ChartCard';
import { PlotlyChart } from '../components/PlotlyChart';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  getCountryPerformance,
  getMonthlySeries,
  getProductPerformance,
  getSegmentPerformance,
} from '../utils/analytics';
import { exportRecordsToCsv } from '../utils/datasetParser';

const SEGMENT_COLORS = ['#0F766E', '#2563EB', '#E9A23B', '#E76F51', '#475569'];

type CountrySortKey = 'country' | 'sales' | 'profit' | 'cogs' | 'discounts' | 'units' | 'margin';

export const ExecutiveOverview: React.FC = () => {
  const { dataset, filters, setFilters, resetFilters, filteredRecords, kpis, distinctOptions } = useDataset();
  const [sortKey, setSortKey] = useState<CountrySortKey>('sales');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const monthlyData = useMemo(() => getMonthlySeries(filteredRecords), [filteredRecords]);
  const countryData = useMemo(() => getCountryPerformance(filteredRecords), [filteredRecords]);
  const productData = useMemo(() => getProductPerformance(filteredRecords), [filteredRecords]);
  const segmentData = useMemo(() => getSegmentPerformance(filteredRecords), [filteredRecords]);

  const sortedCountryData = useMemo(() => {
    return [...countryData].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortDir === 'asc' ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });
  }, [countryData, sortKey, sortDir]);

  const toggleSort = (key: CountrySortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const hasActiveFilters =
    filters.countries.length > 0 ||
    filters.products.length > 0 ||
    filters.segments.length > 0 ||
    filters.discountBands.length > 0 ||
    filters.years.length > 0 ||
    filters.months.length > 0 ||
    filters.dateFrom !== '' ||
    filters.dateTo !== '';

  const handleDownloadFiltered = () => {
    const colNames = dataset.columns.map((c) => c.name);
    exportRecordsToCsv(filteredRecords, colNames, 'data-to-decisions-filtered.csv');
  };

  // Discount vs Profitability scatter traces grouped by Discount Band
  const scatterTraces = useMemo(() => {
    const bands = ['None', 'Low', 'Medium', 'High'];
    const colors: Record<string, string> = {
      None: '#0F766E',
      Low: '#2563EB',
      Medium: '#E9A23B',
      High: '#E76F51',
    };
    const grouped = new Map<string, typeof filteredRecords>();
    for (const r of filteredRecords) {
      const b = r['Discount Band'] || 'None';
      if (!grouped.has(b)) grouped.set(b, []);
      grouped.get(b)!.push(r);
    }
    const keys = bands.filter((b) => grouped.has(b)).concat(
      Array.from(grouped.keys()).filter((b) => !bands.includes(b))
    );
    return keys.map((band) => {
      const rows = grouped.get(band) ?? [];
      return {
        type: 'scatter' as const,
        mode: 'markers' as const,
        name: band,
        x: rows.map((r) => r.Discounts ?? 0),
        y: rows.map((r) => r.Profit ?? 0),
        text: rows.map(
          (r) =>
            `${r.Country} · ${r.Product}<br>Segment: ${r.Segment}<br>Discounts: ${formatCurrency(r.Discounts ?? 0)}<br>Profit: ${formatCurrency(r.Profit ?? 0)}`
        ),
        hovertemplate: '%{text}<extra></extra>',
        marker: {
          size: 7,
          opacity: 0.78,
          color: colors[band] ?? '#64748B',
        },
      };
    });
  }, [filteredRecords]);

  // Revenue-to-Profit Waterfall chart
  const waterfallData = useMemo(() => {
    const gross = kpis.grossSales || kpis.totalRevenue + kpis.totalDiscounts;
    return [
      {
        type: 'waterfall' as const,
        orientation: 'v' as const,
        measure: ['absolute', 'relative', 'total', 'relative', 'total'],
        x: ['Gross Sales', 'Discounts', 'Net Revenue', 'COGS', 'Net Profit'],
        y: [gross, -kpis.totalDiscounts, kpis.totalRevenue, -kpis.totalCost, kpis.totalProfit],
        text: [
          formatCurrency(gross, true),
          `-${formatCurrency(kpis.totalDiscounts, true)}`,
          formatCurrency(kpis.totalRevenue, true),
          `-${formatCurrency(kpis.totalCost, true)}`,
          formatCurrency(kpis.totalProfit, true),
        ],
        textposition: 'outside' as const,
        connector: { line: { color: '#CBD5E1', width: 1 } },
        increasing: { marker: { color: '#0F766E' } },
        decreasing: { marker: { color: '#E76F51' } },
        totals: { marker: { color: '#2563EB' } },
        hovertemplate: '%{x}: %{text}<extra></extra>',
      },
    ];
  }, [kpis]);

  const kpiCards = [
    {
      label: 'Total Revenue',
      value: formatCurrency(kpis.totalRevenue, true),
      exact: formatCurrency(kpis.totalRevenue),
      formula: 'Sum of Sales',
      accent: 'text-[#0F766E]',
    },
    {
      label: 'Total Profit',
      value: formatCurrency(kpis.totalProfit, true),
      exact: formatCurrency(kpis.totalProfit),
      formula: 'Sum of Profit',
      accent: kpis.totalProfit >= 0 ? 'text-[#0F766E]' : 'text-[#E76F51]',
    },
    {
      label: 'Total Cost (COGS)',
      value: formatCurrency(kpis.totalCost, true),
      exact: formatCurrency(kpis.totalCost),
      formula: 'Sum of COGS',
      accent: 'text-[#111827]',
    },
    {
      label: 'Total Units Sold',
      value: formatNumber(kpis.totalUnitsSold),
      exact: `${formatNumber(kpis.recordCount)} transactions`,
      formula: 'Sum of Units Sold',
      accent: 'text-[#111827]',
    },
    {
      label: 'Profit Margin',
      value: kpis.hasZeroRevenue ? 'N/A' : formatPercent(kpis.profitMargin, 1),
      exact: kpis.hasZeroRevenue ? 'Zero revenue guard active' : 'Profit / Revenue × 100',
      formula: 'Net Margin %',
      accent: kpis.profitMargin >= 15 ? 'text-[#0F766E]' : 'text-[#E9A23B]',
    },
    {
      label: 'Total Discounts',
      value: formatCurrency(kpis.totalDiscounts, true),
      exact: formatCurrency(kpis.totalDiscounts),
      formula: 'Sum of Discounts',
      accent: 'text-[#E76F51]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#64748B]">01. Executive Overview</p>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight mt-0.5">
            Global Sales &amp; Profitability Intelligence
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B] mt-1.5">
            <span>{dataset.sourceLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {dataset.dateRange.start} to {dataset.dateRange.end}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Showing {formatNumber(filteredRecords.length)} of {formatNumber(dataset.recordCount)} records
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadFiltered}
            disabled={filteredRecords.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#0D635C] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Filtered CSV
          </button>
        </div>
      </div>

      {/* Global Filters */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">Country</label>
            <select
              value={filters.countries[0] ?? ''}
              onChange={(e) =>
                setFilters((f) => ({ ...f, countries: e.target.value ? [e.target.value] : [] }))
              }
              className="w-full h-9 px-2.5 text-xs bg-white border border-[#E2E8F0] rounded-md text-[#111827] focus:outline-none focus:border-[#0F766E]"
            >
              <option value="">All Countries</option>
              {distinctOptions.countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">Product</label>
            <select
              value={filters.products[0] ?? ''}
              onChange={(e) =>
                setFilters((f) => ({ ...f, products: e.target.value ? [e.target.value] : [] }))
              }
              className="w-full h-9 px-2.5 text-xs bg-white border border-[#E2E8F0] rounded-md text-[#111827] focus:outline-none focus:border-[#0F766E]"
            >
              <option value="">All Products</option>
              {distinctOptions.products.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">Segment</label>
            <select
              value={filters.segments[0] ?? ''}
              onChange={(e) =>
                setFilters((f) => ({ ...f, segments: e.target.value ? [e.target.value] : [] }))
              }
              className="w-full h-9 px-2.5 text-xs bg-white border border-[#E2E8F0] rounded-md text-[#111827] focus:outline-none focus:border-[#0F766E]"
            >
              <option value="">All Segments</option>
              {distinctOptions.segments.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">Discount Band</label>
            <select
              value={filters.discountBands[0] ?? ''}
              onChange={(e) =>
                setFilters((f) => ({ ...f, discountBands: e.target.value ? [e.target.value] : [] }))
              }
              className="w-full h-9 px-2.5 text-xs bg-white border border-[#E2E8F0] rounded-md text-[#111827] focus:outline-none focus:border-[#0F766E]"
            >
              <option value="">All Bands</option>
              {distinctOptions.discountBands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">Year</label>
            <select
              value={filters.years[0] ?? ''}
              onChange={(e) =>
                setFilters((f) => ({ ...f, years: e.target.value ? [Number(e.target.value)] : [] }))
              }
              className="w-full h-9 px-2.5 text-xs bg-white border border-[#E2E8F0] rounded-md text-[#111827] focus:outline-none focus:border-[#0F766E]"
            >
              <option value="">All Years</option>
              {distinctOptions.years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">Month</label>
            <select
              value={filters.months[0] ?? ''}
              onChange={(e) =>
                setFilters((f) => ({ ...f, months: e.target.value ? [e.target.value] : [] }))
              }
              className="w-full h-9 px-2.5 text-xs bg-white border border-[#E2E8F0] rounded-md text-[#111827] focus:outline-none focus:border-[#0F766E]"
            >
              <option value="">All Months</option>
              {distinctOptions.months.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">Date From</label>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
              className="w-full h-9 px-2 text-xs font-mono bg-white border border-[#E2E8F0] rounded-md text-[#111827] focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">Date To</label>
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
              className="w-full h-9 px-2 text-xs font-mono bg-white border border-[#E2E8F0] rounded-md text-[#111827] focus:outline-none focus:border-[#0F766E]"
            />
          </div>
        </div>
      </section>

      {/* Empty filtered result state */}
      {filteredRecords.length === 0 ? (
        <section className="bg-white border border-[#E2E8F0] rounded-lg p-12 text-center">
          <AlertTriangle className="w-8 h-8 text-[#E9A23B] mx-auto mb-3" />
          <h2 className="text-base font-semibold text-[#111827]">No records match the active filter combination</h2>
          <p className="text-xs text-[#64748B] mt-1 max-w-md mx-auto">
            Your current selections returned zero financial rows. Reset filters to restore the full analytical view.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#0D635C] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset All Filters
          </button>
        </section>
      ) : (
        <>
          {/* 6 Dynamic KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
            {kpiCards.map((card) => (
              <div
                key={card.label}
                className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex flex-col justify-between"
              >
                <div className="text-xs font-medium text-[#64748B]">{card.label}</div>
                <div className={`text-2xl font-bold font-mono tabular-nums tracking-tight mt-2 ${card.accent}`}>
                  {card.value}
                </div>
                <div className="text-[11px] text-[#64748B] mt-2 font-mono tabular-nums truncate" title={card.exact}>
                  {card.exact}
                </div>
              </div>
            ))}
          </div>

          {/* Row 1: Monthly Sales & Profit Trends + Revenue-to-Profit Waterfall */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <ChartCard
              title="Monthly Sales & Profit Trends"
              subtitle="Historical net revenue versus net profit across reporting periods"
              exportFilename="monthly-sales-profit-trends"
              className="xl:col-span-7"
            >
              <div className="h-[310px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyData} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={{ stroke: '#CBD5E1' }} />
                    <YAxis
                      tickFormatter={(v) => formatCurrency(Number(v), true)}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      tickLine={false}
                      axisLine={false}
                      width={68}
                    />
                    <Tooltip
                      formatter={(val, name) => [formatCurrency(Number(val ?? 0)), String(name ?? '')]}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area
                      type="monotone"
                      dataKey="sales"
                      name="Net Sales"
                      stroke="#2563EB"
                      fill="#2563EB"
                      fillOpacity={0.1}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="profit"
                      name="Net Profit"
                      stroke="#0F766E"
                      fill="#0F766E"
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <div className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-lg p-5">
              <PlotlyChart
                title="Revenue-to-Profit Waterfall"
                subtitle="Stepwise bridge from Gross Sales to Net Profit"
                showControls
                exportFilename="revenue-to-profit-waterfall"
                height={310}
                data={waterfallData}
                layout={{
                  margin: { l: 58, r: 16, t: 18, b: 48 },
                  yaxis: {
                    gridcolor: '#E2E8F0',
                    tickprefix: '$',
                    zerolinecolor: '#94A3B8',
                  },
                  xaxis: { tickfont: { size: 11 } },
                  showlegend: false,
                }}
              />
            </div>
          </div>

          {/* Row 2: Sales by Country + Profit by Product + Revenue by Segment */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <ChartCard
              title="Sales by Country"
              subtitle="Net revenue ranked by geographic market"
              exportFilename="sales-by-country"
              className="lg:col-span-4"
            >
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={countryData}
                    layout="vertical"
                    margin={{ top: 4, right: 18, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => formatCurrency(Number(v), true)}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="country"
                      width={110}
                      tick={{ fontSize: 11, fill: '#111827' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrency(Number(val ?? 0)), 'Net Sales']}
                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '6px', fontSize: '12px' }}
                    />
                    <Bar dataKey="sales" fill="#0F766E" radius={[0, 4, 4, 0]} barSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Profit by Product"
              subtitle="Cumulative net profit across product lines"
              exportFilename="profit-by-product"
              className="lg:col-span-4"
            >
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={productData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="product" tick={{ fontSize: 11, fill: '#111827' }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => formatCurrency(Number(v), true)}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      width={60}
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrency(Number(val ?? 0)), 'Net Profit']}
                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '6px', fontSize: '12px' }}
                    />
                    <Bar dataKey="profit" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Revenue Contribution by Segment"
              subtitle="Share of net revenue across customer segments"
              exportFilename="revenue-by-segment"
              className="lg:col-span-4"
            >
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={segmentData}
                      dataKey="sales"
                      nameKey="segment"
                      cx="50%"
                      cy="45%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {segmentData.map((entry, idx) => (
                        <Cell key={entry.segment} fill={SEGMENT_COLORS[idx % SEGMENT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) => [formatCurrency(Number(val ?? 0)), String(name ?? '')]}
                      contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '6px', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Row 3: Discount vs Profitability Scatter + Country-Wise Performance Table */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-6 bg-white border border-[#E2E8F0] rounded-lg p-5">
              <PlotlyChart
                title="Discount versus Profitability"
                subtitle="Transaction-level relationship colored by Discount Band (hover for details)"
                showControls
                exportFilename="discount-vs-profitability"
                height={330}
                data={scatterTraces}
                layout={{
                  margin: { l: 62, r: 16, t: 12, b: 48 },
                  xaxis: { title: { text: 'Discounts ($)' }, gridcolor: '#E2E8F0', zerolinecolor: '#CBD5E1' },
                  yaxis: { title: { text: 'Profit ($)' }, gridcolor: '#E2E8F0', zerolinecolor: '#94A3B8' },
                  legend: { orientation: 'h', y: 1.12, x: 0 },
                }}
              />
            </div>

            <section className="xl:col-span-6 bg-white border border-[#E2E8F0] rounded-lg p-5 flex flex-col">
              <div className="mb-3">
                <h3 className="text-sm font-semibold text-[#111827]">Country-Wise Financial Performance</h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Click any column header to sort; all metrics computed dynamically from filtered records.
                </p>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                      {(
                        [
                          { key: 'country', label: 'Country', align: 'text-left' },
                          { key: 'sales', label: 'Revenue', align: 'text-right' },
                          { key: 'profit', label: 'Profit', align: 'text-right' },
                          { key: 'margin', label: 'Margin', align: 'text-right' },
                          { key: 'discounts', label: 'Discounts', align: 'text-right' },
                          { key: 'units', label: 'Units', align: 'text-right' },
                        ] as { key: CountrySortKey; label: string; align: string }[]
                      ).map((col) => (
                        <th key={col.key} className={`py-2.5 px-2 font-semibold ${col.align}`}>
                          <button
                            type="button"
                            onClick={() => toggleSort(col.key)}
                            className="inline-flex items-center gap-1 hover:text-[#111827] cursor-pointer whitespace-nowrap"
                          >
                            {col.label}
                            <ArrowUpDown className="w-3 h-3 opacity-60" />
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {sortedCountryData.map((row) => (
                      <tr key={row.country} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="py-2.5 px-2 font-medium text-[#111827] whitespace-nowrap">{row.country}</td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#111827]">
                          {formatCurrency(row.sales, true)}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right font-mono tabular-nums font-medium ${
                            row.profit >= 0 ? 'text-[#0F766E]' : 'text-[#E76F51]'
                          }`}
                        >
                          {formatCurrency(row.profit, true)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#334155]">
                          {formatPercent(row.margin, 1)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#64748B]">
                          {formatCurrency(row.discounts, true)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#334155]">
                          {formatNumber(row.units)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="pt-3 mt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                <span>Historical reporting dataset (not live market feeds)</span>
                <span>Last loaded: {dataset.uploadedAt}</span>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
};
