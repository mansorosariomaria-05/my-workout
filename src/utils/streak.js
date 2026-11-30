// Tipos de workout, umbral de 3 días y cálculo de la racha con semanas justificadas (computeStreak).
// La métrica que hoy se ve en pantalla, "Racha semanal 3+" (total acumulado de semanas con 3+ días), NO es esta:
// vive en progressStats.js (computeWeeklyStreak3Plus). computeStreak todavía no se usa en la UI ni en los logros.
import { getTodayLocal } from './dates.js'
import { addDays, mondayOf, sundayOf } from './weeks.js'

// Únicos tipos de workout que cuentan como "entrenamiento real" para racha, logros y estadísticas.
export const REAL_WORKOUT_TYPES = ['fuerza', 'cardio', 'clase', 'tabata']

// Cantidad mínima de días distintos de entrenamiento real para que una semana cuente (suma).
export const STREAK_MIN_DAYS = 3

// Motivos que justifican una semana vacía, y cuántas semanas justificadas perdona cada bloque vacío.
// 'otro' también se puede responder (pregunta de Inicio), pero no justifica.
const MOTIVOS_JUSTIFICADOS = ['viaje', 'enfermedad', 'lesion']
const MAX_JUSTIFICADAS_POR_BLOQUE = 3
// Semanas sin justificar de un mismo bloque vacío que cortan la racha.
const SIN_JUSTIFICAR_PARA_CORTAR = 2

// Racha de semanas (lunes a domingo), recorridas en orden cronológico desde el primer entrenamiento real:
//   · 3+ días distintos: suma 1.
//   · 1 o 2 días: neutra (no suma ni corta) y cierra el bloque vacío.
//   · 0 días: parte de un "bloque vacío" (semanas vacías seguidas). Las justificadas son neutras, hasta 3 por bloque;
//     las demás (sin justificar, o justificadas desde la 4ª) cuentan como sin justificar, y la 2ª corta la racha.
//   · La semana en curso nunca cuenta como vacía. Las fechas posteriores a `today` se ignoran.
// semanasJustificadas: { 'YYYY-MM-DD' (lunes): 'viaje' | 'enfermedad' | 'lesion' | 'otro' } (profile.semanasJustificadas).
// 'viaje', 'enfermedad' y 'lesion' justifican; 'otro' cuenta como sin justificar.
// Devuelve:
//   current       semanas que suma la racha en curso
//   record        máximo histórico, incluida la racha en curso
//   history       rachas ya cortadas, de la más vieja a la más nueva: { inicio, fin, semanas }
//                 (inicio = lunes de la primera semana que sumó, fin = domingo de la última que sumó)
//   currentInicio lunes de la primera semana que sumó en la racha en curso, o null
export function computeStreak(workouts, semanasJustificadas = {}, today = getTodayLocal()) {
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
  let justificadasEnBloque = 0, sinJustificarEnBloque = 0

  const thisMonday = mondayOf(today)
  const firstMonday = [...weekMap.keys()].sort()[0]

  for (let mon = firstMonday; mon && mon <= thisMonday; mon = addDays(mon, 7)) {
    const days = weekMap.get(mon)?.size ?? 0

    if (days > 0) {
      justificadasEnBloque = 0
      sinJustificarEnBloque = 0
      if (days >= STREAK_MIN_DAYS) {
        if (current === 0) currentInicio = mon
        current += 1
        currentFin = sundayOf(mon)
        record = Math.max(record, current)
      }
      continue
    }

    if (mon === thisMonday) continue // la semana en curso todavía no está vacía

    if (MOTIVOS_JUSTIFICADOS.includes(justificadas[mon]) && justificadasEnBloque < MAX_JUSTIFICADAS_POR_BLOQUE) {
      justificadasEnBloque += 1
      continue
    }

    sinJustificarEnBloque += 1
    if (sinJustificarEnBloque >= SIN_JUSTIFICAR_PARA_CORTAR && current > 0) {
      history.push({ inicio: currentInicio, fin: currentFin, semanas: current })
      current = 0
      currentInicio = null
      currentFin = null
    }
  }

  return { current, record, history, currentInicio }
}
