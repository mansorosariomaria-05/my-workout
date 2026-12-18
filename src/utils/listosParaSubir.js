// "Listos para subir": ejercicios de las rutinas de la semana del plan que hoy tienen '+ peso' disponible según
// getProgressionAdvice (el mismo cálculo que la serie verde del registro: historial, pesos aprendidos, modo regreso
// y freno por esfuerzo). Se calcula al mostrar Mi semana y la tarjeta Hoy, sobre las rutinas de la semana guardada:
// depende del historial, así que no se guarda en el plan.
import { exercises as catalogo } from '../data/exercises.js'
import { getProgressionAdvice, esfuerzoUltimaFuerza } from './progression.js'
import { exerciseSessions } from './workoutOrder.js'
import { getReturnState } from './reentry.js'
import { getInactivityInfo } from './inactivity.js'
import { getExerciseUnit } from './exerciseUnit.js'
import { bajaPorParate } from './returnRoutine.js'

// Pesos distintos > 0 usados en el ejercicio (como useWorkouts.getLearnedWeights).
function pesosAprendidos(workouts, exerciseId) {
  const set = new Set()
  for (const w of workouts ?? []) {
    if (w?.type !== 'fuerza') continue
    for (const e of w.exercises ?? []) {
      if (e.exerciseId !== exerciseId) continue
      for (const s of e.sets ?? []) { const n = Number(s.weight) || 0; if (n > 0) set.add(n) }
    }
  }
  return [...set].sort((a, b) => a - b)
}

// { [exerciseId]: peso sugerido } de los ids con '+ peso' disponible. Vacío si la baja por parate está activa (la
// precarga baja los pesos: no es momento de subir). today: 'YYYY-MM-DD'.
export function listosParaSubir({ ids, workouts = [], today, profile = null }) {
  const res = {}
  const lista = [...new Set(ids ?? [])]
  if (!lista.length || bajaPorParate({ workouts, today, profile })) return res
  const ultimoEsfuerzo = esfuerzoUltimaFuerza(workouts, today)
  const inactividad = getInactivityInfo(profile)
  const pasadas = workouts.filter(w => w?.date && w.date <= today)
  for (const id of lista) {
    const ex = catalogo.find(e => e.id === id) ?? { id, name: id, level: 'C', equip: '' }
    const historial = exerciseSessions(pasadas, id, 5)
    if (!historial.length) continue
    const advice = getProgressionAdvice(
      id, ex.name, ex.level, historial, pesosAprendidos(pasadas, id), ex.equip,
      getReturnState(exerciseSessions(pasadas, id), today, inactividad), getExerciseUnit({ exerciseId: id, name: ex.name }),
      { ultimoEsfuerzo },
    )
    const listo = advice.suggest && (advice.suggestType === 'weight' || advice.suggestType === 'weight_secs')
    const peso = listo ? advice.options?.weight?.weight : null
    if (peso != null) res[id] = peso
  }
  return res
}

// Texto de la tarjeta Hoy.
export const textoSubirHoy = (n) => (n > 0 ? `Hoy podés subir peso en ${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}` : null)
