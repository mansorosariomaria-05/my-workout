import { BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts'
import { TYPE_COLORS, TYPE_LABELS } from '../../utils/workoutTypes'
import { formatNumber } from '../../utils/format'

const TYPES = ['fuerza', 'cardio', 'clase', 'tabata']
const GOAL_COLOR = '#F0EEF8'

const plural = (n, one, many) => `${formatNumber(n)} ${n === 1 ? one : many}`

function BarTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const bar = payload[0].payload
  if (bar.spacer) return null
  return (
    <div className="bg-app-elevated border border-white/10 rounded-xl px-3 py-2 text-xs">
      <p className="text-app-muted capitalize">{bar.title}</p>
      <p className="text-app-text font-medium">{plural(bar.total, 'día entrenado', 'días entrenados')}</p>
      {TYPES.filter(t => bar[t] > 0).map(t => (
        <p key={t} style={{ color: TYPE_COLORS[t] }}>{TYPE_LABELS[t]}: {formatNumber(bar[t])}</p>
      ))}
    </div>
  )
}

// En "Este mes" las semanas de los dos meses van separadas por una barra vacía (con una línea fina) y cada mes se rotula debajo.
const GAP_KEY = 'gap'
function withSpacers(bars) {
  const out = []
  bars.forEach((b, i) => {
    if (i > 0 && b.group !== bars[i - 1].group) out.push({ key: GAP_KEY, spacer: true, label: '', total: 0, fuerza: 0, cardio: 0, clase: 0, tabata: 0 })
    out.push(b)
  })
  return out
}

// Marca del eje X de la vista por mes: el número del lunes de cada semana y, debajo, el nombre del mes (al principio del
// primer mes y al final del último, así nunca se corta). info: { [key]: { label, month?, anchor? } }
function WeekTick({ x, y, payload, info }) {
  const i = info[payload.value]
  if (!i) return null
  return (
    <g transform={`translate(${x},${y})`}>
      <text dy={10} textAnchor="middle" fill="#9090A8" fontSize={9}>{i.label}</text>
      {i.month && (
        <text dy={25} dx={i.anchor === 'start' ? -6 : 6} textAnchor={i.anchor} fill="#C4BFE0" fontSize={10}>{i.month}</text>
      )}
    </g>
  )
}

// Días entrenados por semana (o por mes en "Año" y "Todo"), apilados por tipo (un día = un tipo). La semana o el mes en
// curso va con menos opacidad y, en la vista semanal, una línea punteada marca el objetivo de días por semana.
// chart: computeConstanciaBars().
export default function ConstanciaChart({ chart }) {
  const { bars: rawBars, goal, kind, groups } = chart
  if (!rawBars.length) return null
  const grouped = !!groups?.length
  const bars = grouped ? withSpacers(rawBars) : rawBars
  const max = Math.max(goal ?? 0, ...bars.map(b => b.total), 1)
  const presentTypes = TYPES.filter(t => bars.some(b => b[t] > 0))
  const dense = bars.length > 13

  // Rótulos de la vista por mes: el nombre del primer mes en su primera barra y el del último en su última barra.
  const info = {}
  if (grouped) {
    rawBars.forEach(b => { info[b.key] = { label: b.label } })
    const first = groups[0]
    const last = groups[groups.length - 1]
    info[rawBars[first.start].key] = { ...info[rawBars[first.start].key], month: first.label, anchor: 'start' }
    info[rawBars[last.start + last.count - 1].key] = { ...info[rawBars[last.start + last.count - 1].key], month: last.label, anchor: 'end' }
  }

  return (
    <div className="mt-5">
      <ResponsiveContainer width="100%" height={grouped ? 170 : 150}>
        <BarChart data={bars} margin={{ top: 8, right: 4, left: -28, bottom: 0 }} barCategoryGap={dense ? '12%' : '28%'}>
          {grouped ? (
            <XAxis dataKey="key" axisLine={false} tickLine={false} interval={0} height={34}
              tick={(props) => <WeekTick {...props} info={info} />} />
          ) : (
            <XAxis dataKey="label" tick={{ fill: '#9090A8', fontSize: 9 }} axisLine={false} tickLine={false}
              interval={dense ? 'preserveStartEnd' : bars.length > 7 ? 1 : 0} />
          )}
          <YAxis allowDecimals={false} domain={[0, max]} tick={{ fill: '#9090A8', fontSize: 10 }} axisLine={false} tickLine={false}
            tickCount={Math.min(max + 1, 5)} />
          <Tooltip content={<BarTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
          {grouped ? <ReferenceLine x={GAP_KEY} stroke="rgba(255,255,255,0.14)" strokeDasharray="2 3" /> : null}
          {goal ? <ReferenceLine y={goal} stroke={GOAL_COLOR} strokeOpacity={0.6} strokeDasharray="4 4" /> : null}
          {TYPES.map(t => (
            <Bar key={t} dataKey={t} stackId="entrenamientos" fill={TYPE_COLORS[t]} maxBarSize={48} isAnimationActive={false}>
              {bars.map((b, i) => <Cell key={`${b.key}-${i}`} fillOpacity={b.current ? 0.45 : 1} />)}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
        {presentTypes.map(t => (
          <span key={t} className="flex items-center gap-1 text-[10px] text-app-muted">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: TYPE_COLORS[t] }} />{TYPE_LABELS[t]}
          </span>
        ))}
        {goal ? (
          <span className="flex items-center gap-1 text-[10px] text-app-muted">
            <span className="w-3 border-t border-dashed" style={{ borderColor: GOAL_COLOR }} />Objetivo: {plural(goal, 'día', 'días')} por semana
          </span>
        ) : null}
        {kind === 'month' ? <span className="text-[10px] text-app-muted">· por mes</span> : null}
      </div>
    </div>
  )
}
