export type PageId =
  | 'executive-overview'
  | 'raw-data'
  | 'lab-2d'
  | 'lab-3d'
  | 'interactive-lab'
  | 'statistical-analysis'
  | 'chart-selection'
  | 'visualization-ethics'
  | 'data-storytelling'
  | 'business-recommendations'
  | 'build-dashboard'
  | 'about-dataset';

export type ColumnDataType = 'numerical' | 'categorical' | 'date';

export interface ColumnMeta {
  name: string;
  type: ColumnDataType;
  missingCount: number;
  uniqueCount: number;
  sampleValues: string[];
  description: string;
}

export interface RawRow {
  [key: string]: string | number | boolean | null | undefined;
}

export interface FinancialRecord extends RawRow {
  _rowIndex: number;
  _isDuplicate: boolean;
  _hasMissing: boolean;
  Segment: string;
  Country: string;
  Product: string;
  'Discount Band': string;
  'Units Sold': number | null;
  'Manufacturing Price': number | null;
  'Sale Price': number | null;
  'Gross Sales': number | null;
  Discounts: number | null;
  Sales: number | null;
  COGS: number | null;
  Profit: number | null;
  Date: string;
  'Month Number': number | null;
  'Month Name': string;
  Year: number | null;
}

export interface DatasetInfo {
  name: string;
  sourceLabel: string;
  isDemonstration: boolean;
  uploadedAt: string;
  recordCount: number;
  variableCount: number;
  numericalCount: number;
  categoricalCount: number;
  dateCount: number;
  missingCellCount: number;
  duplicateRowCount: number;
  dateRange: {
    start: string;
    end: string;
  };
  columns: ColumnMeta[];
  records: FinancialRecord[];
  hasStandardFinancialSchema: boolean;
}

export interface FilterState {
  countries: string[];
  products: string[];
  segments: string[];
  discountBands: string[];
  years: number[];
  months: string[];
  dateFrom: string;
  dateTo: string;
}

export interface KPISummary {
  totalRevenue: number;
  totalProfit: number;
  totalCost: number;
  totalUnitsSold: number;
  profitMargin: number;
  totalDiscounts: number;
  grossSales: number;
  recordCount: number;
  hasZeroRevenue: boolean;
  missingFinancialFields: number;
}

export type AggregationMethod = 'sum' | 'avg' | 'count' | 'median' | 'min' | 'max';

export interface DescriptiveStats {
  variable: string;
  count: number;
  missing: number;
  mean: number;
  median: number;
  stdDev: number;
  min: number;
  q1: number;
  q3: number;
  max: number;
  iqr: number;
  lowerFence: number;
  upperFence: number;
  outlierCount: number;
  outliers: { rowIndex: number; country: string; product: string; segment: string; value: number }[];
}

export interface RegressionResult {
  slope: number;
  intercept: number;
  r: number;
  rSquared: number;
  n: number;
}

export interface CustomDashboardWidget {
  id: string;
  kind: 'chart' | 'kpi';
  title: string;
  businessQuestion?: string;
  chartType?: 'bar' | 'line' | 'area' | 'pie' | 'scatter' | 'box';
  xColumn?: string;
  yColumn?: string;
  groupColumn?: string;
  aggregation?: AggregationMethod;
  colorScheme?: 'teal' | 'blue' | 'slate' | 'warm';
  kpiMetric?: 'totalRevenue' | 'totalProfit' | 'totalCost' | 'totalUnitsSold' | 'profitMargin' | 'totalDiscounts';
}
