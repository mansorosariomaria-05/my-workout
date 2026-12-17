// Tipos de workout, umbral de 3 días y racha de semanas seguidas (computeStreak).
// computeStreak es la "Racha semanal" de Inicio y Progreso: tarjeta, historial y aviso de racha cortada (ver
// utils/streakView.js). El total "semanas con 3+ días" es otra métrica (progressStats.js →
// computeWeeklyStreak3Plus) y hoy solo se ve en el dorso de la tarjeta de Inicio.
import { getTodayLocal } from './dates.js'
import { addDays, mondayOf, sundayOf } from './weeks.js'

// Únicos tipos de workout que cuentan como "entrenamiento real" para racha y estadísticas.
export const REAL_WORKOUT_TYPES = ['fuerza', 'cardio', 'clase', 'tabata']

// Cantidad mínima de días distintos de entrenamiento real para que una semana cuente (suma).
export const STREAK_MIN_DAYS = 3

// Motivos que justifican una semana vacía, y cuántas justificadas admite cada bloque de semanas vacías seguidas.
// La app ya no pide motivos: semanasJustificadas trae solo lo respondido antes ('otro' no justifica).
const MOTIVOS_JUSTIFICADOS = ['viaje', 'enfermedad', 'lesion']
const MAX_JUSTIFICADAS_POR_BLOQUE = 3

// Racha de semanas (lunes a domingo), recorridas en orden cronológico desde el primer entrenamiento real:
//   · 3+ días distintos: suma 1.
//   · 1 o 2 días: neutra (no suma ni corta) y cierra el bloque vacío.
//   · 0 días justificada: neutra, hasta 3 justificadas por bloque de semanas vacías seguidas.
//   · 0 días sin justificar, o la 4ª justificada del bloque: corta la racha.
//   · La semana en curso nunca cuenta como vacía. Las fechas posteriores a `today` se ignoran.
//   · minimos: { 'YYYY-MM-DD' (lunes): planificadas } para la semana del inicio del plan: su mínimo es el menor entre 3
//     y esas planificadas (los días entrenados antes del inicio cuentan igual); con 0 planificadas la semana es neutra.
// semanasJustificadas: { 'YYYY-MM-DD' (lunes): 'viaje' | 'enfermedad' | 'lesion' | 'otro' } (profile.semanasJustificadas).
// 'viaje', 'enfermedad' y 'lesion' justifican; 'otro' no.
// Devuelve:
//   current       semanas que suma la racha en curso
//   record        máximo histórico, incluida la racha en curso
//   history       rachas ya cortadas, de la más vieja a la más nueva: { inicio, fin, semanas, corte, motivo }
//                 (inicio = lunes de la primera semana que sumó, fin = domingo de la última que sumó,
//                 corte = lunes de la semana vacía que la cortó, motivo = 'sin_responder' | 'otro' | 'cuarta_justificada')
//   currentInicio lunes de la primera semana que sumó en la racha en curso, o null
//   currentFin    domingo de la última semana que sumó en la racha en curso, o null
export function computeStreak(workouts, semanasJustificadas = {}, today = getTodayLocal(), minimos = {}) {
  const justificadas = semanasJustificadas ?? {}
  const weekMap = new Map()
  ;(workouts ?? []).forEach(w => {
    if (!w || !w.date || w.date > today || !REAL_WORKOUT_TYPES.includes(w.type)) return
    const mon = mondayOf(w.date)
    if (!weekMap.has(mon)) weekMap.set(mon, new Set())
    weekMap.get(mon).add(w.date)
  })

  const history = []
  let current = 0, record = 0, currentInicio = null, currentFin = null
  let justificadasEnBloque = 0

  const thisMonday = mondayOf(today)
  const firstMonday = [...weekMap.keys()].sort()[0]

  for (let mon = firstMonday; mon && mon <= thisMonday; mon = addDays(mon, 7)) {
    const days = weekMap.get(mon)?.size ?? 0
    const planificadas = minimos?.[mon]
    const minimo = Number.isFinite(planificadas) ? Math.min(STREAK_MIN_DAYS, planificadas) : STREAK_MIN_DAYS
    if (minimo <= 0) { // semana del inicio sin sesiones planificadas: neutra
      if (days > 0) justificadasEnBloque = 0
      continue
    }

    if (days > 0) {
      justificadasEnBloque = 0
      if (days >= minimo) {
        if (current === 0) currentInicio = mon
        current += 1
        currentFin = sundayOf(mon)
        record = Math.max(record, current)
      }
      continue
    }

    if (mon === thisMonday) continue // la semana en curso todavía no está vacía

    const justificada = MOTIVOS_JUSTIFICADOS.includes(justificadas[mon])
    if (justificada && justificadasEnBloque < MAX_JUSTIFICADAS_POR_BLOQUE) {
      justificadasEnBloque += 1
      continue
    }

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
