// Campos opcionales del registro: lo que no se cargó se guarda como null ("sin dato"), nunca como un valor por
// defecto que después parezca real. Ver LOGICA_TECNICA.md sección 7.

const toNumber = (value) => (value === '' || value == null ? null : Number(value))

// Fatiga 1-10, o null si no se marcó.
export function fatigueToSave(value) {
  const n = toNumber(value)
  return n != null && Number.isFinite(n) && n >= 1 && n <= 10 ? n : null
}

// Minutos de una clase, o null si no se cargaron (vacío, 0 o no numérico).
export function classMinutesToSave(value) {
  const n = toNumber(value)
  return n != null && Number.isFinite(n) && n > 0 ? n : null
}

// ─── Tipo de salida (solo Running) y esfuerzo de la sesión (cardio y clase) ──────────────────────────────────
// Datos para el plan de entrenamiento. Los workouts viejos no los tienen: se leen como null (readRunType/readRpe).

export const RUN_TYPES = [
  { value: 'suave',         label: 'Rodaje suave' },
  { value: 'larga',         label: 'Salida larga' },
  { value: 'regenerativo',  label: 'Regenerativo' },
  { value: 'tempo',         label: 'Tempo / umbral' },
  { value: 'intervalos',    label: 'Intervalos' },
  { value: 'ritmo_carrera', label: 'Ritmo de carrera' },
  { value: 'competencia',   label: 'Carrera / competencia' },
]
const RUN_TYPE_VALUES = new Set(RUN_TYPES.map(t => t.value))

// Tipo de salida a guardar: solo si la actividad es Running y el valor es uno de RUN_TYPES; si no, null.
export function runTypeToSave(value, activity) {
  return activity === 'Running' && RUN_TYPE_VALUES.has(value) ? value : null
}

// Esfuerzo de la sesión (RPE) 1-10 entero, o null. Se pregunta en fuerza, cardio y clase (RpeInput). Los workouts
// viejos pueden tener fatigue (el "Cansancio general" que antes se preguntaba): ver readEsfuerzo.
export function rpeToSave(value) {
  const n = toNumber(value)
  return n != null && Number.isInteger(n) && n >= 1 && n <= 10 ? n : null
}

// Lectura tolerante para workouts guardados (viejos: sin el campo → null).
export const readRunType = (w) => (RUN_TYPE_VALUES.has(w?.runType) ? w.runType : null)
export const readRpe = (w) => rpeToSave(w?.rpe)
// Esfuerzo de un workout para los cálculos: rpe y, si no hay, fatigue (workouts viejos). null sin ninguno.
export const readEsfuerzo = (w) => readRpe(w) ?? fatigueToSave(w?.fatigue)
export const runTypeLabel = (value) => RUN_TYPES.find(t => t.value === value)?.label ?? null

// Guía de la escala de esfuerzo según el valor elegido.
export function rpeGuide(n) {
  if (n == null) return null
  if (n <= 2) return 'Muy fácil'
  if (n <= 4) return 'Fácil: podés hablar en frases completas'
  if (n <= 7) return 'Moderado a exigente: hablás con frases cortas'
  if (n <= 9) return 'Muy duro: solo palabras sueltas'
  return 'Máximo'
}

// Campos nuevos según el tipo de workout, a partir del detalle del registro (detail de WorkoutWizard).
// Cardio: runType (solo Running) y rpe. Clase y fuerza: rpe. El resto: nada.
export function sessionExtrasToSave(type, detail) {
  if (type === 'cardio') return { runType: runTypeToSave(detail?.runType, detail?.activity), rpe: rpeToSave(detail?.rpe) }
  if (type === 'clase' || type === 'fuerza') return { rpe: rpeToSave(detail?.rpe) }
  return {}
}
