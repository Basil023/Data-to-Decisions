import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowUpDown,
  Download,
  Upload,
  ArrowRight,
  Columns3,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { exportRecordsToCsv } from '../utils/datasetParser';
import { formatNumber } from '../utils/analytics';

const WORKFLOW_STEPS = [
  { num: '1', title: 'Raw Data', detail: 'Ingest .xlsx / .csv tables' },
  { num: '2', title: 'Cleaning', detail: 'Detect nulls & duplicates' },
  { num: '3', title: 'Transformation', detail: 'Normalize types & dates' },
  { num: '4', title: 'Analysis', detail: 'Aggregate KPIs & stats' },
  { num: '5', title: 'Visualization', detail: 'Encode in clear charts' },
  { num: '6', title: 'Decision', detail: 'Recommend action' },
];

export const RawDataExplorer: React.FC = () => {
  const { dataset, setActivePage, setUploadModalOpen, resetToDemoDataset } = useDataset();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCol, setFilterCol] = useState<string>('');
  const [filterVal, setFilterVal] = useState<string>('');
  const [showOnlyIssues, setShowOnlyIssues] = useState<'all' | 'missing' | 'duplicates'>('all');
  const [sortCol, setSortCol] = useState<string>('_rowIndex');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const [showColMenu, setShowColMenu] = useState(false);

  const visibleColumns = useMemo(
    () => dataset.columns.filter((c) => !hiddenColumns.has(c.name)),
    [dataset.columns, hiddenColumns]
  );

  const processedRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const fv = filterVal.trim().toLowerCase();

    let rows = dataset.records.filter((r) => {
      if (showOnlyIssues === 'missing' && !r._hasMissing) return false;
      if (showOnlyIssues === 'duplicates' && !r._isDuplicate) return false;

      if (filterCol && fv) {
        const cellStr = String(r[filterCol] ?? '').toLowerCase();
        if (!cellStr.includes(fv)) return false;
      }

      if (q) {
        const match = dataset.columns.some((col) =>
          String(r[col.name] ?? '')
            .toLowerCase()
            .includes(q)
        );
        if (!match) return false;
      }

      return true;
    });

    rows = [...rows].sort((a, b) => {
      const av = a[sortCol];
      const bv = b[sortCol];
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });

    return rows;
  }, [dataset.records, dataset.columns, searchTerm, filterCol, filterVal, showOnlyIssues, sortCol, sortDir]);

  const totalPages = Math.max(1, Math.ceil(processedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = processedRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (col: string) => {
    if (sortCol === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortCol(col);
      setSortDir('asc');
    }
  };

  const toggleColumn = (colName: string) => {
    setHiddenColumns((prev) => {
      const next = new Set(prev);
      if (next.has(colName)) next.delete(colName);
      else if (dataset.columns.length - next.size > 1) next.add(colName);
      return next;
    });
  };

  const handleDownloadCsv = () => {
    exportRecordsToCsv(
      processedRows,
      visibleColumns.map((c) => c.name),
      'raw-data-explorer-export.csv'
    );
  };

  const summaryStats = [
    { label: 'Total Records', value: formatNumber(dataset.recordCount) },
    { label: 'Total Variables', value: formatNumber(dataset.variableCount) },
    { label: 'Numerical', value: formatNumber(dataset.numericalCount) },
    { label: 'Categorical', value: formatNumber(dataset.categoricalCount) },
    { label: 'Date Fields', value: formatNumber(dataset.dateCount) },
    { label: 'Missing Cells', value: formatNumber(dataset.missingCellCount), warn: dataset.missingCellCount > 0 },
    { label: 'Potential Duplicates', value: formatNumber(dataset.duplicateRowCount), warn: dataset.duplicateRowCount > 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#64748B]">02. Raw Data Explorer</p>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight mt-0.5">
            From Raw Spreadsheets to Structured Intelligence
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            Inspect raw rows, data types, missing values, and duplicates before transforming records into executive visuals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setUploadModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#0F766E]" />
            Upload .xlsx / .csv
          </button>
          <button
            type="button"
            onClick={resetToDemoDataset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Dataset
          </button>
          <button
            type="button"
            onClick={() => setActivePage('executive-overview')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#0D635C] transition-colors whitespace-nowrap cursor-pointer"
          >
            Transform into Dashboard
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Visual Analytical Workflow */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5">
        <h2 className="text-xs font-semibold text-[#64748B] mb-3">Analytical Pipeline</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {WORKFLOW_STEPS.map((step, idx) => (
            <div key={step.title} className="flex items-center gap-2">
              <div className="flex-1 p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md">
                <div className="text-[11px] font-mono text-[#0F766E] font-semibold">Step {step.num}</div>
                <div className="text-xs font-semibold text-[#111827] mt-0.5">{step.title}</div>
                <div className="text-[11px] text-[#64748B] mt-0.5">{step.detail}</div>
              </div>
              {idx < WORKFLOW_STEPS.length - 1 && (
                <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0 hidden xl:block" />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Dataset Diagnostic Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {summaryStats.map((s) => (
          <div key={s.label} className="bg-white border border-[#E2E8F0] rounded-lg p-3.5">
            <div className="text-[11px] text-[#64748B]">{s.label}</div>
            <div
              className={`text-xl font-bold font-mono tabular-nums mt-1 ${
                s.warn ? 'text-[#E76F51]' : 'text-[#111827]'
              }`}
            >
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Table */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        {/* Table toolbar */}
        <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                placeholder="Search across all columns..."
                className="w-full h-9 pl-8 pr-3 text-xs border border-[#E2E8F0] rounded-md focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <select
              value={filterCol}
              onChange={(e) => {
                setFilterCol(e.target.value);
                setFilterVal('');
                setPage(1);
              }}
              className="h-9 px-2.5 text-xs bg-white border border-[#E2E8F0] rounded-md text-[#111827]"
            >
              <option value="">Filter column...</option>
              {dataset.columns.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            {filterCol && (
              <input
                type="text"
                value={filterVal}
                onChange={(e) => {
                  setFilterVal(e.target.value);
                  setPage(1);
                }}
                placeholder={`Value in ${filterCol}...`}
                className="h-9 px-2.5 text-xs border border-[#E2E8F0] rounded-md w-40 focus:outline-none focus:border-[#0F766E]"
              />
            )}

            <div className="flex items-center gap-1 p-0.5 bg-[#F1F5F9] rounded-md">
              {(
                [
                  { id: 'all', label: 'All Rows' },
                  { id: 'missing', label: 'Missing' },
                  { id: 'duplicates', label: 'Duplicates' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setShowOnlyIssues(tab.id);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    showOnlyIssues === tab.id
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-[#64748B] hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            <button
              type="button"
              onClick={() => setShowColMenu((v) => !v)}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#111827] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
            >
              <Columns3 className="w-3.5 h-3.5" />
              Columns ({visibleColumns.length}/{dataset.columns.length})
            </button>

            {showColMenu && (
              <div className="absolute right-28 top-10 z-20 w-56 max-h-72 overflow-y-auto bg-white border border-[#E2E8F0] rounded-md shadow-lg p-2 space-y-1">
                {dataset.columns.map((c) => (
                  <label
                    key={c.name}
                    className="flex items-center gap-2 px-2 py-1 text-xs text-[#111827] hover:bg-[#F8FAFC] rounded cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={!hiddenColumns.has(c.name)}
                      onChange={() => toggleColumn(c.name)}
                      className="accent-[#0F766E]"
                    />
                    <span className="truncate">{c.name}</span>
                  </label>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#111827] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download CSV
            </button>
          </div>
        </div>

        {/* Table Body */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <th className="py-2.5 px-3 text-left font-semibold whitespace-nowrap">#</th>
                <th className="py-2.5 px-3 text-left font-semibold whitespace-nowrap">Quality</th>
                {visibleColumns.map((col) => (
                  <th
                    key={col.name}
                    className={`py-2.5 px-3 font-semibold whitespace-nowrap ${
                      col.type === 'numerical' ? 'text-right' : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.name)}
                      className="inline-flex items-center gap-1 hover:text-[#111827] cursor-pointer"
                    >
                      <span>{col.name}</span>
                      <ArrowUpDown className="w-3 h-3 opacity-50" />
                    </button>
                    <div className="text-[10px] font-normal text-[#94A3B8] mt-0.5">
                      {col.type}
                      {col.missingCount > 0 ? ` · ${col.missingCount} null` : ''}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={visibleColumns.length + 2} className="py-10 text-center text-[#64748B]">
                    No records match your current search or issue filter.
                  </td>
                </tr>
              ) : (
                pageRows.map((row) => (
                  <tr key={row._rowIndex} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2 px-3 font-mono tabular-nums text-[#94A3B8]">{row._rowIndex}</td>
                    <td className="py-2 px-3 whitespace-nowrap text-[11px]">
                      {row._isDuplicate ? (
                        <span className="font-medium text-[#E76F51]">Duplicate</span>
                      ) : row._hasMissing ? (
                        <span className="font-medium text-[#E9A23B]">Missing</span>
                      ) : (
                        <span className="text-[#0F766E]">Clean</span>
                      )}
                    </td>
                    {visibleColumns.map((col) => {
                      const val = row[col.name];
                      const isMissing = val === null || val === undefined || String(val).trim() === '';
                      return (
                        <td
                          key={col.name}
                          className={`py-2 px-3 whitespace-nowrap ${
                            col.type === 'numerical' ? 'text-right font-mono tabular-nums' : 'text-left'
                          } ${isMissing ? 'bg-[#FEF2F2] text-[#E76F51] italic' : 'text-[#111827]'}`}
                        >
                          {isMissing
                            ? 'Missing'
                            : typeof val === 'number'
                              ? formatNumber(val, Number.isInteger(val) ? 0 : 2)
                              : String(val)}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
          <div className="font-mono tabular-nums">
            Showing {processedRows.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, processedRows.length)} of {formatNumber(processedRows.length)} filtered rows
          </div>
          <div className="flex items-center gap-3">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-8 px-2 border border-[#E2E8F0] rounded text-xs bg-white text-[#111827]"
            >
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 border border-[#E2E8F0] rounded hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 font-mono tabular-nums text-[#111827]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 border border-[#E2E8F0] rounded hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer"
                aria-label="Next page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Data Dictionary */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5">
        <h2 className="text-sm font-semibold text-[#111827]">Data Dictionary</h2>
        <p className="text-xs text-[#64748B] mt-0.5 mb-4">
          Automatic schema profile for all {dataset.variableCount} variables in the active dataset.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B] text-left">
                <th className="py-2 pr-4 font-semibold">Variable</th>
                <th className="py-2 pr-4 font-semibold">Type</th>
                <th className="py-2 pr-4 font-semibold text-right">Unique</th>
                <th className="py-2 pr-4 font-semibold text-right">Missing</th>
                <th className="py-2 pr-4 font-semibold">Definition</th>
                <th className="py-2 font-semibold">Sample Values</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {dataset.columns.map((col) => (
                <tr key={col.name} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 pr-4 font-semibold text-[#111827] whitespace-nowrap">{col.name}</td>
                  <td className="py-2.5 pr-4 font-mono text-[#0F766E] capitalize">{col.type}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#334155]">
                    {formatNumber(col.uniqueCount)}
                  </td>
                  <td
                    className={`py-2.5 pr-4 text-right font-mono tabular-nums ${
                      col.missingCount > 0 ? 'text-[#E76F51] font-semibold' : 'text-[#64748B]'
                    }`}
                  >
                    {col.missingCount}
                  </td>
                  <td className="py-2.5 pr-4 text-[#334155] max-w-md">{col.description}</td>
                  <td className="py-2.5 text-[#64748B] font-mono text-[11px]">
                    {col.sampleValues.slice(0, 3).join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
