import React, { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js';
import { RotateCcw } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { PlotlyChart } from '../components/PlotlyChart';
import { formatCurrency, formatNumber } from '../utils/analytics';
import {
  generateLorenzTrajectory,
  generateSurfaceGrid,
  generateTriangulatedTerrain,
  generateVectorField,
} from '../data/specializedDatasets';

type Viz3DType =
  | 'scatter3d'
  | 'surface'
  | 'wireframe'
  | 'bar3d'
  | 'trajectory'
  | 'contour3d'
  | 'triangulated'
  | 'vectorfield';

interface Viz3DSpec {
  id: Viz3DType;
  label: string;
  sourceNote: string;
  isBusinessData: boolean;
  description: string;
}

const VIZ_3D_LIST: Viz3DSpec[] = [
  {
    id: 'scatter3d',
    label: '1. 3D Scatter Plot',
    sourceNote: 'Primary Financial Dataset',
    isBusinessData: true,
    description:
      'Explores 3 continuous financial dimensions simultaneously (X: Sales, Y: Discounts, Z: Profit) with marker size encoding Units Sold and color encoding Product or Segment.',
  },
  {
    id: 'surface',
    label: '2. 3D Surface Plot',
    sourceNote: 'Mathematical Demonstration Dataset — Damped Wave Surface z = sin(r)/(0.35r + 0.6)',
    isBusinessData: false,
    description:
      'Continuous bivariate function z = f(x, y) rendered as a smooth shaded surface for optimization landscapes, response surfaces, and engineering simulations.',
  },
  {
    id: 'wireframe',
    label: '3. 3D Wireframe Plot',
    sourceNote: 'Mathematical Demonstration Dataset — Parametric Mesh Grid',
    isBusinessData: false,
    description:
      'Structural wireframe grid exposing underlying curvature and hidden backside topology without opaque surface occlusion.',
  },
  {
    id: 'bar3d',
    label: '4. 3D Bar Chart',
    sourceNote: 'Primary Financial Dataset — Country × Segment Net Revenue',
    isBusinessData: true,
    description:
      'Three-dimensional prism bars comparing Country × Segment revenue. Included to demonstrate both construction and why 2D grouped bars or heatmaps are usually easier to read accurately.',
  },
  {
    id: 'trajectory',
    label: '5. 3D Trajectory Plot',
    sourceNote: 'Scientific Demonstration Dataset — Lorenz Attractor Dynamical System',
    isBusinessData: false,
    description:
      'Parametric spatial path tracking state evolution (x(t), y(t), z(t)) through phase space — standard in physics, robotics, and aerospace kinematics.',
  },
  {
    id: 'contour3d',
    label: '6. 3D Contour Plot',
    sourceNote: 'Mathematical Demonstration Dataset — Surface with Projected Z-Contours',
    isBusinessData: false,
    description:
      'Combines a 3D surface elevation model with projected 2D iso-contour rings on the base plane to aid quantitative reading.',
  },
  {
    id: 'triangulated',
    label: '7. 3D Triangulated Surface',
    sourceNote: 'Scientific Demonstration Dataset — Delaunay Mesh3d Elevation Terrain',
    isBusinessData: false,
    description:
      'Triangulated polygon mesh (Mesh3d) constructed from scattered 3D coordinates — widely used in LiDAR terrain modeling and finite-element engineering.',
  },
  {
    id: 'vectorfield',
    label: '8. 3D Vector Field',
    sourceNote: 'Scientific Demonstration Dataset — Rotational Vortex Velocity Field (u, v, w)',
    isBusinessData: false,
    description:
      'Oriented 3D cones depicting both direction and magnitude of a spatial vector field — used in fluid dynamics, aerodynamics, and electromagnetism.',
  },
];

const CAMERA_PRESETS = {
  isometric: { eye: { x: 1.55, y: 1.55, z: 1.15 } },
  top: { eye: { x: 0.01, y: 0.01, z: 2.4 } },
  front: { eye: { x: 0.01, y: 2.3, z: 0.35 } },
  side: { eye: { x: 2.3, y: 0.01, z: 0.35 } },
};

const PALETTE = ['#0F766E', '#2563EB', '#E9A23B', '#E76F51', '#475569', '#0D9488'];

function make3DBarMesh(
  cx: number,
  cy: number,
  height: number,
  dx: number,
  dy: number,
  color: string,
  name: string,
  hoverText: string
): Data {
  const x0 = cx - dx / 2;
  const x1 = cx + dx / 2;
  const y0 = cy - dy / 2;
  const y1 = cy + dy / 2;
  const z0 = 0;
  const z1 = Math.max(height, 0);

  return {
    type: 'mesh3d',
    name,
    x: [x0, x1, x1, x0, x0, x1, x1, x0],
    y: [y0, y0, y1, y1, y0, y0, y1, y1],
    z: [z0, z0, z0, z0, z1, z1, z1, z1],
    i: [7, 0, 0, 0, 4, 4, 6, 6, 4, 0, 3, 2],
    j: [3, 4, 1, 2, 5, 6, 5, 2, 0, 1, 6, 3],
    k: [0, 7, 2, 3, 6, 7, 1, 1, 5, 5, 7, 6],
    color,
    opacity: 0.92,
    flatshading: true,
    showlegend: false,
    text: Array(8).fill(hoverText),
    hovertemplate: '%{text}<extra></extra>',
  } as unknown as Data;
}

export const VisualizationLab3D: React.FC = () => {
  const { dataset, filteredRecords } = useDataset();
  const [activeViz, setActiveViz] = useState<Viz3DType>('scatter3d');
  const [xAxisVar, setXAxisVar] = useState<string>('Sales');
  const [yAxisVar, setYAxisVar] = useState<string>('Discounts');
  const [zAxisVar, setZAxisVar] = useState<string>('Profit');
  const [colorBy, setColorBy] = useState<'Product' | 'Segment'>('Product');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [cameraKey, setCameraKey] = useState<keyof typeof CAMERA_PRESETS>('isometric');
  const [cameraRev, setCameraRev] = useState(0);

  const numericVars = useMemo(
    () =>
      dataset.columns
        .filter((c) => c.type === 'numerical' && c.name !== 'Year' && c.name !== 'Month Number')
        .map((c) => c.name),
    [dataset.columns]
  );

  const baseRecords = filteredRecords.length > 0 ? filteredRecords : dataset.records;

  const filterCategories = useMemo(() => {
    return Array.from(new Set(baseRecords.map((r) => String(r[colorBy] ?? 'Unknown')))).sort();
  }, [baseRecords, colorBy]);

  const scatterRecords = useMemo(() => {
    if (categoryFilter === 'All') return baseRecords;
    return baseRecords.filter((r) => String(r[colorBy] ?? 'Unknown') === categoryFilter);
  }, [baseRecords, colorBy, categoryFilter]);

  const activeSpec = VIZ_3D_LIST.find((v) => v.id === activeViz) ?? VIZ_3D_LIST[0];

  const { plotData, plotLayout } = useMemo<{ plotData: Data[]; plotLayout: Partial<Layout> }>(() => {
    const cam = CAMERA_PRESETS[cameraKey];
    const sceneCommon = {
      camera: cam,
      xaxis: { gridcolor: '#CBD5E1', backgroundcolor: '#F8FAFC', showbackground: true },
      yaxis: { gridcolor: '#CBD5E1', backgroundcolor: '#F8FAFC', showbackground: true },
      zaxis: { gridcolor: '#CBD5E1', backgroundcolor: '#F1F5F9', showbackground: true },
    };

    switch (activeViz) {
      case 'scatter3d': {
        const groups = Array.from(new Set(scatterRecords.map((r) => String(r[colorBy] ?? 'Unknown')))).sort();
        const maxUnits = Math.max(...scatterRecords.map((r) => r['Units Sold'] ?? 1), 1);

        const traces: Data[] = groups.map((g, idx) => {
          const rows = scatterRecords.filter((r) => String(r[colorBy] ?? 'Unknown') === g);
          return {
            type: 'scatter3d',
            mode: 'markers',
            name: g,
            x: rows.map((r) => (typeof r[xAxisVar] === 'number' ? (r[xAxisVar] as number) : 0)),
            y: rows.map((r) => (typeof r[yAxisVar] === 'number' ? (r[yAxisVar] as number) : 0)),
            z: rows.map((r) => (typeof r[zAxisVar] === 'number' ? (r[zAxisVar] as number) : 0)),
            text: rows.map(
              (r) =>
                `<b>${r.Country} · ${r.Product}</b><br>Segment: ${r.Segment}<br>Sales: ${formatCurrency(
                  r.Sales ?? 0
                )}<br>Discounts: ${formatCurrency(r.Discounts ?? 0)}<br>Profit: ${formatCurrency(
                  r.Profit ?? 0
                )}<br>Units Sold: ${formatNumber(r['Units Sold'] ?? 0)}`
            ),
            hovertemplate: '%{text}<extra></extra>',
            marker: {
              size: rows.map((r) => 4 + ((r['Units Sold'] ?? 0) / maxUnits) * 14),
              color: PALETTE[idx % PALETTE.length],
              opacity: 0.82,
              line: { width: 0.5, color: '#FFFFFF' },
            },
          };
        });

        return {
          plotData: traces,
          plotLayout: {
            margin: { l: 0, r: 0, t: 10, b: 0 },
            legend: { orientation: 'h', y: 1.02 },
            uirevision: `cam-${cameraKey}-${cameraRev}`,
            scene: {
              ...sceneCommon,
              xaxis: { ...sceneCommon.xaxis, title: { text: xAxisVar } },
              yaxis: { ...sceneCommon.yaxis, title: { text: yAxisVar } },
              zaxis: { ...sceneCommon.zaxis, title: { text: zAxisVar } },
            },
          },
        };
      }

      case 'surface': {
        const grid = generateSurfaceGrid(32);
        return {
          plotData: [
            {
              type: 'surface',
              x: grid.x,
              y: grid.y,
              z: grid.z,
              colorscale: 'Teal',
              colorbar: { title: { text: 'z' }, thickness: 14 },
            } as Data,
          ],
          plotLayout: {
            margin: { l: 0, r: 0, t: 10, b: 0 },
            uirevision: `cam-${cameraKey}-${cameraRev}`,
            scene: {
              ...sceneCommon,
              xaxis: { ...sceneCommon.xaxis, title: { text: 'X Coordinate' } },
              yaxis: { ...sceneCommon.yaxis, title: { text: 'Y Coordinate' } },
              zaxis: { ...sceneCommon.zaxis, title: { text: 'z = f(x, y)' } },
            },
          },
        };
      }

      case 'wireframe': {
        const grid = generateSurfaceGrid(16);
        const traces: Data[] = [];
        for (let j = 0; j < grid.y.length; j++) {
          traces.push({
            type: 'scatter3d',
            mode: 'lines',
            x: grid.x,
            y: grid.x.map(() => grid.y[j]),
            z: grid.z[j],
            line: { color: '#0F766E', width: 2 },
            showlegend: false,
            hoverinfo: 'skip',
          });
        }
        for (let i = 0; i < grid.x.length; i++) {
          traces.push({
            type: 'scatter3d',
            mode: 'lines',
            x: grid.y.map(() => grid.x[i]),
            y: grid.y,
            z: grid.y.map((_, j) => grid.z[j][i]),
            line: { color: '#2563EB', width: 2 },
            showlegend: false,
            hoverinfo: 'skip',
          });
        }
        return {
          plotData: traces,
          plotLayout: {
            margin: { l: 0, r: 0, t: 10, b: 0 },
            uirevision: `cam-${cameraKey}-${cameraRev}`,
            scene: {
              ...sceneCommon,
              xaxis: { ...sceneCommon.xaxis, title: { text: 'X Grid' } },
              yaxis: { ...sceneCommon.yaxis, title: { text: 'Y Grid' } },
              zaxis: { ...sceneCommon.zaxis, title: { text: 'Elevation Z' } },
            },
          },
        };
      }

      case 'bar3d': {
        const countries = Array.from(new Set(baseRecords.map((r) => r.Country))).sort().slice(0, 5);
        const segments = Array.from(new Set(baseRecords.map((r) => r.Segment))).sort().slice(0, 5);
        const meshes: Data[] = [];
        countries.forEach((c, ci) => {
          segments.forEach((s, si) => {
            const sumSales = baseRecords
              .filter((r) => r.Country === c && r.Segment === s)
              .reduce((acc, r) => acc + (r.Sales ?? 0), 0);
            meshes.push(
              make3DBarMesh(
                ci,
                si,
                sumSales / 1_000_000,
                0.55,
                0.55,
                PALETTE[si % PALETTE.length],
                `${c} - ${s}`,
                `${c} · ${s}<br>Revenue: ${formatCurrency(sumSales)}`
              )
            );
          });
        });

        return {
          plotData: meshes,
          plotLayout: {
            margin: { l: 0, r: 0, t: 10, b: 0 },
            uirevision: `cam-${cameraKey}-${cameraRev}`,
            scene: {
              ...sceneCommon,
              xaxis: {
                ...sceneCommon.xaxis,
                title: { text: 'Country' },
                tickvals: countries.map((_, i) => i),
                ticktext: countries.map((c) => (c.length > 10 ? `${c.slice(0, 9)}…` : c)),
              },
              yaxis: {
                ...sceneCommon.yaxis,
                title: { text: 'Segment' },
                tickvals: segments.map((_, i) => i),
                ticktext: segments.map((s) => (s.length > 10 ? `${s.slice(0, 9)}…` : s)),
              },
              zaxis: { ...sceneCommon.zaxis, title: { text: 'Sales ($M)' } },
            },
          },
        };
      }

      case 'trajectory': {
        const lorenz = generateLorenzTrajectory(950);
        return {
          plotData: [
            {
              type: 'scatter3d',
              mode: 'lines',
              x: lorenz.x,
              y: lorenz.y,
              z: lorenz.z,
              line: {
                width: 3,
                color: lorenz.t,
                colorscale: 'Viridis',
              },
              name: 'Lorenz State Trajectory',
            },
          ],
          plotLayout: {
            margin: { l: 0, r: 0, t: 10, b: 0 },
            uirevision: `cam-${cameraKey}-${cameraRev}`,
            scene: {
              ...sceneCommon,
              xaxis: { ...sceneCommon.xaxis, title: { text: 'State X(t)' } },
              yaxis: { ...sceneCommon.yaxis, title: { text: 'State Y(t)' } },
              zaxis: { ...sceneCommon.zaxis, title: { text: 'State Z(t)' } },
            },
          },
        };
      }

      case 'contour3d': {
        const grid = generateSurfaceGrid(30);
        return {
          plotData: [
            {
              type: 'surface',
              x: grid.x,
              y: grid.y,
              z: grid.z,
              colorscale: 'YlGnBu',
              contours: {
                z: {
                  show: true,
                  usecolormap: true,
                  highlightcolor: '#E76F51',
                  project: { z: true },
                },
              },
            } as Data,
          ],
          plotLayout: {
            margin: { l: 0, r: 0, t: 10, b: 0 },
            uirevision: `cam-${cameraKey}-${cameraRev}`,
            scene: {
              ...sceneCommon,
              xaxis: { ...sceneCommon.xaxis, title: { text: 'X' } },
              yaxis: { ...sceneCommon.yaxis, title: { text: 'Y' } },
              zaxis: { ...sceneCommon.zaxis, title: { text: 'Z (with projected contours)' } },
            },
          },
        };
      }

      case 'triangulated': {
        const terrain = generateTriangulatedTerrain(18);
        return {
          plotData: [
            {
              type: 'mesh3d',
              x: terrain.x,
              y: terrain.y,
              z: terrain.z,
              intensity: terrain.z,
              colorscale: 'Teal',
              opacity: 0.9,
              alphahull: 0,
            } as Data,
          ],
          plotLayout: {
            margin: { l: 0, r: 0, t: 10, b: 0 },
            uirevision: `cam-${cameraKey}-${cameraRev}`,
            scene: {
              ...sceneCommon,
              xaxis: { ...sceneCommon.xaxis, title: { text: 'East-West (km)' } },
              yaxis: { ...sceneCommon.yaxis, title: { text: 'North-South (km)' } },
              zaxis: { ...sceneCommon.zaxis, title: { text: 'Elevation (km)' } },
            },
          },
        };
      }

      case 'vectorfield': {
        const vf = generateVectorField();
        return {
          plotData: [
            {
              type: 'cone',
              x: vf.x,
              y: vf.y,
              z: vf.z,
              u: vf.u,
              v: vf.v,
              w: vf.w,
              colorscale: 'Teal',
              sizemode: 'absolute',
              sizeref: 0.45,
              anchor: 'tail',
            } as Data,
          ],
          plotLayout: {
            margin: { l: 0, r: 0, t: 10, b: 0 },
            uirevision: `cam-${cameraKey}-${cameraRev}`,
            scene: {
              ...sceneCommon,
              xaxis: { ...sceneCommon.xaxis, title: { text: 'X' } },
              yaxis: { ...sceneCommon.yaxis, title: { text: 'Y' } },
              zaxis: { ...sceneCommon.zaxis, title: { text: 'Z' } },
            },
          },
        };
      }
    }
  }, [activeViz, scatterRecords, baseRecords, xAxisVar, yAxisVar, zAxisVar, colorBy, cameraKey, cameraRev]);

  // 2D vs 3D side-by-side comparison traces
  const comparison2D = useMemo<Data[]>(() => {
    const groups = Array.from(new Set(baseRecords.map((r) => r.Segment))).slice(0, 5);
    return groups.map((seg, idx) => {
      const sub = baseRecords.filter((r) => r.Segment === seg);
      return {
        type: 'scatter',
        mode: 'markers',
        name: seg,
        x: sub.map((r) => r.Sales ?? 0),
        y: sub.map((r) => r.Profit ?? 0),
        marker: { color: PALETTE[idx % PALETTE.length], size: 7, opacity: 0.78 },
      };
    });
  }, [baseRecords]);

  const comparison3D = useMemo<Data[]>(() => {
    const groups = Array.from(new Set(baseRecords.map((r) => r.Segment))).slice(0, 5);
    return groups.map((seg, idx) => {
      const sub = baseRecords.filter((r) => r.Segment === seg);
      return {
        type: 'scatter3d',
        mode: 'markers',
        name: seg,
        x: sub.map((r) => r.Sales ?? 0),
        y: sub.map((r) => r.Discounts ?? 0),
        z: sub.map((r) => r.Profit ?? 0),
        marker: { color: PALETTE[idx % PALETTE.length], size: 4.5, opacity: 0.78 },
      };
    });
  }, [baseRecords]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#64748B]">04. 3D Visualization Lab</p>
        <h1 className="text-2xl font-bold text-[#111827] tracking-tight mt-0.5">
          Interactive Three-Dimensional Visualization Studio
        </h1>
        <p className="text-xs text-[#64748B] mt-1">
          Drag to rotate, scroll to zoom, right-drag to pan, and inspect when 3D adds analytical insight versus when 2D is superior.
        </p>
      </div>

      {/* 8 Visualization Selector Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {VIZ_3D_LIST.map((viz) => (
          <button
            key={viz.id}
            type="button"
            onClick={() => setActiveViz(viz.id)}
            className={`px-3 py-2.5 text-left text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
              activeViz === viz.id
                ? 'bg-[#0F766E] text-white border-[#0F766E]'
                : 'bg-white text-[#334155] border-[#E2E8F0] hover:bg-[#F8FAFC]'
            }`}
          >
            {viz.label}
          </button>
        ))}
      </div>

      {/* Controls Bar */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#64748B] mr-1">Camera Angle:</span>
            {(['isometric', 'top', 'front', 'side'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setCameraKey(preset);
                  setCameraRev((r) => r + 1);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded border capitalize cursor-pointer ${
                  cameraKey === preset
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#334155] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                }`}
              >
                {preset}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setCameraKey('isometric');
                setCameraRev((r) => r + 1);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#111827] border border-[#E2E8F0] rounded hover:bg-[#F8FAFC] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Camera
            </button>
          </div>

          <div className="text-xs text-[#64748B]">
            Source: <span className="font-medium text-[#111827]">{activeSpec.sourceNote}</span>
          </div>
        </div>

        {activeViz === 'scatter3d' && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-[#E2E8F0]">
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">X-Axis</label>
              <select
                value={xAxisVar}
                onChange={(e) => setXAxisVar(e.target.value)}
                className="w-full h-9 px-2 text-xs border border-[#E2E8F0] rounded-md bg-white"
              >
                {numericVars.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">Y-Axis</label>
              <select
                value={yAxisVar}
                onChange={(e) => setYAxisVar(e.target.value)}
                className="w-full h-9 px-2 text-xs border border-[#E2E8F0] rounded-md bg-white"
              >
                {numericVars.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">Z-Axis</label>
              <select
                value={zAxisVar}
                onChange={(e) => setZAxisVar(e.target.value)}
                className="w-full h-9 px-2 text-xs border border-[#E2E8F0] rounded-md bg-white"
              >
                {numericVars.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">Color Encoding</label>
              <select
                value={colorBy}
                onChange={(e) => {
                  setColorBy(e.target.value as 'Product' | 'Segment');
                  setCategoryFilter('All');
                }}
                className="w-full h-9 px-2 text-xs border border-[#E2E8F0] rounded-md bg-white"
              >
                <option value="Product">Product</option>
                <option value="Segment">Segment</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">Filter {colorBy}</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full h-9 px-2 text-xs border border-[#E2E8F0] rounded-md bg-white"
              >
                <option value="All">All ({filterCategories.length})</option>
                {filterCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </section>

      {/* Main 3D WebGL Canvas */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5">
        <PlotlyChart
          title={activeSpec.label}
          subtitle={activeSpec.description}
          showControls
          exportFilename={`3d-lab-${activeSpec.id}`}
          height={470}
          data={plotData}
          layout={plotLayout}
        />
      </section>

      {/* Side-by-Side 2D vs 3D Comparison */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#111827]">2D versus 3D Scatter Plot Comparison</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Direct side-by-side evaluation using the same underlying financial records.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
            <PlotlyChart
              title="2D Scatter Plot: Sales vs. Profit"
              subtitle="Exact orthogonal axes — zero perspective distortion or depth occlusion"
              showControls
              exportFilename="comparison-2d-scatter"
              height={340}
              data={comparison2D}
              layout={{
                xaxis: { title: { text: 'Sales ($)' }, gridcolor: '#E2E8F0' },
                yaxis: { title: { text: 'Profit ($)' }, gridcolor: '#E2E8F0' },
                legend: { orientation: 'h', y: 1.14 },
              }}
            />
          </div>
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
            <PlotlyChart
              title="3D Scatter Plot: Sales × Discounts × Profit"
              subtitle="Adds Discounts as a third spatial axis, but requires interactive rotation to resolve depth"
              showControls
              exportFilename="comparison-3d-scatter"
              height={340}
              data={comparison3D}
              layout={{
                margin: { l: 0, r: 0, t: 10, b: 0 },
                legend: { orientation: 'h', y: 1.04 },
                scene: {
                  xaxis: { title: { text: 'Sales' } },
                  yaxis: { title: { text: 'Discounts' } },
                  zaxis: { title: { text: 'Profit' } },
                },
              }}
            />
          </div>
        </div>

        {/* Academic Critique Card */}
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
          <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#991B1B]">
            <strong>Visualization Principle:</strong> Decorative 3D charts (such as 3D pie charts or 3D bar charts for 2D data) should <strong>never</strong> be used when a simpler 2D chart communicates the information more accurately. Reserve 3D strictly for genuine spatial, geometric, or interactive three-variable exploratory tasks.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            <div>
              <h3 className="font-semibold text-[#111827]">Additional Dimensions &amp; Spatial Relationships</h3>
              <p className="text-[#475569] mt-1 leading-relaxed">
                3D encodes a third continuous axis directly in space, letting analysts rotate point clouds to discover clusters, ridges, or response surfaces invisible in a single 2D projection.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#111827]">Perspective Distortion &amp; Occlusion</h3>
              <p className="text-[#475569] mt-1 leading-relaxed">
                Foreshortening makes nearer bars or markers appear larger than distant ones of equal value, and foreground elements physically hide background observations (occlusion).
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#111827]">Reading Difficulty &amp; Appropriate Applications</h3>
              <p className="text-[#475569] mt-1 leading-relaxed">
                Reading exact coordinates off a static 3D screenshot is error-prone. Use 3D interactively for engineering CAD, topography, molecular structures, fluid vector fields, and exploratory multivariate clusters.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
