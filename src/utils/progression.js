import { getNextWeight, getEquipCategory, floorWeight } from './weights.js'
import { getExerciseUnit } from './exerciseUnit.js'
import { hasProgression } from './exerciseTipo.js'
import { compareWorkoutsDesc } from './workoutOrder.js'
import { readEsfuerzo } from './optionalFields.js'

// El descanso entre series ya no depende del objetivo: lo decide utils/superseries.js (descansoPorDefecto).

// ─── Doble progresión ─────────────────────────────────────────────────────────

// Rango de reps "realista" por nivel de ejercicio. repsThreshold (umbral para subir peso) = max de este rango.
export const REP_RANGES = {
  A: { min: 6,  max: 10 },
  B: { min: 6,  max: 10 },
  C: { min: 10, max: 15 },
  D: { min: 10, max: 15 },
}

const numW = (s) => Number(s?.weight) || 0
const numR = (s) => Number(s?.reps) || 0
const avgOf = (arr, fn) => arr.reduce((acc, x) => acc + fn(x), 0) / arr.length

// Series de aproximación: las del PRINCIPIO de la sesión con peso ≤ 80 % del más alto de esa sesión. No cuentan
// para el progreso ni reciben sugerencia. Devuelve el índice de la primera serie de trabajo (las de trabajo son
// todas las que siguen). Sin peso cargado no hay aproximación. Ej.: 17·23·23 → 1 (aproximación 17, trabajo 23·23).
export const APPROACH_RATIO = 0.8
export function workingSetsStart(sets) {
  const list = sets ?? []
  const maxW = Math.max(0, ...list.map(numW))
  if (maxW <= 0) return 0
  let k = 0
  while (k < list.length && numW(list[k]) <= APPROACH_RATIO * maxW) k++
  return k
}

// Forma de las series de trabajo:
//   'fixed'  → todas con el mismo peso;
//   'ladder' → escalera en curso: de menor a mayor peso y la más pesada no está en todas;
//   'mixed'  → cualquier otra (p. ej. 25·23·21): se usa el promedio.
export function workingPattern(working) {
  const ws = (working ?? []).map(numW)
  if (ws.length < 2 || ws.every(w => w === ws[0])) return 'fixed'
  return ws.every((w, i) => i === 0 || w >= ws[i - 1]) ? 'ladder' : 'mixed'
}

// Fórmula de Epley: estima cuántas reps rendirían a newWeight dado un desempeño previo (prevWeight, prevReps).
export function estimateRepsAtWeight(prevWeight, prevReps, newWeight) {
  if (!prevWeight || !newWeight) return prevReps
  const oneRM = prevWeight * (1 + prevReps / 30)
  // +1e-9: corrige el error de punto flotante de JS (ej. 24 puede representarse como 23.999999999999996)
  // que haría que Math.floor redondee un resultado matemáticamente entero hacia el entero anterior.
  return Math.floor(30 * (oneRM / newWeight - 1) + 1e-9)
}

// Reps extra exigidas antes de subir de peso cuando el próximo salto disponible es proporcionalmente grande
// (típico con mancuernas livianas: los escalones fijos de la sala pesan relativamente más cuanto menor es el peso actual).
export function getJumpRepBonus(currentWeight, nextWeight) {
  if (!currentWeight || !nextWeight) return 0
  const jump = (nextWeight - currentWeight) / currentWeight
  if (jump <= 0.15) return 0
  if (jump <= 0.25) return 2
  return 4
}

// ─── Progresión de ejercicios en SEGUNDOS (unit 'secs') ───────────────────────────────────────────
// No usa umbrales de reps ni Epley (los segundos viven en el campo "reps" pero no son repeticiones):
//   · por defecto: mantener el peso y sumar +5 seg a cada serie respecto de la última sesión;
//   · con peso: si en las DOS últimas sesiones, al mismo peso, el promedio de segundos llegó a 60 o más,
//     sugerir subir el peso (siguiente escalón) y volver a 30 seg.
export const SECS_STEP          = 5
export const SECS_WEIGHT_TARGET = 60
export const SECS_RESET         = 30

function getSecsAdvice(sessionHistory, learnedWeights, equip, returnState, level) {
  const all1 = sessionHistory[0].sets
  const start1 = workingSetsStart(all1)
  const sets1 = all1.slice(start1)
  const avgSecs1      = avgOf(sets1, numR)
  const currentWeight = avgOf(sets1, numW)
  const returnActive  = !!returnState?.active
  const medicalReturn = returnActive && (returnState.motivo === 'enfermedad' || returnState.motivo === 'lesion')
  const returnMeta    = returnActive ? { returnActive: true, preGapLevel: returnState.preGapLevel } : {}
  const base = { unit: 'secs', pattern: 'fixed', currentWeight, workingStart: start1 }

  if (avgSecs1 <= 0) return { hasHistory: true, suggest: false, ...base, ...returnMeta }

  // La sugerencia va sobre la ÚLTIMA serie (nunca agrega una fila).
  const withTarget = (advice) => {
    const setIndex = all1.length - 1
    const options = progressOptionsForSet({ sets: all1, index: setIndex, advice, level, equip, learnedWeights, unit: 'secs' })
    return { ...advice, setIndex: options.defaultKey ? setIndex : null, options }
  }

  const all2 = sessionHistory[1]?.sets
  if (currentWeight > 0 && all2?.length) {
    const sets2 = all2.slice(workingSetsStart(all2))
    const avgSecs2 = avgOf(sets2, numR)
    const avgWt2   = avgOf(sets2, numW)
    if (Math.abs(currentWeight - avgWt2) < 0.5 && avgSecs1 >= SECS_WEIGHT_TARGET && avgSecs2 >= SECS_WEIGHT_TARGET) {
      let newWeight = getNextWeight(currentWeight, learnedWeights, getEquipCategory(equip))
      if (returnActive && !medicalReturn && returnState.preGapLevel > 0) newWeight = Math.min(newWeight, returnState.preGapLevel)
      if (newWeight > currentWeight) {
        return withTarget({ hasHistory: true, suggest: true, suggestType: 'weight_secs', newWeight, resetSecs: SECS_RESET, ...base, ...returnMeta })
      }
    }
  }
  return withTarget({ hasHistory: true, suggest: true, suggestType: 'secs', addSecs: SECS_STEP, ...base, ...returnMeta })
}

// ─── Freno por esfuerzo ───────────────────────────────────────────────────────────────────────────────
// Si la última sesión de fuerza (cualquier ejercicio) tuvo esfuerzo 9 o 10 (rpe; en workouts viejos, fatigue), no se
// ofrece '+ peso': solo '+ reps' (o '+ seg'), o nada si no aplica.
export const FRENO_ESFUERZO = 9
export const TEXTO_FRENO = 'Tu última sesión fue muy exigente: hoy sumá repeticiones'
export const hayFreno = (ultimoEsfuerzo) => Number.isFinite(ultimoEsfuerzo) && ultimoEsfuerzo >= FRENO_ESFUERZO

// Esfuerzo de la última sesión de fuerza real (hasta `today`): rpe y, si no hay, fatigue; null si no se marcó.
export function esfuerzoUltimaFuerza(workouts, today = null) {
  const ult = (workouts ?? [])
    .filter(w => w?.type === 'fuerza' && w.date && (!today || w.date <= today))
    .sort(compareWorkoutsDesc)[0]
  return ult ? readEsfuerzo(ult) : null
}

// ─── Opciones de la serie de progreso ([+ peso | + reps]) ──────────────────────────────────────────────// REGLA NO NEGOCIABLE: nunca se sugiere un peso menor al de la serie sobre la que se aplica la sugerencia (que en
// una escalera o en series fijas ya es ≥ la serie anterior). Toda sugerencia es "más peso con reps iguales o
// menores" o "mismo peso con más reps".
export const REPS_CAP = 25
export const REPS_STEP = 2

const round2 = (n) => Math.round(n * 100) / 100
const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

// buildProgressOptions({ lastSet, level, equip, learnedWeights, unit, advice }): opciones calculadas a partir de
// UNA serie { reps, weight } (la que recibe la sugerencia).
//   · '+ peso': getNextWeight(peso de la serie) (en modo regreso, topado en el nivel previo al parate); reps por
//     Epley entre repsMin y las reps de esa serie. En segundos: vuelve a SECS_RESET (sin pasar los de la serie).
//   · '+ reps': EXACTAMENTE el mismo peso, reps + 2 (segundos: + 5). Tope REPS_CAP (25) en repeticiones.
// '+ peso' solo si el peso calculado es estrictamente mayor; sin peso cargado solo hay '+ reps'.
// → { weight: { weight, reps } | null, reps: { weight, reps } | null, defaultKey: 'weight' | 'reps' | null }
export function buildProgressOptions({ lastSet, level, equip, learnedWeights = [], unit = 'reps', advice = null } = {}) {
  const none = { weight: null, reps: null, defaultKey: null }
  const lastWeight = numW(lastSet)
  const lastReps = numR(lastSet)
  if (!(lastReps > 0)) return none

  let weightOpt = null
  if (lastWeight > 0) {
    let next = getNextWeight(lastWeight, learnedWeights, getEquipCategory(equip))
    if (advice?.suggest && advice.useReturnRule && advice.preGapLevel != null) {
      // Modo regreso: sube hacia el nivel previo al parate, sin pasarlo
      next = Math.min(advice.preGapLevel, Math.max(next, floorWeight(lastWeight * 1.10, learnedWeights)))
    }
    next = round2(next)
    if (next > lastWeight + 1e-9) {
      const reps = unit === 'secs'
        ? Math.min(advice?.resetSecs ?? SECS_RESET, lastReps)
        : clamp(estimateRepsAtWeight(lastWeight, lastReps, next), (REP_RANGES[level] ?? REP_RANGES.D).min, lastReps)
      weightOpt = { weight: next, reps }
    }
  }

  let repsOpt = null
  const nextReps = lastReps + (unit === 'secs' ? SECS_STEP : REPS_STEP)
  if (unit === 'secs' || nextReps <= REPS_CAP) repsOpt = { weight: lastSet.weight ?? '', reps: nextReps }

  const prefersWeight = !!(advice?.suggest && (advice.suggestType === 'weight' || advice.suggestType === 'weight_secs'))
  const defaultKey = prefersWeight && weightOpt ? 'weight' : repsOpt ? 'reps' : weightOpt ? 'weight' : null
  return { weight: weightOpt, reps: repsOpt, defaultKey }
}

// Opciones para la serie `index` de `sets` según el consejo. En una escalera ('ladder'), '+ peso' sube la serie al
// peso de la siguiente (W') con las reps más bajas que hicieron las series con W'; '+ reps' es mismo peso + 2.
// En los demás casos, buildProgressOptions sobre esa serie. Se usa con el historial (getProgressionAdvice) y con
// la serie precargada del registro (que es la misma sesión, salvo una reducción de regreso).
// Series sin orden ('mixed', p. ej. 25·23·21): '+ peso' sube la serie al menos hasta el peso de la serie de trabajo
// anterior (21 → 23), nunca por debajo. Con advice.freno no hay '+ peso'.
export function progressOptionsForSet(args) {
  const res = progressOptionsSinFreno(args)
  if (!args.advice?.freno || !res.weight) return res
  return { weight: null, reps: res.reps, defaultKey: res.reps ? 'reps' : null }
}

function progressOptionsSinFreno({ sets, index, advice, level, equip, learnedWeights = [], unit = 'reps' }) {
  const target = sets?.[index]
  if (!target) return { weight: null, reps: null, defaultKey: null }
  if (advice?.pattern !== 'ladder') {
    const res = buildProgressOptions({ lastSet: target, level, equip, learnedWeights, unit, advice })
    const prevW = index - 1 >= (advice?.workingStart ?? 0) ? numW(sets[index - 1]) : 0
    if (advice?.pattern === 'mixed' && unit !== 'secs' && res.weight && prevW > res.weight.weight + 1e-9) {
      const reps = clamp(estimateRepsAtWeight(numW(target), numR(target), prevW), (REP_RANGES[level] ?? REP_RANGES.D).min, numR(target))
      return { ...res, weight: { weight: round2(prevW), reps } }
    }
    return res
  }
  const heavyW = numW(sets[index + 1])
  const heavy = sets.slice(index + 1).filter(s => numW(s) === heavyW)
  const heavyReps = heavy.length ? Math.min(...heavy.map(numR)) : 0
  const weightOpt = heavyW > numW(target) + 1e-9 && heavyReps > 0 ? { weight: sets[index + 1].weight, reps: heavyReps } : null
  const nextReps = numR(target) + REPS_STEP
  const repsOpt = numR(target) > 0 && nextReps <= REPS_CAP ? { weight: target.weight ?? '', reps: nextReps } : null
  return { weight: weightOpt, reps: repsOpt, defaultKey: weightOpt ? 'weight' : repsOpt ? 'reps' : null }
}

// sessionHistory: [{date, sets: [{reps, weight}], fatigue}, ...]
// learnedWeights: pesos distintos > 0 usados históricamente en este ejercicio (ver useWorkouts.getLearnedWeights)
// equip: campo `equip` del ejercicio (string crudo de exercises.js)
// returnState: resultado de getReturnState (utils/reentry.js) o null — cuando `active` es true y el
// motivo del parate no fue enfermedad/lesión, alcanzar el umbral con la ÚLTIMA sesión sola (sin
// bono de salto) alcanza para sugerir subir, y el techo de la sugerencia es preGapLevel (no se
// sugiere pasar de largo el peso que se manejaba antes del parate en un solo salto).
// unit: 'reps' | 'secs' (opcional; si no viene se resuelve con getExerciseUnit por id/nombre).
// opciones.ultimoEsfuerzo: esfuerzo de la última sesión de fuerza (esfuerzoUltimaFuerza). Con 9 o 10 hay freno: no se
// ofrece '+ peso' (suggestType pasa a 'reps' / 'secs', freno: true, y frenado: true si había '+ peso' para ofrecer).
// Además del consejo, devuelve `setIndex` (a qué serie de la última sesión —es decir, de la precarga— se aplica la
// sugerencia; null si no hay) y `options` ({ weight, reps, defaultKey }: los valores de cada opción).
export function getProgressionAdvice(exerciseId, exerciseName, level, sessionHistory, learnedWeights = [], equip = '', returnState = null, unit = null, opciones = {}) {
  const advice = progressionAdviceSinFreno(exerciseId, exerciseName, level, sessionHistory, learnedWeights, equip, returnState, unit)
  if (!hayFreno(opciones?.ultimoEsfuerzo) || !advice.suggest) return advice
  const frenado = !!advice.options?.weight
  const options = { weight: null, reps: advice.options?.reps ?? null, defaultKey: advice.options?.reps ? 'reps' : null }
  const suggestType = advice.suggestType === 'weight_secs' ? 'secs' : advice.suggestType === 'weight' ? 'reps' : advice.suggestType
  const { newWeight, resetSecs, ...resto } = advice // eslint-disable-line no-unused-vars
  return {
    ...resto, suggestType, ...(suggestType === 'secs' ? { addSecs: SECS_STEP } : {}),
    freno: true, frenado, options, setIndex: options.defaultKey ? advice.setIndex : null,
  }
}

function progressionAdviceSinFreno(exerciseId, exerciseName, level, sessionHistory, learnedWeights, equip, returnState, unit) {
  // Pliometría y movilidad no tienen progresión: ni serie verde ni sugerencias de subir peso, reps o segundos.
  // La precarga desde el historial no depende de esto.
  if (!hasProgression({ exerciseId, name: exerciseName })) {
    return { hasHistory: !!sessionHistory?.[0]?.sets?.length, suggest: false, noProgression: true }
  }
  if (!sessionHistory?.length || !sessionHistory[0]?.sets?.length) {
    return { hasHistory: false, suggest: false }
  }

  const exUnit = unit ?? getExerciseUnit({ exerciseId, name: exerciseName })
  if (exUnit === 'secs') return getSecsAdvice(sessionHistory, learnedWeights, equip, returnState, level)

  const { min: repsMin, max: repsThreshold } = REP_RANGES[level] ?? REP_RANGES.D
  const equipCategory = getEquipCategory(equip)

  // Última sesión: series de aproximación (no cuentan) + series de trabajo.
  const all1 = sessionHistory[0].sets
  const workingStart = workingSetsStart(all1)
  const sets1 = all1.slice(workingStart)
  const pattern = workingPattern(sets1)

  const returnActive  = !!returnState?.active
  const medicalReturn = returnActive && (returnState.motivo === 'enfermedad' || returnState.motivo === 'lesion')
  const useReturnRule = returnActive && !medicalReturn // motivo médico -> regla normal de 2 sesiones, por precaución
  const returnMeta = returnActive ? { returnActive: true, preGapLevel: returnState.preGapLevel } : {}

  // La sugerencia se aplica sobre una serie que ya existe (índice en la última sesión = en la precarga).
  const withTarget = (advice, setIndex) => {
    const options = progressOptionsForSet({ sets: all1, index: setIndex, advice, level, equip, learnedWeights, unit: 'reps' })
    return { ...advice, setIndex: options.defaultKey ? setIndex : null, options }
  }

  // ── Regla 3: escalera en curso (de menor a mayor y la más pesada, W', no está en todas) ──────────────────
  // Si TODAS las series con W' llegaron al mínimo del rango, se sube a W' la ÚLTIMA serie de trabajo que todavía
  // tiene menos peso, con las reps más bajas de las series con W'. Alcanza 1 sesión (también fuera del regreso).
  if (pattern === 'ladder') {
    const ladderWeight = Math.max(...sets1.map(numW))
    const heavy = sets1.filter(s => numW(s) === ladderWeight)
    const base = { pattern, repsThreshold, repsMin, ladderWeight, currentWeight: ladderWeight, useReturnRule, workingStart }
    if (!heavy.every(s => numR(s) >= repsMin)) return { hasHistory: true, suggest: false, ...base, ...returnMeta }
    let lighterIdx = sets1.length - 1
    while (lighterIdx > 0 && numW(sets1[lighterIdx]) >= ladderWeight) lighterIdx--
    return withTarget({
      hasHistory: true, suggest: true, suggestType: 'weight', newWeight: ladderWeight,
      ladderReps: Math.min(...heavy.map(numR)), ...base, ...returnMeta,
    }, workingStart + lighterIdx)
  }

  // ── Regla 2 (y 5): doble progresión con el promedio de las series de trabajo ────────────────────────────
  // Todas con el mismo peso W ('fixed') o sin orden ('mixed', se usa el peso promedio). La sugerencia va en la
  // ÚLTIMA serie de trabajo.
  const currentWeight = avgOf(sets1, numW)
  const nextWeight = getNextWeight(currentWeight, learnedWeights, equipCategory)
  const jumpBonus = useReturnRule ? 0 : getJumpRepBonus(currentWeight, nextWeight)
  const effectiveThreshold = repsThreshold + jumpBonus
  const base = { pattern, repsThreshold, repsMin, effectiveThreshold, jumpBonus, nextWeight, useReturnRule, workingStart }
  const lastIndex = all1.length - 1

  const avgReps1 = avgOf(sets1, numR)
  let hitThreshold
  if (useReturnRule) {
    hitThreshold = avgReps1 >= effectiveThreshold // modo regreso: 1 sola sesión (la última) alcanza
  } else {
    const all2 = sessionHistory[1]?.sets
    if (!all2?.length) return { hasHistory: true, suggest: false, ...base, ...returnMeta }
    const sets2 = all2.slice(workingSetsStart(all2))
    hitThreshold = Math.abs(currentWeight - avgOf(sets2, numW)) < 0.5
      && avgReps1 >= effectiveThreshold && avgOf(sets2, numR) >= effectiveThreshold
  }

  if (!hitThreshold) return { hasHistory: true, suggest: false, ...base, ...returnMeta }

  if (equipCategory === 'bodyweight' && currentWeight === 0) {
    return withTarget({
      hasHistory: true, suggest: true, suggestType: 'reps', currentWeight: 0, ...base, ...returnMeta,
    }, lastIndex)
  }

  if (currentWeight <= 0) return { hasHistory: true, suggest: false, ...base, ...returnMeta }

  let newWeight = nextWeight
  if (useReturnRule) {
    const floorBased = floorWeight(currentWeight * 1.10, learnedWeights)
    newWeight = Math.min(returnState.preGapLevel, Math.max(nextWeight, floorBased))
  }

  return withTarget({
    hasHistory: true, suggest: true, suggestType: 'weight', currentWeight, newWeight, ...base, ...returnMeta,
  }, lastIndex)
}
