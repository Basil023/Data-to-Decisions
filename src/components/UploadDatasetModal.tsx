import React, { useRef, useState } from 'react';
import { Upload, X, FileSpreadsheet, RotateCcw, AlertCircle, CheckCircle2, ExternalLink } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';

export const UploadDatasetModal: React.FC = () => {
  const { isUploadModalOpen, setUploadModalOpen, uploadFile, resetToDemoDataset, dataset } = useDataset();
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<{ type: 'idle' | 'loading' | 'error' | 'success'; message?: string }>({
    type: 'idle',
  });
  const inputRef = useRef<HTMLInputElement | null>(null);

  if (!isUploadModalOpen) return null;

  const processFile = async (file: File) => {
    setStatus({ type: 'loading', message: `Parsing ${file.name}...` });
    const res = await uploadFile(file);
    if (res.ok) {
      setStatus({ type: 'success', message: `Loaded "${file.name}" successfully. All KPIs and charts updated.` });
      setTimeout(() => {
        setUploadModalOpen(false);
        setStatus({ type: 'idle' });
      }, 900);
    } else {
      setStatus({ type: 'error', message: res.error ?? 'Failed to parse file.' });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4"
      onClick={() => setUploadModalOpen(false)}
    >
      <div
        className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">Upload Financial Dataset</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Process Excel (.xlsx) or CSV (.csv) files locally in your browser — no external uploads.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setUploadModalOpen(false)}
            aria-label="Close upload dialog"
            className="p-1.5 text-[#64748B] hover:text-[#111827] hover:bg-[#F1F5F9] rounded transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Drag and drop zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-[#0F766E] bg-[#F0FDFA]'
                : 'border-[#CBD5E1] hover:border-[#0F766E] hover:bg-[#F8FAFC]'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="w-8 h-8 text-[#0F766E] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[#111827]">
              Drag and drop your Excel (.xlsx) or CSV (.csv) file here
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              or click to browse from your computer
            </p>
          </div>

          {status.type === 'error' && (
            <div className="flex items-start gap-2.5 p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{status.message}</span>
            </div>
          )}

          {status.type === 'success' && (
            <div className="flex items-start gap-2.5 p-3 bg-[#F0FDF4] border border-[#BBF7D0] rounded-md text-xs text-[#166534]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{status.message}</span>
            </div>
          )}

          {status.type === 'loading' && (
            <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md text-xs text-[#475569]">
              {status.message}
            </div>
          )}

          {/* Official dataset reference */}
          <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
                <FileSpreadsheet className="w-4 h-4 text-[#0F766E]" />
                Official Primary Dataset: Microsoft Financial Sample
              </div>
              <a
                href="https://learn.microsoft.com/en-us/power-bi/create-reports/sample-financial-download"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap shrink-0"
              >
                Microsoft Learn
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Expected columns: Segment, Country, Product, Discount Band, Units Sold, Manufacturing Price, Sale Price, Gross Sales, Discounts, Sales, COGS, Profit, Date, Month Number, Month Name, Year. Extra leading/trailing spaces in headers are automatically normalized.
            </p>
          </div>

          {/* Current state & Reset */}
          <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0] text-xs">
            <div className="text-[#64748B]">
              Active: <span className="font-medium text-[#111827]">{dataset.name}</span> ({dataset.recordCount} rows)
            </div>
            <button
              type="button"
              onClick={() => {
                resetToDemoDataset();
                setStatus({ type: 'success', message: 'Restored Optional Demonstration Dataset (700 illustrative records).' });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-[#111827] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset to Demo Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
