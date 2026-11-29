import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { palette, type SceneProps, type Step } from '../../../../kit'

export const title = 'Latency before and after a cache'
export const diagram = true

export const steps: Step[] = [
  { title: 'Before: median.', text: 'Without a cache every read hits the database. The median (p50) request takes 48 ms.' },
  { title: 'Before: tail.', text: 'The slowest 1% (p99) take 420 ms, because lock waits and cold pages in the database hit some requests much harder than most.' },
  { title: 'After: median.', text: 'With a Redis cache and about a 90% hit rate, most reads are served from memory. p50 drops to 6 ms.' },
  { title: 'After: tail.', text: 'p99 only falls to 190 ms, because cache misses still go to the database. The tail is set by the misses, not the hits.' },
  { title: 'Over a day.', text: 'Across a day the cached p99 stays flat while the uncached p99 climbs at peak traffic, since the database is the shared bottleneck.' },
]

const bars = [
  { name: 'p50 before', ms: 48, c: palette.edge },
  { name: 'p99 before', ms: 420, c: palette.edge },
  { name: 'p50 after', ms: 6, c: palette.ok },
  { name: 'p99 after', ms: 190, c: palette.ok },
]
const day = [
  { h: '00', uncached: 300, cached: 150 },
  { h: '04', uncached: 280, cached: 140 },
  { h: '08', uncached: 380, cached: 170 },
  { h: '12', uncached: 520, cached: 190 },
  { h: '16', uncached: 560, cached: 195 },
  { h: '20', uncached: 400, cached: 180 },
]
const axis = { stroke: palette.dim, tick: { fill: palette.dim, fontSize: 13 } }
const tip = { background: palette.node, border: `1px solid ${palette.edge}`, color: palette.text }

export default function Scene({ step }: SceneProps) {
  return (
    <div style={{ width: '100%', height: '100%', background: palette.bg, padding: 16, boxSizing: 'border-box' }}>
      <ResponsiveContainer width="100%" height="100%">
        {step < 4 ? (
          <BarChart data={bars.slice(0, step + 1)} margin={{ top: 20, right: 20 }}>
            <CartesianGrid stroke={palette.link} strokeDasharray="3 3" />
            <XAxis dataKey="name" {...axis} />
            <YAxis {...axis} domain={[0, 450]} unit=" ms" />
            <Tooltip contentStyle={tip} cursor={{ fill: palette.link, fillOpacity: 0.35, stroke: palette.link }} />
            <Bar dataKey="ms" isAnimationActive={false} label={{ fill: palette.text, position: 'top' }}>
              {bars.map((b, i) => <Cell key={i} fill={i === step ? palette.active : b.c} />)}
            </Bar>
          </BarChart>
        ) : (
          <LineChart data={day} margin={{ top: 20, right: 20 }}>
            <CartesianGrid stroke={palette.link} strokeDasharray="3 3" />
            <XAxis dataKey="h" {...axis} unit="h" />
            <YAxis {...axis} unit=" ms" />
            <Tooltip contentStyle={tip} cursor={{ fill: palette.link, fillOpacity: 0.35, stroke: palette.link }} />
            <Legend />
            <Line dataKey="uncached" name="p99 uncached" stroke={palette.warn} strokeWidth={3} isAnimationActive={false} />
            <Line dataKey="cached" name="p99 cached" stroke={palette.ok} strokeWidth={3} isAnimationActive={false} />
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}
