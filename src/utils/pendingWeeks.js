// Semanas sin entrenar que todavía no se justificaron (pregunta de Inicio). Función pura.
// Ver LOGICA_TECNICA.md sección 1.
import { REAL_WORKOUT_TYPES } from './streak.js'
import { getTodayLocal } from './dates.js'
import { addDays, mondayOf } from './weeks.js'

// Cuántas semanas completas hacia atrás se preguntan.
export const PENDING_WEEKS_LOOKBACK = 4

// Devuelve los lunes ('YYYY-MM-DD'), del más viejo al más nuevo, de las semanas que:
//   · son completas (nunca la semana en curso) y están entre las últimas 4;
//   · tienen 0 días de entrenamiento real;
//   · no tienen entrada en semanasJustificadas (cualquier motivo cuenta como respondida);
//   · son posteriores a la semana del primer entrenamiento real.
export function getPendingWeeks(workouts, semanasJustificadas = {}, today = getTodayLocal()) {
  const answered = semanasJustificadas ?? {}
  const trained = new Set()
  ;(workouts ?? []).forEach(w => {
    if (!w || !w.date || w.date > today || !REAL_WORKOUT_TYPES.includes(w.type)) return
    trained.add(mondayOf(w.date))
  })
  if (!trained.size) return []

  const firstMonday = [...trained].sort()[0]
  const thisMonday = mondayOf(today)

  return Array.from({ length: PENDING_WEEKS_LOOKBACK }, (_, i) => addDays(thisMonday, -7 * (PENDING_WEEKS_LOOKBACK - i)))
    .filter(monday => monday > firstMonday && !trained.has(monday) && !answered[monday])
}
