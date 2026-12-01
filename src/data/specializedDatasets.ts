/**
 * Separately labelled illustrative and scientific datasets for specialized charts,
 * storytelling Story A, and 3D mathematical visualizations.
 * Never mixed with or presented as actual company financial records.
 */

export interface AttendancePoint {
  week: number;
  label: string;
  attendance: number;
  stage: 'setup' | 'conflict' | 'resolution';
  note?: string;
}

// Story A — Illustrative Laboratory Attendance dataset (supplied classroom values)
export const LAB_ATTENDANCE_DATA: AttendancePoint[] = [
  { week: 1, label: 'Week 1', attendance: 92, stage: 'setup', note: 'Semester opens with strong participation' },
  { week: 2, label: 'Week 2', attendance: 94, stage: 'setup', note: 'Peak early engagement (94%)' },
  { week: 3, label: 'Week 3', attendance: 91, stage: 'setup' },
  { week: 4, label: 'Week 4', attendance: 90, stage: 'setup', note: 'Sustained attendance above 90%' },
  { week: 5, label: 'Week 5', attendance: 86, stage: 'conflict', note: 'Advanced assignment difficulty rises' },
  { week: 6, label: 'Week 6', attendance: 61, stage: 'conflict', note: 'Sharp drop begins (-25 percentage points)' },
  { week: 7, label: 'Week 7', attendance: 48, stage: 'conflict' },
  { week: 8, label: 'Week 8', attendance: 45, stage: 'conflict', note: 'Lowest attendance (45%) — intervention introduced' },
  { week: 9, label: 'Week 9', attendance: 58, stage: 'resolution', note: 'Pair programming introduced (+13 pts)' },
  { week: 10, label: 'Week 10', attendance: 72, stage: 'resolution' },
  { week: 11, label: 'Week 11', attendance: 81, stage: 'resolution' },
  { week: 12, label: 'Week 12', attendance: 87, stage: 'resolution', note: 'Recovery to 87% by end of term' },
];

// Illustrative OHLC dataset for Candlestick chart (2D Lab)
export interface OHLCBar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

export const ILLUSTRATIVE_CANDLESTICK_DATA: OHLCBar[] = [
  { date: '2024-01-02', open: 142.0, high: 145.8, low: 140.5, close: 144.6 },
  { date: '2024-01-09', open: 144.6, high: 148.2, low: 143.1, close: 147.4 },
  { date: '2024-01-16', open: 147.4, high: 149.0, low: 142.8, close: 143.5 },
  { date: '2024-01-23', open: 143.5, high: 146.9, low: 141.9, close: 146.1 },
  { date: '2024-01-30', open: 146.1, high: 152.3, low: 145.4, close: 151.2 },
  { date: '2024-02-06', open: 151.2, high: 155.0, low: 149.6, close: 153.8 },
  { date: '2024-02-13', open: 153.8, high: 154.5, low: 147.2, close: 148.4 },
  { date: '2024-02-20', open: 148.4, high: 151.1, low: 146.0, close: 147.1 },
  { date: '2024-02-27', open: 147.1, high: 153.4, low: 146.5, close: 152.9 },
  { date: '2024-03-05', open: 152.9, high: 158.6, low: 152.0, close: 157.8 },
  { date: '2024-03-12', open: 157.8, high: 161.2, low: 155.9, close: 160.4 },
  { date: '2024-03-19', open: 160.4, high: 162.0, low: 156.2, close: 157.1 },
  { date: '2024-03-26', open: 157.1, high: 163.5, low: 156.8, close: 162.7 },
  { date: '2024-04-02', open: 162.7, high: 166.9, low: 160.4, close: 165.3 },
];

// Illustrative Project Schedule for Gantt chart (2D Lab)
export interface GanttTask {
  task: string;
  phase: string;
  startDay: number;
  durationDays: number;
  owner: string;
}

export const ILLUSTRATIVE_GANTT_DATA: GanttTask[] = [
  { task: '01. Requirements & KPI Scoping', phase: 'Discovery', startDay: 0, durationDays: 10, owner: 'BI Lead' },
  { task: '02. Source Data Audit & Cleaning', phase: 'Data Prep', startDay: 8, durationDays: 14, owner: 'Data Eng' },
  { task: '03. Star Schema & Metric Modeling', phase: 'Data Prep', startDay: 18, durationDays: 12, owner: 'Data Eng' },
  { task: '04. Executive Dashboard Prototyping', phase: 'Design', startDay: 26, durationDays: 14, owner: 'Viz Designer' },
  { task: '05. Interactive Filtering & QA', phase: 'Build', startDay: 36, durationDays: 12, owner: 'Frontend' },
  { task: '06. Stakeholder Review & Ethics Audit', phase: 'Validation', startDay: 45, durationDays: 8, owner: 'BI Lead' },
  { task: '07. Classroom / Executive Rollout', phase: 'Launch', startDay: 52, durationDays: 6, owner: 'Team' },
];

// Illustrative Conversion Pipeline for Funnel chart (2D Lab)
export interface FunnelStage {
  stage: string;
  count: number;
}

export const ILLUSTRATIVE_FUNNEL_DATA: FunnelStage[] = [
  { stage: 'Website Visitors', count: 24500 },
  { stage: 'Product Demo Views', count: 8920 },
  { stage: 'Qualified Leads', count: 3410 },
  { stage: 'Proposals Sent', count: 1280 },
  { stage: 'Negotiation Stage', count: 640 },
  { stage: 'Closed-Won Deals', count: 312 },
];

// Scientific 3D Surface: Damped radial wave z = sin(r) / (r + 0.5)
export function generateSurfaceGrid(size = 30) {
  const x: number[] = [];
  const y: number[] = [];
  const z: number[][] = [];
  for (let i = 0; i < size; i++) {
    const val = -6 + (12 * i) / (size - 1);
    x.push(Number(val.toFixed(2)));
    y.push(Number(val.toFixed(2)));
  }
  for (let j = 0; j < size; j++) {
    const row: number[] = [];
    for (let i = 0; i < size; i++) {
      const r = Math.sqrt(x[i] * x[i] + y[j] * y[j]);
      const zv = Math.sin(r) / (0.35 * r + 0.6) + 0.12 * Math.cos(x[i] * 0.7) * Math.sin(y[j] * 0.7);
      row.push(Number(zv.toFixed(4)));
    }
    z.push(row);
  }
  return { x, y, z };
}

// Scientific 3D Trajectory: Lorenz Attractor dynamical system
export function generateLorenzTrajectory(steps = 900) {
  const sigma = 10;
  const rho = 28;
  const beta = 8 / 3;
  const dt = 0.012;
  let cx = 0.1;
  let cy = 0.0;
  let cz = 0.0;
  const x: number[] = [];
  const y: number[] = [];
  const z: number[] = [];
  const t: number[] = [];

  for (let i = 0; i < steps; i++) {
    const dx = sigma * (cy - cx);
    const dy = cx * (rho - cz) - cy;
    const dz = cx * cy - beta * cz;
    cx += dx * dt;
    cy += dy * dt;
    cz += dz * dt;
    x.push(Number(cx.toFixed(3)));
    y.push(Number(cy.toFixed(3)));
    z.push(Number(cz.toFixed(3)));
    t.push(i);
  }
  return { x, y, z, t };
}

// Scientific 3D Triangulated Surface (Mesh3d elevation terrain)
export function generateTriangulatedTerrain(n = 16) {
  const x: number[] = [];
  const y: number[] = [];
  const z: number[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const px = -3 + (6 * i) / (n - 1);
      const py = -3 + (6 * j) / (n - 1);
      const pz =
        1.4 * Math.exp(-((px - 1) ** 2 + (py - 0.8) ** 2) / 1.8) -
        0.9 * Math.exp(-((px + 1.2) ** 2 + (py + 1) ** 2) / 2.2) +
        0.3 * Math.sin(px * 1.4) * Math.cos(py * 1.4);
      x.push(Number(px.toFixed(3)));
      y.push(Number(py.toFixed(3)));
      z.push(Number(pz.toFixed(3)));
    }
  }
  return { x, y, z };
}

// Scientific 3D Vector Field (Rotational + vertical lift field for Plotly cone trace)
export function generateVectorField() {
  const x: number[] = [];
  const y: number[] = [];
  const z: number[] = [];
  const u: number[] = [];
  const v: number[] = [];
  const w: number[] = [];

  const coords = [-2, -1, 0, 1, 2];
  for (const xi of coords) {
    for (const yi of coords) {
      for (const zi of [-1, 0, 1]) {
        if (xi === 0 && yi === 0 && zi === 0) continue;
        x.push(xi);
        y.push(yi);
        z.push(zi);
        // Vortex vector field (-y, x, 0.4 * (2 - sqrt(x^2+y^2)))
        const r = Math.sqrt(xi * xi + yi * yi);
        u.push(Number((-yi * 0.7).toFixed(3)));
        v.push(Number((xi * 0.7).toFixed(3)));
        w.push(Number((0.45 * (2.2 - r) + 0.15 * zi).toFixed(3)));
      }
    }
  }
  return { x, y, z, u, v, w };
}
