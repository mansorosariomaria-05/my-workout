import Card from '../ui/Card'
import { deltaText } from '../../utils/delta'

// Piezas compartidas de la pantalla Progreso: todas las tarjetas usan Card (fondo surface) con el mismo borde y radio.

export function ProgressCard({ children, className = '' }) {
  return <Card className={`border border-white/[0.06] ${className}`}>{children}</Card>
}

// Título de sección: mayúsculas pequeñas, muted, tracking amplio.
export function SectionTitle({ children, aside }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-app-muted">{children}</h2>
      {aside}
    </div>
  )
}

// Comparación contra el período anterior (computeDelta de utils/delta.js). Sin delta no muestra nada.
export function Delta({ delta, format, className = '' }) {
  if (!delta) return null
  return (
    <span className={`text-xs font-semibold ${className}`} style={{ color: delta.color }}>
      {deltaText(delta, format)}
    </span>
  )
}

// Mini gráfico sin ejes: barras o línea. points: [{ key, value|null }]. Con menos de 2 puntos con dato no se dibuja.
export function Sparkline({ points, type = 'line', color = '#9B7FD4', label }) {
  const values = points.map(p => p.value)
  const present = values.filter(v => v != null && (type === 'line' || v > 0))
  if (points.length < 2 || present.length < (type === 'line' ? 2 : 1)) return null

  const max = Math.max(...present)
  const min = type === 'bars' ? 0 : Math.min(...present)
  const y = (v) => (max === min ? 14 : 26 - ((v - min) / (max - min)) * 24)
  const step = 100 / points.length
  const x = (i) => step * i + step / 2

  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" role="img" aria-label={label} className="mt-3 block h-9 w-full">
      {type === 'bars' ? points.map((p, i) => (
        <rect key={p.key} x={x(i) - step * 0.35} width={step * 0.7} fill={color}
          y={p.value > 0 ? y(p.value) : 27} height={p.value > 0 ? 28 - y(p.value) : 1} fillOpacity={p.value > 0 ? 1 : 0.25} />
      )) : (
        <polyline fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"
          points={values.map((v, i) => (v == null ? null : `${x(i)},${y(v)}`)).filter(Boolean).join(' ')} />
      )}
    </svg>
  )
}
