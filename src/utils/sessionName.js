// Nombre de un entrenamiento de fuerza (o de una rutina generada) según sus músculos. Se calcula al mostrar:
// no se guarda en Firestore.
// - Series por músculo: músculo = originalMuscle ?? muscle; cada ejercicio suma sus series (sin series cargadas,
//   por ejemplo una rutina recién generada, suma 1). Movilidad no cuenta.
// - "[abajo con más series] y [arriba con más series]". Sin arriba: los dos de abajo con más series; sin abajo:
//   los dos de arriba. Un solo músculo: ese solo.
// - Core (Abdominales, Core & Estabilidad) solo aparece si no hay ningún otro músculo.
// - Empates: gana el que aparece primero en la lista (el orden de la rutina). Sin ejercicios válidos: "Fuerza".
export const LOWER_MUSCLES = ['Glúteos', 'Isquios', 'Cuádriceps', 'Abductores', 'Aductores', 'Gemelos']
export const UPPER_MUSCLES = ['Espalda', 'Pecho', 'Hombros', 'Tríceps', 'Bíceps']
export const CORE_MUSCLES  = ['Abdominales', 'Core & Estabilidad']

const setsOf = (e) => (Array.isArray(e?.sets) && e.sets.length > 0 ? e.sets.length : 1)

// Título de un entrenamiento de fuerza: el nombre de la sesión del plan si se hizo desde el plan (planDia.nombre);
// si no, nombreSesion de sus ejercicios.
export const tituloFuerza = (w) => w?.planDia?.nombre || nombreSesion(w?.exercises)

export function nombreSesion(exercises) {
  const series = new Map()
  const primero = new Map() // músculo → posición de su primer ejercicio
  for (const e of exercises ?? []) {
    const m = e?.originalMuscle ?? e?.muscle
    if (!m || m === 'Movilidad') continue
    if (!primero.has(m)) primero.set(m, primero.size)
    series.set(m, (series.get(m) ?? 0) + setsOf(e))
  }

  const ranked = (group) => group
    .filter(m => series.has(m))
    .sort((a, b) => series.get(b) - series.get(a) || primero.get(a) - primero.get(b))

  const lower = ranked(LOWER_MUSCLES)
  const upper = ranked(UPPER_MUSCLES)
  const core  = ranked(CORE_MUSCLES)

  const names = lower.length && upper.length ? [lower[0], upper[0]]
    : lower.length ? lower.slice(0, 2)
    : upper.length ? upper.slice(0, 2)
    : core.slice(0, 2)

  return names.length ? names.join(' y ') : 'Fuerza'
}
