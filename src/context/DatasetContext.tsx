import React, { createContext, useContext, useMemo, useState, useCallback } from 'react';
import type { DatasetInfo, FilterState, FinancialRecord, KPISummary, PageId } from '../types/data';
import { generateDemoFinancialRows } from '../data/demoFinancialDataset';
import { buildDatasetInfo, parseUploadedFile } from '../utils/datasetParser';
import { applyFilters, calculateKPIs, EMPTY_FILTERS } from '../utils/analytics';

interface DatasetContextValue {
  dataset: DatasetInfo;
  filters: FilterState;
  filteredRecords: FinancialRecord[];
  kpis: KPISummary;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetFilters: () => void;
  uploadFile: (file: File) => Promise<{ ok: boolean; error?: string }>;
  resetToDemoDataset: () => void;
  isUploadModalOpen: boolean;
  setUploadModalOpen: (open: boolean) => void;
  isPresentationMode: boolean;
  setPresentationMode: (active: boolean) => void;
  distinctOptions: {
    countries: string[];
    products: string[];
    segments: string[];
    discountBands: string[];
    years: number[];
    months: string[];
  };
}

const DatasetContext = createContext<DatasetContextValue | null>(null);

function createInitialDemoDataset(): DatasetInfo {
  const rows = generateDemoFinancialRows();
  return buildDatasetInfo(
    rows,
    'Optional Demonstration Dataset (Microsoft Financial Schema)',
    'Optional Demonstration Dataset — Illustrative (Upload official Microsoft Financial Sample .xlsx/.csv to replace)',
    true
  );
}

const MONTH_ORDER = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const DatasetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dataset, setDataset] = useState<DatasetInfo>(() => createInitialDemoDataset());
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [activePage, setActivePage] = useState<PageId>('executive-overview');
  const [isUploadModalOpen, setUploadModalOpen] = useState(false);
  const [isPresentationMode, setPresentationMode] = useState(false);

  const filteredRecords = useMemo(() => applyFilters(dataset.records, filters), [dataset.records, filters]);
  const kpis = useMemo(() => calculateKPIs(filteredRecords), [filteredRecords]);

  const distinctOptions = useMemo(() => {
    const countries = new Set<string>();
    const products = new Set<string>();
    const segments = new Set<string>();
    const discountBands = new Set<string>();
    const years = new Set<number>();
    const months = new Set<string>();

    for (const r of dataset.records) {
      if (r.Country) countries.add(r.Country);
      if (r.Product) products.add(r.Product);
      if (r.Segment) segments.add(r.Segment);
      if (r['Discount Band']) discountBands.add(r['Discount Band']);
      if (typeof r.Year === 'number') years.add(r.Year);
      if (r['Month Name']) months.add(r['Month Name']);
    }

    return {
      countries: Array.from(countries).sort(),
      products: Array.from(products).sort(),
      segments: Array.from(segments).sort(),
      discountBands: ['None', 'Low', 'Medium', 'High'].filter((b) => discountBands.has(b)).concat(
        Array.from(discountBands).filter((b) => !['None', 'Low', 'Medium', 'High'].includes(b)).sort()
      ),
      years: Array.from(years).sort((a, b) => a - b),
      months: Array.from(months).sort((a, b) => {
        const ia = MONTH_ORDER.indexOf(a);
        const ib = MONTH_ORDER.indexOf(b);
        if (ia !== -1 && ib !== -1) return ia - ib;
        return a.localeCompare(b);
      }),
    };
  }, [dataset.records]);

  const resetFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
  }, []);

  const uploadFile = useCallback(async (file: File) => {
    try {
      const parsed = await parseUploadedFile(file);
      setDataset(parsed);
      setFilters(EMPTY_FILTERS);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to parse uploaded file.',
      };
    }
  }, []);

  const resetToDemoDataset = useCallback(() => {
    setDataset(createInitialDemoDataset());
    setFilters(EMPTY_FILTERS);
  }, []);

  return (
    <DatasetContext.Provider
      value={{
        dataset,
        filters,
        filteredRecords,
        kpis,
        activePage,
        setActivePage,
        setFilters,
        resetFilters,
        uploadFile,
        resetToDemoDataset,
        isUploadModalOpen,
        setUploadModalOpen,
        isPresentationMode,
        setPresentationMode,
        distinctOptions,
      }}
    >
      {children}
    </DatasetContext.Provider>
  );
};

export function useDataset(): DatasetContextValue {
  const ctx = useContext(DatasetContext);
  if (!ctx) {
    throw new Error('useDataset must be used within DatasetProvider');
  }
  return ctx;
}
