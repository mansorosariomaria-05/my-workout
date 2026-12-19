// Nombre de un entrenamiento de fuerza (o de una rutina generada) según sus músculos. Se calcula al mostrar:
// no se guarda en Firestore.
// - "[abajo] y [arriba]". Sin arriba: dos músculos de abajo; sin abajo: dos de arriba. Un solo músculo: ese solo.
// - En cada bloque (abajo, arriba) manda el ejercicio principal: nivel A o B y multiarticular, el de más series. Los
//   isométricos, los monoarticulares, los saltos y los de nivel C o D no definen el nombre si hay un principal.
// - Sin principal: el músculo con más series directas según los metadatos (exerciseModel.js). Un ejercicio propio o no
//   clasificado suma a su músculo, si tiene uno; sin series cargadas (una rutina recién generada), cada ejercicio suma 1.
// - Core (Abdominales, Core & Estabilidad) solo aparece si no hay ningún otro músculo. Movilidad no cuenta.
// - Empates: gana el que aparece primero en la lista (el orden de la rutina). Sin ejercicios válidos: "Fuerza".
import { exercises as CATALOG, canonicalExerciseId } from '../data/exercises.js'
import { EXERCISE_METADATA } from '../data/exerciseMetadata.js'
import { gruposDeEjercicio } from './exerciseModel.js'
import { isStrengthExercise, trabajaSuCategoria } from './exerciseTipo.js'

export const LOWER_MUSCLES = ['Glúteos', 'Isquios', 'Cuádriceps', 'Abductores', 'Aductores', 'Gemelos']
export const UPPER_MUSCLES = ['Espalda', 'Pecho', 'Hombros', 'Tríceps', 'Bíceps']
export const CORE_MUSCLES  = ['Abdominales', 'Core & Estabilidad']

const POR_ID = new Map(CATALOG.map(e => [e.id, e]))
const setsOf = (e) => (Array.isArray(e?.sets) && e.sets.length > 0 ? e.sets.length : 1)
const esPrincipal = (ex) => !!ex && isStrengthExercise(ex) && ['A', 'B'].includes(ex.level) && EXERCISE_METADATA[ex.id]?.mecanica === 'multiarticular'

// Título de un entrenamiento de fuerza: el nombre guardado si se hizo desde el plan semanal (eliminado; planDia.nombre);
// si no, nombreSesion de sus ejercicios.
export const tituloFuerza = (w) => w?.planDia?.nombre || nombreSesion(w?.exercises)

// Músculos del bloque, del que define el nombre al que menos: primero los de sus ejercicios principales, por series del
// ejercicio; después los demás, por series directas.
function ordenar(lista, bloque) {
  const sumas = (pares) => {
    const series = new Map()
    for (const [m, n] of pares) if (bloque.includes(m)) series.set(m, (series.get(m) ?? 0) + n)
    return [...series.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m) // orden estable: en empate, el primero
  }
  const principales = lista.filter(x => x.principal && bloque.includes(x.muscle)).sort((a, b) => b.series - a.series).map(x => x.muscle)
  // Cada ejercicio suma a su categoría y a los otros grupos que trabaja como principales.
  const resto = sumas(lista.filter(x => bloque.includes(x.muscle)).flatMap(x => [...new Set([x.muscle, ...x.directos])].map(g => [g, x.series])))
  return [...new Set([...principales, ...resto])]
}

export function nombreSesion(exercises) {
  const lista = []
  for (const e of exercises ?? []) {
    const ex = POR_ID.get(canonicalExerciseId(e?.exerciseId ?? e?.id)) ?? null
    // Reemplazado por otro músculo: cuenta el original. Si no, el del catálogo (lo guardado puede tener el músculo viejo).
    const original = e?.originalMuscle && e.originalMuscle !== e.muscle ? e.originalMuscle : null
    const muscle = original ?? ex?.muscle ?? e?.originalMuscle ?? e?.muscle
    if (!muscle || muscle === 'Movilidad' || (ex && !trabajaSuCategoria(ex))) continue
    lista.push({ muscle, series: setsOf(e), principal: esPrincipal(ex), directos: ex ? gruposDeEjercicio(ex.id).directos : [] })
  }
  const [lower, upper, core] = [LOWER_MUSCLES, UPPER_MUSCLES, CORE_MUSCLES].map(b => ordenar(lista, b))
  const names = lower.length && upper.length ? [lower[0], upper[0]]
    : lower.length ? lower.slice(0, 2)
    : upper.length ? upper.slice(0, 2)
    : core.slice(0, 2)
  return names.length ? names.join(' y ') : 'Fuerza'
}
