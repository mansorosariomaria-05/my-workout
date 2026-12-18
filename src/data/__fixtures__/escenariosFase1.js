// Catálogo y consejos de progresión de la Fase 1. fase1.json guarda su resultado calculado con el CÓDIGO del commit 44abfe3
// (exportado aparte con git archive, no con el actual) y exerciseMetadata.test.js lo compara. Solo para tests.
import { exercises } from '../exercises.js'
import { getProgressionAdvice } from '../../utils/progression.js'
import { getExerciseUnit } from '../../utils/exerciseUnit.js'

export function calcularFase1() {
  const pasadas = [{ date: '2026-12-10', sets: Array(3).fill({ reps: 12, weight: 20 }) }, { date: '2026-12-03', sets: Array(3).fill({ reps: 12, weight: 20 }) }]
  return JSON.parse(JSON.stringify({
    catalogo: Object.fromEntries(exercises.map(e => [e.id, e])),
    progresion: Object.fromEntries(exercises.map(e => [e.id, getProgressionAdvice(e.id, e.name, e.level, pasadas, [], e.equip, null, getExerciseUnit(e))])),
  }))
}

// Diferencias entre dos resultados, una por dato: "2 días › jue › rutina › ids › 3: esp_05 → esp_06". [] si son iguales.
export function diferencias(antes, ahora, camino = []) {
  const esObjeto = (x) => x !== null && typeof x === 'object'
  if (esObjeto(antes) && esObjeto(ahora)) {
    return [...new Set([...Object.keys(antes), ...Object.keys(ahora)])].flatMap(k => diferencias(antes[k], ahora[k], [...camino, k]))
  }
  const texto = (x) => (x === undefined ? 'nada' : typeof x === 'string' ? x : JSON.stringify(x))
  return Object.is(antes, ahora) ? [] : [`${camino.join(' › ')}: ${texto(antes)} → ${texto(ahora)}`]
}
