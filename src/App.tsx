import React, { useState } from 'react';
import { Menu, Presentation, Upload } from 'lucide-react';
import { DatasetProvider, useDataset } from './context/DatasetContext';
import { NAV_ITEMS, Sidebar } from './components/Sidebar';
import { UploadDatasetModal } from './components/UploadDatasetModal';
import { PresentationMode } from './components/PresentationMode';
import { ExecutiveOverview } from './pages/ExecutiveOverview';
import { RawDataExplorer } from './pages/RawDataExplorer';
import { VisualizationLab2D } from './pages/VisualizationLab2D';
import { VisualizationLab3D } from './pages/VisualizationLab3D';
import { InteractiveLab } from './pages/InteractiveLab';
import { StatisticalAnalysis } from './pages/StatisticalAnalysis';
import { ChartSelectionGuide } from './pages/ChartSelectionGuide';
import { VisualizationEthics } from './pages/VisualizationEthics';
import { DataStorytelling } from './pages/DataStorytelling';
import { BusinessRecommendations } from './pages/BusinessRecommendations';
import { DashboardBuilder } from './pages/DashboardBuilder';
import { AboutDataset } from './pages/AboutDataset';

const WorkspaceShell: React.FC = () => {
  const { activePage, setUploadModalOpen, setPresentationMode } = useDataset();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((item) => item.id === activePage) ?? NAV_ITEMS[0];

  const renderPage = () => {
    switch (activePage) {
      case 'executive-overview':
        return <ExecutiveOverview />;
      case 'raw-data':
        return <RawDataExplorer />;
      case 'lab-2d':
        return <VisualizationLab2D />;
      case 'lab-3d':
        return <VisualizationLab3D />;
      case 'interactive-lab':
        return <InteractiveLab />;
      case 'statistical-analysis':
        return <StatisticalAnalysis />;
      case 'chart-selection':
        return <ChartSelectionGuide />;
      case 'visualization-ethics':
        return <VisualizationEthics />;
      case 'data-storytelling':
        return <DataStorytelling />;
      case 'business-recommendations':
        return <BusinessRecommendations />;
      case 'build-dashboard':
        return <DashboardBuilder />;
      case 'about-dataset':
        return <AboutDataset />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] text-[#111827]">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Top Bar following SaaS Dashboard Contract */}
        <header className="h-14 px-4 lg:px-6 bg-white border-b border-[#E2E8F0] flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 text-[#475569] hover:text-[#111827] hover:bg-[#F1F5F9] rounded cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs min-w-0">
              <span className="font-semibold text-[#111827] whitespace-nowrap">Data to Decisions</span>
              <span className="text-[#CBD5E1]" aria-hidden="true">/</span>
              <span className="text-[#64748B] truncate">
                {activeNav.num}. {activeNav.label}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111827] bg-white border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#0F766E]" />
              Upload Dataset
            </button>
            <button
              type="button"
              onClick={() => setPresentationMode(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#0D635C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5" />
              Presentation Mode
            </button>
          </div>
        </header>

        {/* Main Analytical Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {renderPage()}
        </main>

        {/* Quiet Academic Footer */}
        <footer className="px-6 py-4 border-t border-[#E2E8F0] bg-white text-[11px] text-[#64748B] flex flex-wrap items-center justify-between gap-2">
          <span>Data to Decisions · Interactive Business Intelligence &amp; Data Visualization Lab</span>
          <span>Visualize. Analyse. Communicate. Decide.</span>
        </footer>
      </div>

      <UploadDatasetModal />
      <PresentationMode />
    </div>
  );
};

export default function App() {
  return (
    <DatasetProvider>
      <WorkspaceShell />
    </DatasetProvider>
  );
}
