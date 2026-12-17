// Serie de progreso del registro de fuerza: funciones puras.
//
// La sugerencia de progresión se aplica SOBRE UNA SERIE QUE YA EXISTE en la precarga (la que indica
// getProgressionAdvice con `setIndex`): esa serie se muestra en verde con las opciones [+ peso | + reps]. Nunca se
// agrega una fila extra. Tocar una opción aplica sus valores a la serie; si no se toca, queda (y se guarda) con
// los valores precargados.
//
// REGLA NO NEGOCIABLE: nunca se sugiere un peso menor al de la serie. Toda sugerencia es "más peso con reps
// iguales o menores" o "mismo peso con más reps". Las opciones se calculan en utils/progression.js
// (buildProgressOptions, progressOptionsForSet) y se reexportan acá.

export { buildProgressOptions, progressOptionsForSet, REPS_CAP, REPS_STEP } from './progression.js'

// Valores { weight, reps } de la opción `key` (o la de por defecto si `key` no es válida); null si no hay opciones.
export function resolveProgressValues(options, key) {
  const k = key && options?.[key] ? key : options?.defaultKey
  return k ? { key: k, ...options[k] } : null
}

// "+ Serie": agrega una serie común, copia de la última (mismo peso y reps), sin verde (sin _progress / _opt) y
// sin isExtra. Sin series: 10 reps sin peso.
export function addCommonSet(sets) {
  const list = sets ?? []
  const last = list[list.length - 1]
  return [...list, last ? { reps: last.reps ?? '', weight: last.weight ?? '' } : { reps: 10, weight: '' }]
}

// Precarga: la última sesión TAL CUAL (mismas series, pesos y reps). Las sesiones viejas que tienen series con
// `isExtra` (la fila de progreso que se agregaba antes) se precargan completas: esa marca se ignora y se quita.
export function selectPreloadSets(lastSets) {
  const sets = Array.isArray(lastSets) ? lastSets : []
  return sets.map(({ isExtra, ...rest }) => rest) // eslint-disable-line no-unused-vars
}

// Series para guardar: se quitan los flags de interfaz (_progress, _opt y los viejos _suggested / _pending) y
// `isExtra` (ya no se escribe). Las filas `_pending` de borradores viejos (fila de progreso sin tocar) se descartan.
export function cleanSetsForSave(sets) {
  return (sets ?? [])
    .filter(s => !s?._pending)
    .map(({ _progress, _opt, _suggested, _pending, isExtra, ...rest }) => rest) // eslint-disable-line no-unused-vars
}
