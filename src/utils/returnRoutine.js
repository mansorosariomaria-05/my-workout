import { floorWeight } from './weights.js'
import { parseLocalDate } from './dates.js'

// Baja automática de pesos después de un parate: si pasaron 15 días o más desde el último entrenamiento de FUERZA
// (de cualquier ejercicio; cardio, clase y tabata no cuentan), la precarga de esa sesión (FuerzaFlow, buildEntry) baja
// el peso de cada serie según los días de parate. La sesión siguiente ya tiene un entrenamiento de fuerza reciente y no
// baja. La rutina de regreso (full body sugerido en el Inicio) se eliminó el 17/12. Es independiente del aviso de
// inactividad de 14 días (Inicio.jsx) y del modo regreso de la progresión (reentry.js / progression.js).

export const RETURN_MIN_DAYS = 15

const daysBetween = (fromStr, toStr) =>
  Math.round((parseLocalDate(toStr) - parseLocalDate(fromStr)) / 86400000)

// Último workout de fuerza (fecha) y días desde entonces, o null si no hay ninguno / no llega al umbral.
export function getReturnTrigger(workouts, today) {
  let lastStrengthDate = null
  ;(workouts ?? []).forEach(w => {
    if (w.type !== 'fuerza' || !w.date || w.date > today) return
    if (!lastStrengthDate || w.date > lastStrengthDate) lastStrengthDate = w.date
  })
  if (!lastStrengthDate) return null // nunca hizo fuerza: no hay "regreso" posible
  const days = daysBetween(lastStrengthDate, today)
  if (days < RETURN_MIN_DAYS) return null
  return { lastStrengthDate, days }
}

// Reducción base (en %) según los días desde el último workout de fuerza.
export function getBaseReductionPct(days) {
  if (days <= 28) return 10   // 15 a 28
  if (days <= 56) return 15   // 29 a 56
  return 20                   // 57+
}

// Acepta tanto 'principiante' (onboarding) como 'Principiante (<1 año)' (ConfigPage).
const isBeginner = (nivel) => String(nivel ?? '').toLowerCase().startsWith('principiante')

// Reducción total en %: base + 5 si es principiante + 5 si el motivo guardado del parate es
// enfermedad/lesión Y corresponde a este mismo parate. profile.inactividad.lastWorkoutDate es la fecha
// del último workout real (de cualquier tipo) cuando se respondió el aviso; pertenece a este parate
// si es igual o posterior al último workout de fuerza (si es anterior, es de un parate viejo).
export function getReturnReductionPct({ days, lastStrengthDate, profile }) {
  let pct = getBaseReductionPct(days)
  if (isBeginner(profile?.nivel)) pct += 5
  const inact = profile?.inactividad
  if (
    (inact?.motivo === 'enfermedad' || inact?.motivo === 'lesion') &&
    inact?.lastWorkoutDate && inact.lastWorkoutDate >= lastStrengthDate
  ) {
    pct += 5
  }
  return pct
}

// Peso reducido y redondeado hacia abajo al pool de pesos reales (floorWeight). Sin peso (vacío, 0,
// solo cuerpo) se devuelve tal cual. Nunca devuelve más que el original.
export function reduceWeight(weight, pct, learnedWeights = []) {
  const w = Number(weight)
  if (!weight && weight !== 0) return weight
  if (!(w > 0) || !pct) return weight
  return Math.min(w, floorWeight(w * (1 - pct / 100), learnedWeights))
}

// Baja de esta sesión: { days, pct, lastStrengthDate } o null (menos de 15 días o nunca hizo fuerza). today: la fecha
// de hoy ('YYYY-MM-DD').
export function bajaPorParate({ workouts, today, profile = null }) {
  const trigger = getReturnTrigger(workouts, today)
  if (!trigger) return null
  return { days: trigger.days, lastStrengthDate: trigger.lastStrengthDate, pct: getReturnReductionPct({ ...trigger, profile }) }
}

// Texto del cartel del registro.
export const textoBaja = (baja) => `Volvés después de ${baja.days} días: bajamos los pesos un ${baja.pct} %`