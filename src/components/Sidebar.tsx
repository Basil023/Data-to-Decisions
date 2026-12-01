import React from 'react';
import {
  LayoutDashboard,
  Table2,
  BarChart3,
  Box,
  SlidersHorizontal,
  Sigma,
  Compass,
  Scale,
  BookOpenText,
  Lightbulb,
  Wrench,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  Presentation,
  Upload,
} from 'lucide-react';
import type { PageId } from '../types/data';
import { useDataset } from '../context/DatasetContext';

export interface NavItem {
  id: PageId;
  num: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'executive-overview', num: '01', label: 'Executive Overview', icon: LayoutDashboard },
  { id: 'raw-data', num: '02', label: 'Raw Data Explorer', icon: Table2 },
  { id: 'lab-2d', num: '03', label: '2D Visualization Lab', icon: BarChart3 },
  { id: 'lab-3d', num: '04', label: '3D Visualization Lab', icon: Box },
  { id: 'interactive-lab', num: '05', label: 'Interactive Lab', icon: SlidersHorizontal },
  { id: 'statistical-analysis', num: '06', label: 'Statistical Analysis', icon: Sigma },
  { id: 'chart-selection', num: '07', label: 'Chart Selection Guide', icon: Compass },
  { id: 'visualization-ethics', num: '08', label: 'Visualization Ethics', icon: Scale },
  { id: 'data-storytelling', num: '09', label: 'Data Storytelling', icon: BookOpenText },
  { id: 'business-recommendations', num: '10', label: 'Business Recommendations', icon: Lightbulb },
  { id: 'build-dashboard', num: '11', label: 'Build Your Dashboard', icon: Wrench },
  { id: 'about-dataset', num: '12', label: 'About Dataset & Refs', icon: Info },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { activePage, setActivePage, setPresentationMode, setUploadModalOpen, dataset } = useDataset();

  const handleSelect = (id: PageId) => {
    setActivePage(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E8F0]">
      {/* Brand header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-[#E2E8F0] shrink-0">
        {!collapsed && (
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#111827] tracking-tight truncate">Data to Decisions</div>
            <div className="text-[11px] text-[#64748B] truncate">BI &amp; Visualization Lab</div>
          </div>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex p-1.5 text-[#64748B] hover:text-[#111827] hover:bg-[#F1F5F9] rounded transition-colors cursor-pointer"
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5" aria-label="Primary lab navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              title={collapsed ? `${item.num}. ${item.label}` : undefined}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#0F766E] text-white'
                  : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#111827]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`} />
              {!collapsed && (
                <span className="truncate">
                  <span className={`font-mono mr-1.5 ${isActive ? 'text-white/80' : 'text-[#94A3B8]'}`}>
                    {item.num}
                  </span>
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom workspace actions */}
      <div className="p-3 border-t border-[#E2E8F0] space-y-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setPresentationMode(true);
            onCloseMobile();
          }}
          title="Launch Classroom Presentation Mode"
          className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-semibold bg-[#111827] text-white hover:bg-[#1E293B] transition-colors whitespace-nowrap cursor-pointer ${
            collapsed ? 'px-2' : ''
          }`}
        >
          <Presentation className="w-3.5 h-3.5 shrink-0" />
          {!collapsed && <span>Presentation Mode</span>}
        </button>

        <button
          type="button"
          onClick={() => {
            setUploadModalOpen(true);
            onCloseMobile();
          }}
          title="Upload Excel or CSV Dataset"
          className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium border border-[#E2E8F0] text-[#111827] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer ${
            collapsed ? 'px-2' : ''
          }`}
        >
          <Upload className="w-3.5 h-3.5 shrink-0 text-[#0F766E]" />
          {!collapsed && <span>Upload Dataset</span>}
        </button>

        {!collapsed && (
          <div className="pt-1 text-[11px] text-[#64748B] leading-snug">
            <div className="truncate font-medium text-[#334155]">
              {dataset.isDemonstration ? 'Optional Demo Dataset' : dataset.name}
            </div>
            <div className="font-mono tabular-nums">
              {dataset.recordCount} rows · {dataset.variableCount} cols
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-150 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0F172A]/50" onClick={onCloseMobile} />
          <div className="relative z-10 w-64 max-w-[82vw] h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
