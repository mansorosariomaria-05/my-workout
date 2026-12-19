// Tipos de workout, mínimo por semana y racha de semanas seguidas (computeStreak).
// computeStreak es la "Racha semanal" de Inicio y Progreso: tarjeta, historial y aviso de racha cortada (ver
// utils/streakView.js). El total de "semanas cumplidas" (progressStats.js → computeSemanasCumplidas) usa el mismo mínimo por
// semana y se ve en el dorso de la tarjeta de Inicio.
import { getTodayLocal } from './dates.js'
import { addDays, mondayOf, sundayOf } from './weeks.js'

// Únicos tipos de workout que cuentan como "entrenamiento real" para racha y estadísticas.
export const REAL_WORKOUT_TYPES = ['fuerza', 'cardio', 'clase', 'tabata']

// Mínimo de días distintos de una semana: 3. Las semanas que tuvieron plan (eliminado el 18/12/2026) conservan el suyo:
// el menor entre 3 y las sesiones planificadas (sin la extra).
export const STREAK_MIN_DAYS = 3
// minimos: { 'YYYY-MM-DD' (lunes): planificadas } (minimosRacha en utils/planGuardado.js).
export function minimoSemana(minimos, lunes) {
  const p = minimos?.[lunes]
  return Number.isFinite(p) ? Math.max(0, Math.min(STREAK_MIN_DAYS, p)) : STREAK_MIN_DAYS
}

// Días distintos con entrenamiento real por semana (lunes → Set de fechas), sin fechas posteriores a today.
export function diasPorSemana(workouts, today = getTodayLocal()) {
  const weekMap = new Map()
  ;(workouts ?? []).forEach(w => {
    if (!w || !w.date || w.date > today || !REAL_WORKOUT_TYPES.includes(w.type)) return
    const mon = mondayOf(w.date)
    if (!weekMap.has(mon)) weekMap.set(mon, new Set())
    weekMap.get(mon).add(w.date)
  })
  return weekMap
}

// La semana en curso: días entrenados, su mínimo y si ya llegó (el fuego de la tarjeta se ve encendido solo si llegó
// y la racha es mayor que 0).
export function semanaEnCurso(workouts, today = getTodayLocal(), minimos = {}) {
  const lunes = mondayOf(today)
  const dias = diasPorSemana(workouts, today).get(lunes)?.size ?? 0
  const minimo = minimoSemana(minimos, lunes)
  return { lunes, dias, minimo, cumplida: dias >= minimo }
}

// Motivos que justifican una semana, y cuántas justificadas seguidas admite un bloque.
// La app ya no pide motivos: semanasJustificadas trae solo lo respondido antes ('otro' no justifica).
const MOTIVOS_JUSTIFICADOS = ['viaje', 'enfermedad', 'lesion']
const MAX_JUSTIFICADAS_POR_BLOQUE = 3

// Racha de semanas (lunes a domingo), recorridas en orden cronológico desde el primer entrenamiento real. Cada semana
// tiene su mínimo (minimoSemana):
//   · días ≥ mínimo: suma 1.
//   · días < mínimo (0, 1 o 2): corta la racha. Ya no hay semanas neutras de 1 o 2 días.
//   · mínimo 0 (semana del plan sin sesiones planificadas): neutra (no suma ni corta).
//   · justificada (viaje, enfermedad, lesion en semanasJustificadas): no corta, hasta 3 seguidas; la 4ª corta.
//   · La semana en curso nunca corta (no terminó) y suma recién al llegar al mínimo. Fechas posteriores a today: se
//     ignoran.
// semanasJustificadas: { 'YYYY-MM-DD' (lunes): 'viaje' | 'enfermedad' | 'lesion' | 'otro' } (profile.semanasJustificadas).
// minimos: planificadas por lunes (ver minimoSemana); sin ese dato, mínimo 3 en todas.
// Devuelve:
//   current       semanas que suma la racha en curso
//   record        máximo histórico, incluida la racha en curso
//   history       rachas ya cortadas, de la más vieja a la más nueva: { inicio, fin, semanas, corte, motivo }
//                 (inicio = lunes de la primera semana que sumó, fin = domingo de la última que sumó,
//                 corte = lunes de la semana que la cortó, motivo = 'sin_responder' | 'otro' | 'cuarta_justificada')
//   currentInicio lunes de la primera semana que sumó en la racha en curso, o null
//   currentFin    domingo de la última semana que sumó en la racha en curso, o null
export function computeStreak(workouts, semanasJustificadas = {}, today = getTodayLocal(), minimos = {}) {
  const justificadas = semanasJustificadas ?? {}
  const weekMap = diasPorSemana(workouts, today)

  const history = []
  let current = 0, record = 0, currentInicio = null, currentFin = null
  let justificadasEnBloque = 0

  const thisMonday = mondayOf(today)
  const firstMonday = [...weekMap.keys()].sort()[0]

  for (let mon = firstMonday; mon && mon <= thisMonday; mon = addDays(mon, 7)) {
    const days = weekMap.get(mon)?.size ?? 0
    const minimo = minimoSemana(minimos, mon)
    if (minimo === 0) continue // sin sesiones planificadas: neutra

    if (days >= minimo) {
      justificadasEnBloque = 0
      if (current === 0) currentInicio = mon
      current += 1
      currentFin = sundayOf(mon)
      record = Math.max(record, current)
      continue
    }

    if (mon === thisMonday) continue // la semana en curso todavía no terminó: no corta

    const justificada = MOTIVOS_JUSTIFICADOS.includes(justificadas[mon])
    if (justificada && justificadasEnBloque < MAX_JUSTIFICADAS_POR_BLOQUE) {
      justificadasEnBloque += 1
      continue
    }
    justificadasEnBloque = 0

    if (current > 0) {
      const motivo = justificada ? 'cuarta_justificada' : justificadas[mon] === 'otro' ? 'otro' : 'sin_responder'
      history.push({ inicio: currentInicio, fin: currentFin, semanas: current, corte: mon, motivo })
      current = 0
      currentInicio = null
      currentFin = null
    }
  }

  return { current, record, history, currentInicio, currentFin }
}
