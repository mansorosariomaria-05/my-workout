// Bloque de 6 semanas y estancamiento de los principales (sinMejora). Lo usa ejerciciosFoco.js, que arma los ejercicios
// de cada sesión del plan. Funciones puras. Ver LOGICA_TECNICA.md, sección "Ejercicios del bloque".
import { workingSetsStart } from '../progression.js'

export const SEMANAS_BLOQUE = 6
export const SESIONES_SIN_MEJORA = 3

// Sesiones de fuerza con ese ejercicio en [desde, hasta), de la más vieja a la más nueva.
function sesionesDe(workouts, id, desde, hasta) {
  return (workouts ?? [])
    .filter(w => w.type === 'fuerza' && w.date && (!desde || w.date >= desde) && w.date < hasta)
    .map(w => ({ w, ex: w.exercises?.find(e => e.exerciseId === id) }))
    .filter(x => x.ex)
    .sort((a, b) => (a.w.date < b.w.date ? -1 : a.w.date > b.w.date ? 1
      : String(a.w.createdAt ?? '').localeCompare(String(b.w.createdAt ?? ''))))
    .map(x => x.ex)
}

const marca = (ex) => {
  const sets = ex.sets ?? []
  const trabajo = sets.slice(workingSetsStart(sets))
  return {
    peso: Math.max(0, ...trabajo.map(s => Number(s.weight) || 0)),
    reps: trabajo.reduce((t, s) => t + (Number(s.reps) || 0), 0),
  }
}

// true si en sus últimas 3 sesiones ninguna mejoró a la anterior (ni más peso máximo en las series de trabajo ni
// más repeticiones totales). Hacen falta 4 sesiones (las 3 últimas y la anterior a ellas).
export function sinMejora(workouts, id, desde, hasta) {
  const s = sesionesDe(workouts, id, desde, hasta).map(marca)
  if (s.length < SESIONES_SIN_MEJORA + 1) return false
  const ult = s.slice(-(SESIONES_SIN_MEJORA + 1))
  for (let i = 1; i < ult.length; i++) {
    if (ult[i].peso > ult[i - 1].peso || ult[i].reps > ult[i - 1].reps) return false
  }
  return true
}
