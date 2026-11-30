// Período seleccionado en Progreso y en running, y ventanas de fechas. Funciones PURAS.
// Lo comparten progressView.js (Constancia, fuerza, cuerpo) y running.js. Documentado en LOGICA_TECNICA.md (sección 29).
//
// Convenciones: solo cuentan los workouts REAL_WORKOUT_TYPES con fecha, nunca los futuros; semanas de lunes a domingo;
// fechas 'YYYY-MM-DD' sin zona horaria.

import { REAL_WORKOUT_TYPES } from './streak.js'
import { addDays, daysBetween, mondayOf, monthOf } from './weeks.js'

const REAL = new Set(REAL_WORKOUT_TYPES)

export const MONTH_NAMES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const MONTH_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export const realWorkouts = (workouts, today) =>
  (workouts ?? []).filter(w => w && w.date && REAL.has(w.type) && w.date <= today)

// weeks: períodos de N semanas que terminan en la semana en curso. text: cómo se nombra dentro de una frase.
export const VIEW_PERIODS = [
  { key: 'lastWeek',  label: 'Semana pasada',    text: 'la semana pasada',  weeks: null },
  { key: '15d',       label: 'Últimos 15 días',  text: 'últimos 15 días',   weeks: null },
  { key: 'month',     label: 'Este mes',         text: 'este mes',          weeks: null },
  { key: 'lastMonth', label: 'Mes pasado',       text: 'el mes pasado',     weeks: null },
  { key: '13w',       label: '3 meses',          text: 'últimos 3 meses',   weeks: 13 },
  { key: '26w',       label: '6 meses',          text: 'últimos 6 meses',   weeks: 26 },
  { key: '52w',       label: 'Año',              text: 'último año',        weeks: 52 },
  { key: 'all',       label: 'Todo',             text: 'todo el historial', weeks: null },
]

export const DEFAULT_VIEW_PERIOD = 'month'

// Una clave de período válida o el valor por defecto ("Este mes"): protege contra estados viejos (p. ej. '4w').
export const normalizeViewPeriod = (key) => (VIEW_PERIODS.some(p => p.key === key) ? key : DEFAULT_VIEW_PERIOD)

export const periodText = (key) => VIEW_PERIODS.find(p => p.key === normalizeViewPeriod(key)).text

// Los gráficos agrupan por mes en los períodos largos y por semana en el resto.
export const isMonthlyPeriod = (key) => key === '52w' || key === 'all'

const pad2 = (n) => String(n).padStart(2, '0')
const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate() // m = 1..12

// "Este mes": del día 1 del mes en curso hasta hoy, contra el MISMO tramo del mes anterior (del 1 al mismo día; si el
// mes anterior tiene menos días, hasta su último día).
// { month, prevMonth ('YYYY-MM'), monthIndex, prevMonthIndex (1..12), monthName, prevMonthName, day (hoy), cutoff (último
//   día del tramo anterior), prevLength (días del mes anterior), start, end,
//   previous: { start, end } (tramo equivalente), prevFull: { start, end } (mes anterior completo), prevIsFull }
export function monthStretch(today) {
  const [y, m, day] = today.split('-').map(Number)
  const py = m === 1 ? y - 1 : y
  const pm = m === 1 ? 12 : m - 1
  const start = `${y}-${pad2(m)}-01`
  const prevStart = `${py}-${pad2(pm)}-01`
  const prevLength = daysInMonth(py, pm)
  const cutoff = Math.min(day, prevLength)
  return {
    month: monthOf(today), prevMonth: `${py}-${pad2(pm)}`, monthIndex: m, prevMonthIndex: pm,
    monthName: MONTH_NAMES[m - 1], prevMonthName: MONTH_NAMES[pm - 1],
    day, cutoff, prevLength, start, end: today,
    previous: { start: prevStart, end: addDays(prevStart, cutoff - 1) },
    prevFull: { start: prevStart, end: addDays(prevStart, prevLength - 1) },
    prevIsFull: cutoff === prevLength,
  }
}

// Cada período se compara contra el anterior de igual duración:
//   'lastWeek'   lunes a domingo de la última semana completa, contra la semana previa.
//   '15d'        hoy y los 14 días previos, contra los 15 días anteriores.
//   'month'      ver monthStretch (el mismo tramo del mes anterior).
//   'lastMonth'  el mes calendario anterior completo, contra el mes previo completo.
//   '13w' | '26w' | '52w'  las N semanas que terminan en la semana en curso (la última es parcial, llega hasta hoy); el
//                anterior empieza N semanas antes y dura LO MISMO en días (comparación pareja con la semana a medias).
//   'all'        desde el lunes del primer entrenamiento hasta hoy, sin comparación.
export function resolveViewPeriod(key, today, workouts = []) {
  const out = (k, start, end, previous, weeks = null) => ({ key: k, weeks, start, end, previous })

  if (key === 'month') {
    const st = monthStretch(today)
    return { ...out('month', st.start, st.end, st.previous), prevFull: st.prevFull }
  }
  if (key === 'lastWeek') {
    const start = addDays(mondayOf(today), -7)
    return out(key, start, addDays(start, 6), { start: addDays(start, -7), end: addDays(start, -1) })
  }
  if (key === '15d') {
    const start = addDays(today, -14)
    return out(key, start, today, { start: addDays(start, -15), end: addDays(start, -1) })
  }
  if (key === 'lastMonth') {
    const { prevFull } = monthStretch(today)
    return out(key, prevFull.start, prevFull.end, monthStretch(prevFull.start).prevFull)
  }
  const n = VIEW_PERIODS.find(p => p.key === key)?.weeks
  if (!n) {
    const real = realWorkouts(workouts, today)
    const first = real.length ? real.reduce((min, w) => (w.date < min ? w.date : min), real[0].date) : today
    return out('all', mondayOf(first), today, null)
  }
  const start = addDays(mondayOf(today), -7 * (n - 1))
  const length = daysBetween(start, today) + 1
  const prevStart = addDays(start, -7 * n)
  return out(key, start, today, { start: prevStart, end: addDays(prevStart, length - 1) }, n)
}

// Semanas lunes-domingo enteras dentro de la ventana y ya cerradas (nunca la semana en curso).
export const completeWeeksOf = (range, today) =>
  weekStartsOf(range).filter(ws => ws >= range.start && addDays(ws, 6) <= range.end && ws < mondayOf(today))

// Filtra los entrenamientos reales de una ventana [start, end].
export const workoutsInRange = (workouts, range, today) =>
  realWorkouts(workouts, today).filter(w => w.date >= range.start && w.date <= range.end)

// Semanas (lunes) que toca la ventana, en orden cronológico.
export function weekStartsOf(range) {
  const out = []
  for (let ws = mondayOf(range.start); ws <= range.end; ws = addDays(ws, 7)) out.push(ws)
  return out
}
