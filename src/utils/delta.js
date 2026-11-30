// Comparación de un valor contra el del período anterior (fuente única de colores y textos). Pura.
// Ver LOGICA_TECNICA.md sección 29.

export const DELTA_COLORS = {
  better: '#4ade80', // verde
  worse: '#E57373',  // coral
  same: '#9090A8',   // muted
  new: '#4ade80',
  'no-data': '#9090A8',
}

const isNum = (n) => n != null && n !== '' && Number.isFinite(Number(n))

// current / previous: números; null = "sin dato". lowerIsBetter: bajar es mejorar (ritmo en seg/km, esfuerzo).
// decimals: precisión con la que se muestran (así una diferencia que no se ve cuenta como "igual").
// Devuelve null si no hay dato actual; si no, { status, arrow, diff, color }:
//   'no-data'  el período anterior no tiene datos
//   'new'      antes 0 y ahora más que 0
//   'better' | 'worse' | 'same'   arrow dice para dónde fue el valor; el color, si eso es bueno
export function computeDelta(current, previous, { lowerIsBetter = false, decimals = 1 } = {}) {
  if (!isNum(current)) return null
  const make = (status, arrow = '', diff = null) => ({ status, arrow, diff, color: DELTA_COLORS[status] })
  if (!isNum(previous)) return make('no-data')

  const f = 10 ** decimals
  const round = (n) => Math.round(Number(n) * f) / f
  const cur = round(current)
  const prev = round(previous)
  if (prev === 0 && cur > 0) return make('new')

  const diff = round(cur - prev)
  if (diff === 0) return make('same', '', 0)
  const up = diff > 0
  return make(up !== lowerIsBetter ? 'better' : 'worse', up ? '↑' : '↓', diff)
}

// "↑ 3" · "↓ 12 s/km" · "= igual" · "nuevo" · "sin datos previos". format recibe la diferencia sin signo.
export function deltaText(delta, format = String) {
  if (!delta) return ''
  if (delta.status === 'no-data') return 'sin datos previos'
  if (delta.status === 'new') return 'nuevo'
  if (delta.status === 'same') return '= igual'
  return `${delta.arrow} ${format(Math.abs(delta.diff))}`
}
