// Semanas sin entrenar: todas (historial de rachas en Progreso) y las pendientes de justificar (pregunta de Inicio).
// Funciones puras. Ver LOGICA_TECNICA.md sección 1.
import { REAL_WORKOUT_TYPES } from './streak.js'
import { getTodayLocal } from './dates.js'
import { addDays, mondayOf } from './weeks.js'

// Cuántas semanas completas hacia atrás se preguntan.
export const PENDING_WEEKS_LOOKBACK = 4

// Lunes ('YYYY-MM-DD'), del más viejo al más nuevo, de todas las semanas completas (nunca la semana en curso) con
// 0 días de entrenamiento real, posteriores a la semana del primer entrenamiento real. Sin límite de antigüedad.
export function getEmptyWeeks(workouts, today = getTodayLocal()) {
  const trained = new Set()
  ;(workouts ?? []).forEach(w => {
    if (!w || !w.date || w.date > today || !REAL_WORKOUT_TYPES.includes(w.type)) return
    trained.add(mondayOf(w.date))
  })
  if (!trained.size) return []

  const thisMonday = mondayOf(today)
  const empty = []
  for (let monday = addDays([...trained].sort()[0], 7); monday < thisMonday; monday = addDays(monday, 7)) {
    if (!trained.has(monday)) empty.push(monday)
  }
  return empty
}

// Las semanas vacías que todavía hay que preguntar: entre las últimas 4 completas y sin entrada en
// semanasJustificadas (cualquier motivo cuenta como respondida). De la más vieja a la más nueva.
export function getPendingWeeks(workouts, semanasJustificadas = {}, today = getTodayLocal()) {
  const answered = semanasJustificadas ?? {}
  const oldest = addDays(mondayOf(today), -7 * PENDING_WEEKS_LOOKBACK)
  return getEmptyWeeks(workouts, today).filter(monday => monday >= oldest && !answered[monday])
}
