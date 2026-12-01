import type {
  AggregationMethod,
  DescriptiveStats,
  FilterState,
  FinancialRecord,
  KPISummary,
  RegressionResult,
} from '../types/data';

export const EMPTY_FILTERS: FilterState = {
  countries: [],
  products: [],
  segments: [],
  discountBands: [],
  years: [],
  months: [],
  dateFrom: '',
  dateTo: '',
};

export function applyFilters(records: FinancialRecord[], filters: FilterState): FinancialRecord[] {
  return records.filter((r) => {
    if (filters.countries.length > 0 && !filters.countries.includes(r.Country)) return false;
    if (filters.products.length > 0 && !filters.products.includes(r.Product)) return false;
    if (filters.segments.length > 0 && !filters.segments.includes(r.Segment)) return false;
    if (filters.discountBands.length > 0 && !filters.discountBands.includes(r['Discount Band'])) return false;
    if (filters.years.length > 0 && (r.Year === null || !filters.years.includes(r.Year))) return false;
    if (filters.months.length > 0 && !filters.months.includes(r['Month Name'])) return false;
    if (filters.dateFrom && r.Date && r.Date < filters.dateFrom) return false;
    if (filters.dateTo && r.Date && r.Date > filters.dateTo) return false;
    return true;
  });
}

export function calculateKPIs(records: FinancialRecord[]): KPISummary {
  let totalRevenue = 0;
  let totalProfit = 0;
  let totalCost = 0;
  let totalUnitsSold = 0;
  let totalDiscounts = 0;
  let grossSales = 0;
  let missingFinancialFields = 0;

  for (const r of records) {
    if (typeof r.Sales === 'number' && Number.isFinite(r.Sales)) totalRevenue += r.Sales;
    else missingFinancialFields++;

    if (typeof r.Profit === 'number' && Number.isFinite(r.Profit)) totalProfit += r.Profit;
    else missingFinancialFields++;

    if (typeof r.COGS === 'number' && Number.isFinite(r.COGS)) totalCost += r.COGS;
    else missingFinancialFields++;

    if (typeof r['Units Sold'] === 'number' && Number.isFinite(r['Units Sold'])) totalUnitsSold += r['Units Sold'];
    if (typeof r.Discounts === 'number' && Number.isFinite(r.Discounts)) totalDiscounts += r.Discounts;
    if (typeof r['Gross Sales'] === 'number' && Number.isFinite(r['Gross Sales'])) grossSales += r['Gross Sales'];
  }

  const hasZeroRevenue = totalRevenue === 0;
  const profitMargin = hasZeroRevenue ? 0 : (totalProfit / totalRevenue) * 100;

  return {
    totalRevenue,
    totalProfit,
    totalCost,
    totalUnitsSold,
    profitMargin,
    totalDiscounts,
    grossSales,
    recordCount: records.length,
    hasZeroRevenue,
    missingFinancialFields,
  };
}

export function formatCurrency(value: number, compact = false): string {
  if (!Number.isFinite(value)) return '$0';
  if (compact) {
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
    if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
    if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
    return `${sign}$${abs.toFixed(0)}`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0.0%';
  return `${value.toFixed(decimals)}%`;
}

export function aggregateValues(values: number[], method: AggregationMethod): number {
  if (values.length === 0) return 0;
  switch (method) {
    case 'sum':
      return values.reduce((a, b) => a + b, 0);
    case 'avg':
      return values.reduce((a, b) => a + b, 0) / values.length;
    case 'count':
      return values.length;
    case 'min':
      return Math.min(...values);
    case 'max':
      return Math.max(...values);
    case 'median': {
      const sorted = [...values].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    }
  }
}

export function groupAndAggregate(
  records: FinancialRecord[],
  categoryCol: string,
  valueCol: string,
  method: AggregationMethod = 'sum'
): { key: string; value: number; count: number }[] {
  const buckets = new Map<string, number[]>();
  for (const r of records) {
    const key = String(r[categoryCol] ?? 'Unknown');
    const rawVal = r[valueCol];
    const num = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : null;
    if (!buckets.has(key)) buckets.set(key, []);
    if (num !== null) buckets.get(key)!.push(num);
    else if (method === 'count') buckets.get(key)!.push(1);
  }
  return Array.from(buckets.entries()).map(([key, vals]) => ({
    key,
    value: aggregateValues(vals, method),
    count: vals.length,
  }));
}

export function getMonthlySeries(records: FinancialRecord[]) {
  const buckets = new Map<
    string,
    { period: string; label: string; sales: number; profit: number; cogs: number; discounts: number; units: number; count: number }
  >();

  for (const r of records) {
    const year = r.Year ?? 0;
    const monthNum = r['Month Number'] ?? 0;
    const period =
      r.Date && /^\d{4}-\d{2}/.test(r.Date)
        ? r.Date.slice(0, 7)
        : year && monthNum
          ? `${year}-${String(monthNum).padStart(2, '0')}`
          : 'Unknown';
    const label =
      r['Month Name'] && year
        ? `${r['Month Name'].slice(0, 3)} ${year}`
        : period;

    if (!buckets.has(period)) {
      buckets.set(period, { period, label, sales: 0, profit: 0, cogs: 0, discounts: 0, units: 0, count: 0 });
    }
    const b = buckets.get(period)!;
    b.sales += r.Sales ?? 0;
    b.profit += r.Profit ?? 0;
    b.cogs += r.COGS ?? 0;
    b.discounts += r.Discounts ?? 0;
    b.units += r['Units Sold'] ?? 0;
    b.count += 1;
  }

  return Array.from(buckets.values()).sort((a, b) => a.period.localeCompare(b.period));
}

export function getCountryPerformance(records: FinancialRecord[]) {
  const buckets = new Map<
    string,
    { country: string; sales: number; profit: number; cogs: number; discounts: number; units: number; grossSales: number; records: number }
  >();

  for (const r of records) {
    const c = r.Country || 'Unknown';
    if (!buckets.has(c)) {
      buckets.set(c, { country: c, sales: 0, profit: 0, cogs: 0, discounts: 0, units: 0, grossSales: 0, records: 0 });
    }
    const b = buckets.get(c)!;
    b.sales += r.Sales ?? 0;
    b.profit += r.Profit ?? 0;
    b.cogs += r.COGS ?? 0;
    b.discounts += r.Discounts ?? 0;
    b.units += r['Units Sold'] ?? 0;
    b.grossSales += r['Gross Sales'] ?? 0;
    b.records += 1;
  }

  return Array.from(buckets.values())
    .map((b) => ({
      ...b,
      margin: b.sales === 0 ? 0 : (b.profit / b.sales) * 100,
      discountRate: b.grossSales === 0 ? 0 : (b.discounts / b.grossSales) * 100,
    }))
    .sort((a, b) => b.sales - a.sales);
}

export function getProductPerformance(records: FinancialRecord[]) {
  const buckets = new Map<
    string,
    { product: string; sales: number; profit: number; cogs: number; discounts: number; units: number; records: number }
  >();

  for (const r of records) {
    const p = r.Product || 'Unknown';
    if (!buckets.has(p)) {
      buckets.set(p, { product: p, sales: 0, profit: 0, cogs: 0, discounts: 0, units: 0, records: 0 });
    }
    const b = buckets.get(p)!;
    b.sales += r.Sales ?? 0;
    b.profit += r.Profit ?? 0;
    b.cogs += r.COGS ?? 0;
    b.discounts += r.Discounts ?? 0;
    b.units += r['Units Sold'] ?? 0;
    b.records += 1;
  }

  return Array.from(buckets.values())
    .map((b) => ({
      ...b,
      margin: b.sales === 0 ? 0 : (b.profit / b.sales) * 100,
    }))
    .sort((a, b) => b.profit - a.profit);
}

export function getSegmentPerformance(records: FinancialRecord[]) {
  const buckets = new Map<
    string,
    { segment: string; sales: number; profit: number; cogs: number; discounts: number; units: number; records: number }
  >();

  for (const r of records) {
    const s = r.Segment || 'Unknown';
    if (!buckets.has(s)) {
      buckets.set(s, { segment: s, sales: 0, profit: 0, cogs: 0, discounts: 0, units: 0, records: 0 });
    }
    const b = buckets.get(s)!;
    b.sales += r.Sales ?? 0;
    b.profit += r.Profit ?? 0;
    b.cogs += r.COGS ?? 0;
    b.discounts += r.Discounts ?? 0;
    b.units += r['Units Sold'] ?? 0;
    b.records += 1;
  }

  const totalSales = Array.from(buckets.values()).reduce((acc, b) => acc + b.sales, 0);

  return Array.from(buckets.values())
    .map((b) => ({
      ...b,
      margin: b.sales === 0 ? 0 : (b.profit / b.sales) * 100,
      share: totalSales === 0 ? 0 : (b.sales / totalSales) * 100,
    }))
    .sort((a, b) => b.sales - a.sales);
}

export function getDiscountBandPerformance(records: FinancialRecord[]) {
  const order = ['None', 'Low', 'Medium', 'High'];
  const buckets = new Map<
    string,
    { band: string; sales: number; profit: number; discounts: number; grossSales: number; count: number }
  >();

  for (const r of records) {
    const band = r['Discount Band'] || 'None';
    if (!buckets.has(band)) {
      buckets.set(band, { band, sales: 0, profit: 0, discounts: 0, grossSales: 0, count: 0 });
    }
    const b = buckets.get(band)!;
    b.sales += r.Sales ?? 0;
    b.profit += r.Profit ?? 0;
    b.discounts += r.Discounts ?? 0;
    b.grossSales += r['Gross Sales'] ?? 0;
    b.count += 1;
  }

  return Array.from(buckets.values())
    .map((b) => ({
      ...b,
      margin: b.sales === 0 ? 0 : (b.profit / b.sales) * 100,
      avgProfit: b.count === 0 ? 0 : b.profit / b.count,
    }))
    .sort((a, b) => {
      const ia = order.indexOf(a.band);
      const ib = order.indexOf(b.band);
      if (ia !== -1 && ib !== -1) return ia - ib;
      return a.band.localeCompare(b.band);
    });
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function calculateDescriptiveStats(records: FinancialRecord[], variable: string): DescriptiveStats {
  const values: number[] = [];
  const entries: { rowIndex: number; country: string; product: string; segment: string; value: number }[] = [];
  let missing = 0;

  for (const r of records) {
    const v = r[variable];
    if (typeof v === 'number' && Number.isFinite(v)) {
      values.push(v);
      entries.push({
        rowIndex: r._rowIndex,
        country: r.Country,
        product: r.Product,
        segment: r.Segment,
        value: v,
      });
    } else {
      missing++;
    }
  }

  if (values.length === 0) {
    return {
      variable,
      count: 0,
      missing,
      mean: 0,
      median: 0,
      stdDev: 0,
      min: 0,
      q1: 0,
      q3: 0,
      max: 0,
      iqr: 0,
      lowerFence: 0,
      upperFence: 0,
      outlierCount: 0,
      outliers: [],
    };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.length > 1
      ? values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (values.length - 1)
      : 0;
  const stdDev = Math.sqrt(variance);
  const q1 = quantile(sorted, 0.25);
  const median = quantile(sorted, 0.5);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;

  const outliers = entries
    .filter((e) => e.value < lowerFence || e.value > upperFence)
    .sort((a, b) => Math.abs(b.value - median) - Math.abs(a.value - median));

  return {
    variable,
    count: values.length,
    missing,
    mean,
    median,
    stdDev,
    min: sorted[0],
    q1,
    q3,
    max: sorted[sorted.length - 1],
    iqr,
    lowerFence,
    upperFence,
    outlierCount: outliers.length,
    outliers,
  };
}

export function calculatePearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n < 2) return 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += x[i];
    sumY += y[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  return denom === 0 ? 0 : num / denom;
}

export function calculateLinearRegression(
  records: FinancialRecord[],
  xCol: string,
  yCol: string
): RegressionResult {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const r of records) {
    const xv = r[xCol];
    const yv = r[yCol];
    if (typeof xv === 'number' && Number.isFinite(xv) && typeof yv === 'number' && Number.isFinite(yv)) {
      xs.push(xv);
      ys.push(yv);
    }
  }
  const n = xs.length;
  if (n < 2) {
    return { slope: 0, intercept: 0, r: 0, rSquared: 0, n };
  }
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - meanX) * (ys[i] - meanY);
    sxx += (xs[i] - meanX) ** 2;
  }
  const slope = sxx === 0 ? 0 : sxy / sxx;
  const intercept = meanY - slope * meanX;
  const r = calculatePearsonCorrelation(xs, ys);
  return { slope, intercept, r, rSquared: r * r, n };
}

export function calculateCorrelationMatrix(records: FinancialRecord[], numericCols: string[]): number[][] {
  return numericCols.map((colA) =>
    numericCols.map((colB) => {
      if (colA === colB) return 1;
      const xs: number[] = [];
      const ys: number[] = [];
      for (const r of records) {
        const a = r[colA];
        const b = r[colB];
        if (typeof a === 'number' && Number.isFinite(a) && typeof b === 'number' && Number.isFinite(b)) {
          xs.push(a);
          ys.push(b);
        }
      }
      return Number(calculatePearsonCorrelation(xs, ys).toFixed(3));
    })
  );
}

export function computeKDE(values: number[], points = 60): { x: number[]; y: number[] } {
  if (values.length < 2) return { x: [], y: [] };
  const sorted = [...values].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  if (min === max) return { x: [min], y: [1] };

  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const std = Math.sqrt(values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length) || 1;
  // Silverman's rule of thumb bandwidth
  const bandwidth = Math.max(1.06 * std * Math.pow(values.length, -0.2), (max - min) * 0.03);

  const xs: number[] = [];
  const ys: number[] = [];
  const invSqrt2Pi = 1 / Math.sqrt(2 * Math.PI);

  for (let i = 0; i < points; i++) {
    const xi = min + ((max - min) * i) / (points - 1);
    let sum = 0;
    for (let j = 0; j < values.length; j++) {
      const z = (xi - values[j]) / bandwidth;
      sum += Math.exp(-0.5 * z * z) * invSqrt2Pi;
    }
    xs.push(xi);
    ys.push(sum / (values.length * bandwidth));
  }
  return { x: xs, y: ys };
}

export function computeECDF(values: number[]): { x: number[]; y: number[] } {
  if (values.length === 0) return { x: [], y: [] };
  const sorted = [...values].sort((a, b) => a - b);
  return {
    x: sorted,
    y: sorted.map((_, idx) => (idx + 1) / sorted.length),
  };
}
