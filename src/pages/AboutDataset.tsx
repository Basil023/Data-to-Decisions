import React from 'react';
import { ExternalLink, Upload, RotateCcw, FileSpreadsheet } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { formatNumber } from '../utils/analytics';

export const AboutDataset: React.FC = () => {
  const { dataset, setUploadModalOpen, resetToDemoDataset } = useDataset();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#64748B]">12. About Dataset &amp; References</p>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight mt-0.5">
            Data Provenance, Architecture &amp; Academic References
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            Transparent documentation of active dataset metadata, calculation formulas, and visualization literature.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setUploadModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#0D635C] whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Official Dataset
          </button>
          <button
            type="button"
            onClick={resetToDemoDataset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Demo Data
          </button>
        </div>
      </div>

      {/* Active Dataset Audit */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
          <FileSpreadsheet className="w-4 h-4 text-[#0F766E]" />
          Currently Loaded Dataset Audit
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md">
            <div className="text-[#64748B]">Dataset Name</div>
            <div className="font-semibold text-[#111827] mt-1">{dataset.name}</div>
          </div>
          <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md">
            <div className="text-[#64748B]">Reporting Date Range</div>
            <div className="font-mono font-semibold text-[#111827] mt-1">
              {dataset.dateRange.start} → {dataset.dateRange.end}
            </div>
          </div>
          <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md">
            <div className="text-[#64748B]">Dimensions</div>
            <div className="font-mono font-semibold text-[#111827] mt-1">
              {formatNumber(dataset.recordCount)} records · {dataset.variableCount} variables
            </div>
          </div>
          <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md">
            <div className="text-[#64748B]">Data Classification</div>
            <div className="font-semibold text-[#0F766E] mt-1">
              {dataset.isDemonstration ? 'Optional Illustrative Demo' : 'User-Uploaded File'}
            </div>
          </div>
        </div>

        <p className="text-xs text-[#475569] leading-relaxed">
          <strong>Source Label:</strong> {dataset.sourceLabel}. All file parsing (SheetJS for <code>.xlsx</code> and Papa Parse for <code>.csv</code>), KPI aggregations, regressions, and chart renderings execute 100% locally in your web browser without external APIs or databases.
        </p>
      </section>

      {/* Official Microsoft Financial Sample Dataset */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#111827]">
            Official Primary Dataset — Microsoft Financial Sample
          </h2>
          <a
            href="https://learn.microsoft.com/en-us/power-bi/create-reports/sample-financial-download"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
          >
            Download from Microsoft Learn
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
        <p className="text-xs text-[#475569] leading-relaxed">
          This laboratory is designed directly around the official Microsoft Power BI Financial Sample Workbook (16 columns: Segment, Country, Product, Discount Band, Units Sold, Manufacturing Price, Sale Price, Gross Sales, Discounts, Sales, COGS, Profit, Date, Month Number, Month Name, Year). When you upload the official <code>Financial Sample.xlsx</code> file, the application automatically normalizes whitespace in column headers, converts Excel serial dates and currency symbols, and recalculates every page dynamically.
        </p>
        <div className="pt-2 border-t border-[#F1F5F9] text-xs text-[#475569]">
          <strong className="text-[#111827]">Core KPI Definitions:</strong> Total Revenue = ∑ Sales · Total Profit = ∑ Profit · Total Cost = ∑ COGS · Total Units Sold = ∑ Units Sold · Profit Margin = (Total Profit / Total Revenue) × 100 (guarded against zero revenue) · Total Discounts = ∑ Discounts.
        </div>
      </section>

      {/* Separately Labelled Teaching Datasets */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#111827]">Separately Labelled Specialized &amp; Teaching Datasets</h2>
        <ul className="space-y-2 text-xs text-[#475569] list-disc pl-5">
          <li>
            <strong>Story A — Laboratory Attendance (Page 09):</strong> 12-week illustrative university laboratory attendance series (92%, 94%, 91%, 90%, 86%, 61%, 48%, 45%, 58%, 72%, 81%, 87%) used strictly to teach the ABT storytelling arc and causal humility.
          </li>
          <li>
            <strong>Specialized 2D Charts (Page 03):</strong> Separate illustrative datasets for OHLC Candlestick prices, BI Rollout Gantt project timeline, and B2B Conversion Funnel stages rather than forcing corporate monthly sales into incompatible chart forms.
          </li>
          <li>
            <strong>Scientific 3D Visualizations (Page 04):</strong> Damped radial wave surface, Lorenz attractor dynamical system trajectory, Delaunay elevation terrain mesh, and rotational 3D vortex vector field.
          </li>
        </ul>
      </section>

      {/* Academic & Industry References */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#111827]">Academic &amp; Visualization Literature References</h2>
        <ol className="space-y-2 text-xs text-[#475569] list-decimal pl-5 leading-relaxed">
          <li>
            Tufte, E. R. (2001). <em>The Visual Display of Quantitative Information</em> (2nd ed.). Graphics Press. (Data-ink ratio, chartjunk, graphical integrity.)
          </li>
          <li>
            Knaflic, C. N. (2015). <em>Storytelling with Data: A Data Visualization Guide for Business Professionals</em>. Wiley. (Preattentive focus, clutter reduction, explanatory narrative.)
          </li>
          <li>
            Few, S. (2013). <em>Information Dashboard Design: Displaying Data for At-a-Glance Monitoring</em> (2nd ed.). Analytics Press.
          </li>
          <li>
            Munzner, T. (2014). <em>Visualization Analysis and Design</em>. CRC Press. (Marks, channels, perceptual accuracy ranking, and critique of unjustified 3D.)
          </li>
          <li>
            Cairo, A. (2019). <em>How Charts Lie: Getting Smarter about Visual Information</em>. W. W. Norton &amp; Company.
          </li>
          <li>
            Olson, R. (2015). <em>Houston, We Have a Narrative: Why Science Needs Story</em>. University of Chicago Press. (ABT — And, But, Therefore framework.)
          </li>
          <li>
            Microsoft Learn Documentation — Power BI Financial Sample Workbook:{' '}
            <a
              href="https://learn.microsoft.com/en-us/power-bi/create-reports/sample-financial-download"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#2563EB] hover:underline"
            >
              https://learn.microsoft.com/en-us/power-bi/create-reports/sample-financial-download
            </a>
          </li>
        </ol>
      </section>
    </div>
  );
};
