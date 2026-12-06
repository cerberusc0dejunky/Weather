import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Compass } from 'lucide-react';

export interface WindHistoryPoint {
  timestamp: number;
  speedMph: number;
  directionDeg: number;
}

interface CapeHistoryPoint {
  time: string;
  timestamp: number;
  cape: number;
  isForecast?: boolean;
}

interface WindRoseHistoryProps {
  windHistory: WindHistoryPoint[];
  capeHistory: CapeHistoryPoint[];
  currentCape?: number;
  loading?: boolean;
}

const DIRECTIONS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const SPEED_BINS = [
  { label: '0–5 mph', min: 0, max: 5, color: '#22d3ee' },
  { label: '5–10 mph', min: 5, max: 10, color: '#34d399' },
  { label: '10–20 mph', min: 10, max: 20, color: '#fbbf24' },
  { label: '20+ mph', min: 20, max: Infinity, color: '#fb7185' },
];

function pointAt(cx: number, cy: number, radius: number, angle: number) {
  const radians = (angle - 90) * Math.PI / 180;
  return { x: cx + radius * Math.cos(radians), y: cy + radius * Math.sin(radians) };
}

function sectorPath(cx: number, cy: number, inner: number, outer: number, centerAngle: number) {
  const halfWidth = 8.5;
  const start = pointAt(cx, cy, outer, centerAngle - halfWidth);
  const end = pointAt(cx, cy, outer, centerAngle + halfWidth);
  const innerEnd = pointAt(cx, cy, inner, centerAngle + halfWidth);
  const innerStart = pointAt(cx, cy, inner, centerAngle - halfWidth);
  return `M ${start.x} ${start.y} A ${outer} ${outer} 0 0 1 ${end.x} ${end.y} L ${innerEnd.x} ${innerEnd.y} A ${inner} ${inner} 0 0 0 ${innerStart.x} ${innerStart.y} Z`;
}

function WindRose({ history }: { history: WindHistoryPoint[] }) {
  const cx = 150;
  const cy = 140;
  const baseRadius = 26;
  const maxPetalLength = 86;
  const counts = DIRECTIONS.map(() => SPEED_BINS.map(() => 0));
  let calmCount = 0;
  history.forEach(({ speedMph, directionDeg }) => {
    if (speedMph < 0.5) {
      calmCount++;
      return;
    }
    const directionIndex = Math.round((((directionDeg % 360) + 360) % 360) / 22.5) % 16;
    const speedIndex = SPEED_BINS.findIndex((bin) => speedMph >= bin.min && speedMph < bin.max);
    if (speedIndex >= 0) counts[directionIndex][speedIndex]++;
  });

  const maxFrequency = Math.max(1, ...counts.map((binCounts) => binCounts.reduce((sum, count) => sum + count, 0)));
  const labelRadius = baseRadius + maxPetalLength + 15;

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 300 280" className="w-full max-w-[330px]" role="img" aria-label={`Wind rose from ${history.length} recent observations; petals point toward the direction the wind came from`}>
        {[0.25, 0.5, 0.75, 1].map((fraction) => (
          <circle key={fraction} cx={cx} cy={cy} r={baseRadius + maxPetalLength * fraction} fill="none" stroke="currentColor" strokeOpacity="0.13" strokeDasharray="3 4" />
        ))}
        {DIRECTIONS.map((direction, index) => {
          const angle = index * 22.5;
          const label = pointAt(cx, cy, labelRadius, angle);
          let cumulative = 0;
          const petals = counts[index].map((count, speedIndex) => {
            const segmentLength = count / maxFrequency * maxPetalLength;
            const inner = baseRadius + cumulative;
            cumulative += segmentLength;
            return count > 0 ? <path key={speedIndex} d={sectorPath(cx, cy, inner, baseRadius + cumulative, angle)} fill={SPEED_BINS[speedIndex].color} stroke="#0f172a" strokeOpacity="0.3" strokeWidth="0.5" /> : null;
          });
          return <g key={direction}>{petals}<text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle" className="fill-slate-500 dark:fill-slate-400" fontSize="9" fontWeight="700">{direction}</text></g>;
        })}
        <circle cx={cx} cy={cy} r={baseRadius - 1} fill="var(--card-bg)" stroke="currentColor" strokeOpacity="0.18" />
        <text x={cx} y={cy - 4} textAnchor="middle" className="fill-slate-700 dark:fill-slate-200" fontSize="10" fontWeight="800">{history.length}</text>
        <text x={cx} y={cy + 10} textAnchor="middle" className="fill-slate-400" fontSize="7">OBS</text>
        {[0.25, 0.5, 0.75, 1].map((fraction) => <text key={fraction} x={cx + 4} y={cy - baseRadius - maxPetalLength * fraction + 3} className="fill-slate-400" fontSize="7">{Math.round(maxFrequency * fraction)}</text>)}
      </svg>
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[8px] font-mono text-slate-500 dark:text-slate-400">
        {SPEED_BINS.map((bin) => <span key={bin.label} className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm" style={{ backgroundColor: bin.color }} />{bin.label}</span>)}
      </div>
      <p className="mt-2 text-[8px] font-mono text-slate-400">FROM direction · {calmCount} calm of {history.length}</p>
    </div>
  );
}

export default function WindRoseHistory({ windHistory, capeHistory, currentCape, loading = false }: WindRoseHistoryProps) {
  const currentCapeLabel = currentCape === undefined ? 'N/A' : currentCape.toLocaleString();
  return (
    <section className="mt-4 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40 p-4" aria-label="Local wind rose and CAPE history">
      <header className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300"><Compass className="h-3.5 w-3.5 text-cyan-500" />Local Wind & Instability History</h3>
          <p className="mt-0.5 text-[8px] font-mono uppercase text-slate-400">Recent observed surface winds and modeled CAPE (J/kg)</p>
        </div>
        <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-2.5 py-1 text-[8px] font-mono uppercase text-cyan-700 dark:text-cyan-300">Current CAPE · {currentCapeLabel}{currentCape === undefined ? '' : ' J/kg'}</div>
      </header>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/70 bg-white/60 dark:bg-slate-900/30 p-2">
          <h4 className="mb-1 text-center text-[8px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Wind direction frequency & speed</h4>
          {windHistory.length ? <WindRose history={windHistory} /> : <div className="flex h-[255px] items-center justify-center text-center text-[9px] font-mono uppercase text-slate-400">No recent wind observations available</div>}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/70 bg-white/60 dark:bg-slate-900/30 p-3">
          <div className="mb-1 flex items-center justify-between"><h4 className="text-[8px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">CAPE model timeline</h4><span className="text-[8px] font-mono text-slate-400">{loading ? 'UPDATING' : `${capeHistory.length} points`}</span></div>
          <div className="h-[230px] w-full">
            {capeHistory.length ? <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={capeHistory} margin={{ top: 12, right: 6, left: -22, bottom: 0 }}>
                <defs><linearGradient id="windRoseCapeGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#22d3ee" stopOpacity={0.36} /><stop offset="95%" stopColor="#22d3ee" stopOpacity={0.02} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b" opacity={0.18} vertical={false} />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 8, fontFamily: 'monospace' }} tickLine={false} axisLine={false} minTickGap={18} />
                <YAxis domain={[0, (max: number) => Math.max(3000, Math.ceil(max / 500) * 500)]} tick={{ fill: '#64748b', fontSize: 8, fontFamily: 'monospace' }} tickLine={false} axisLine={false} />
                <Tooltip content={({ active, payload }) => active && payload?.length ? <div className="rounded-lg border border-slate-700 bg-slate-950/95 p-2 text-[9px] font-mono text-slate-100"><div className="text-slate-400">{payload[0].payload.time}{payload[0].payload.isForecast ? ' · MODEL' : ''}</div><strong>{Number(payload[0].value).toLocaleString()} J/kg</strong></div> : null} />
                <ReferenceLine y={1000} stroke="#f59e0b" strokeDasharray="4 4" />
                <ReferenceLine y={2500} stroke="#fb7185" strokeDasharray="4 4" />
                <Area type="monotone" dataKey="cape" stroke="#22d3ee" strokeWidth={2} fill="url(#windRoseCapeGradient)" dot={false} activeDot={{ r: 3 }} />
              </AreaChart>
            </ResponsiveContainer> : <div className="flex h-full items-center justify-center text-center text-[9px] font-mono uppercase text-slate-400">CAPE history will appear when model data is available</div>}
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-[8px] font-mono text-slate-500 dark:text-slate-400"><span><b className="text-amber-500">—</b> 1,000 J/kg</span><span><b className="text-rose-400">—</b> 2,500 J/kg</span><span className="inline-flex items-center gap-1"><Activity className="h-3 w-3 text-cyan-500" />Instability context</span></div>
        </div>
      </div>
      <p className="mt-3 border-t border-slate-200 pt-2 text-[8px] leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">Wind direction and CAPE provide local context; tornado potential also depends on wind shear, storm structure, and observed rotation.</p>
    </section>
  );
}
