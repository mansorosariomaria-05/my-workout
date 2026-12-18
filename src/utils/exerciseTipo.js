// Tipo de ejercicio del catálogo: 'fuerza' | 'pliometria' | 'movilidad', y marca para corredores.
// Las rutinas automáticas (generador, ✨ Sugerencia, sugerencia diaria y rutina de regreso) usan solo 'fuerza'.
// Pliometría y movilidad se registran a mano y no tienen progresión. El músculo "Movilidad" no cuenta como
// músculo entrenado (recuperación, días sin entrenar, muscleGroups del workout).

import { exercises, indicePorNombre } from '../data/exercises.js'

export const EXERCISE_TIPOS = ['fuerza', 'pliometria', 'movilidad']

export const MOBILITY_MUSCLE = 'Movilidad'

const catalogById   = new Map(exercises.map(e => [e.id, e]))
const catalogByName = indicePorNombre(exercises)

// Tipo de un ejercicio. Sin campo (ejercicios propios, datos viejos) o con un valor desconocido → 'fuerza'.
export function getExerciseTipo(ex) {
  return EXERCISE_TIPOS.includes(ex?.tipo) ? ex.tipo : 'fuerza'
}

// ¿Trabaja el músculo de su categoría? La elevación de tibial anterior (pattern 'dorsiflexion') se muestra en Gemelos
// porque no hay un grupo para el tibial, pero es su antagonista: no cuenta como gemelos ni se elige para cubrirlos.
export const trabajaSuCategoria = (ex) => ex?.pattern !== 'dorsiflexion'

export const isStrengthExercise = (ex) => getExerciseTipo(ex) === 'fuerza'

// ¿Útil para corredores? Sin campo → false.
export const isRunnerExercise = (ex) => ex?.runner === true

// ¿El músculo cuenta como entrenado? Todos salvo "Movilidad" (y vacíos).
export const isTrainedMuscle = (muscle) => !!muscle && muscle !== MOBILITY_MUSCLE

// Tipo de un ejercicio guardado en un workout ({ exerciseId, name, … }) o del catálogo: campo propio, si no
// catálogo por id y luego por nombre exacto, actual o anterior (alternativas `alt-…`); si no aparece, 'fuerza'.
export function resolveExerciseTipo(entry) {
  if (EXERCISE_TIPOS.includes(entry?.tipo)) return entry.tipo
  const id = entry?.exerciseId ?? entry?.id
  const found = (id != null ? catalogById.get(id) : null) ?? (entry?.name != null ? catalogByName.get(entry.name) : null)
  return getExerciseTipo(found)
}

// ¿Tiene progresión (serie verde y sugerencias de subir peso, reps o segundos)? Solo los de fuerza.
export const hasProgression = (entry) => resolveExerciseTipo(entry) === 'fuerza'

// Filtro por tipo de la Biblioteca.
export const TIPO_FILTERS = [
  { id: 'todos',      label: 'Todos' },
  { id: 'fuerza',     label: 'Fuerza' },
  { id: 'pliometria', label: 'Pliometría' },
  { id: 'movilidad',  label: 'Movilidad' },
  { id: 'corredores', label: 'Corredores' },
]

export function matchesTipoFilter(ex, filter) {
  if (!filter || filter === 'todos') return true
  if (filter === 'corredores') return isRunnerExercise(ex)
  return getExerciseTipo(ex) === filter
}

// muscleGroups de un workout de fuerza: músculos de sus ejercicios, sin repetir y sin "Movilidad".
export const workoutMuscleGroups = (exerciseEntries) =>
  [...new Set((exerciseEntries ?? []).map(e => e?.muscle).filter(isTrainedMuscle))]
