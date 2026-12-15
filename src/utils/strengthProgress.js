// Tarjeta Fuerza de Progreso: la mejor serie de cada ejercicio en el período contra la de antes. Funciones PURAS.
// Fórmulas en LOGICA_TECNICA.md (sección 29, "Progreso de fuerza").
//
// Las sesiones con deload: true no se comparan. Los ejercicios se agrupan como en el resto de la app (exerciseRef:
// el exerciseId del catálogo; los ids que no están en el catálogo, como las alternativas alt-…, por nombre).

import { compareWorkoutsAsc } from './workoutOrder.js'
import { exerciseRef, workoutVolume } from './progressStats.js'
import { getExerciseUnit } from './exerciseUnit.js'
import { computeDelta, DELTA_COLORS } from './delta.js'
import { diffKg, formatDeltaKg, formatKg, formatNumber, formatPct } from './format.js'
import { resolveViewPeriod } from './viewPeriod.js'

export const STRENGTH_TOP = 5          // ejercicios visibles antes de "Ver todos los ejercicios"
export const NEW_COLOR = '#9B7FD4'
export const RECORD_COLOR = '#D4AF37'

// 1RM estimado (Epley). Con 1 repetición es el propio peso.
export const estimated1RM = (weight, reps) => (reps === 1 ? weight : weight * (1 + reps / 30))

const round1 = (n) => Math.round(n * 10) / 10
const sum = (arr) => arr.reduce((a, b) => a + b, 0)
const positive = (v) => (Number(v) > 0 ? Number(v) : null) // vacío, null, 0 o no numérico → null

const beats = (a, b) => a.score > b.score || (a.score === b.score && a.weight > b.weight)

// Mejor serie según la métrica, o null si ninguna sirve: { weight, reps, score }.
//   'kg'   series con peso y reps; puntaje = 1RM estimado
//   'secs' puntaje = segundos (guardados en reps)
//   'reps' series sin peso; puntaje = repeticiones
function bestSet(sets, metric) {
  let best = null
  for (const set of sets) {
    const reps = positive(set?.reps)
    if (reps == null) continue
    const weight = positive(set?.weight)
    if (metric === 'kg' && weight == null) continue
    if (metric === 'reps' && weight != null) continue
    const candidate = { weight: weight ?? 0, reps, score: metric === 'kg' ? estimated1RM(weight, reps) : reps }
    if (!best || beats(candidate, best)) best = candidate
  }
  return best
}

// Historial por ejercicio en orden cronológico (ante empate de fecha, la lista viene en orden descendente).
// Una sesión = un workout: { date, deload, sets }.
function strengthHistory(workouts, today) {
  const list = []
  ;(workouts ?? []).forEach((w, i) => { if (w && w.type === 'fuerza' && w.date && w.date <= today && Array.isArray(w.exercises)) list.push({ w, i }) })
  list.sort((a, b) => compareWorkoutsAsc(a.w, b.w) || b.i - a.i) // mismo día: por creación

  const groups = new Map()
  for (const { w } of list) {
    const inWorkout = new Map()
    for (const e of w.exercises) {
      const ref = e ? exerciseRef(e) : null
      if (!ref) continue
      let group = groups.get(ref.key)
      if (!group) { group = { key: ref.key, sessions: [] }; groups.set(ref.key, group) }
      group.name = ref.cat?.name ?? e.name ?? group.name ?? ref.key
      group.unit = getExerciseUnit(ref.cat ?? e)
      let session = inWorkout.get(ref.key)
      if (!session) { session = { date: w.date, deload: w.deload === true, sets: [] }; inWorkout.set(ref.key, session); group.sessions.push(session) }
      if (Array.isArray(e.sets)) session.sets.push(...e.sets)
    }
  }
  return groups
}

// computeStrengthProgress(workouts, periodKey, today) →
// {
//   comparable      false en "Todo"
//   sessions        sesiones de fuerza del período, sin las de descarga
//   deloadSessions  sesiones de descarga del período (no se comparan)
//   exercises       una fila por ejercicio, ordenadas por sesiones en el período, la más reciente y nombre:
//                   { key, name, metric: 'kg'|'secs'|'reps', sessions, lastDate, status: 'better'|'same'|'worse'|'new',
//                     current, reference (o null), pct (cambio del 1RM estimado, solo 'kg'), record }
//   improved        ejercicios con status 'better'        compared  ejercicios con referencia
//   volume          { current, previous }: volumen por sesión en kg (null sin sesiones)
// }
export function computeStrengthProgress(workouts, periodKey, today) {
  const range = resolveViewPeriod(periodKey, today, workouts)
  const comparable = !!range.previous
  const within = (item, r) => item.date >= r.start && item.date <= r.end

  const exercises = []
  for (const group of strengthHistory(workouts, today).values()) {
    const normal = group.sessions.filter(s => !s.deload)
    const inPeriod = normal.filter(s => within(s, range))
    const metric = group.unit === 'secs' ? 'secs' : inPeriod.some(s => bestSet(s.sets, 'kg')) ? 'kg' : 'reps'
    const withBest = (list) => list.map(s => ({ date: s.date, best: bestSet(s.sets, metric) })).filter(s => s.best)

    const current = withBest(inPeriod)
    if (!current.length) continue
    const best = current.reduce((top, s) => (beats(s.best, top) ? s.best : top), current[0].best)

    // Referencia: la última sesión anterior al período; en "Todo", la primera registrada (si hubo más de una).
    const all = withBest(normal)
    const reference = comparable
      ? all.filter(s => s.date < range.start).at(-1)?.best ?? null
      : all.length > 1 ? all[0].best : null

    // Récord: supera todo lo hecho antes del período (las descargas también cuentan como marca previa).
    const prior = comparable ? withBest(group.sessions.filter(s => s.date < range.start)).map(s => s.best.score) : []
    const record = !!reference && prior.length > 0 && round1(best.score) > round1(Math.max(...prior))

    exercises.push({
      key: group.key, name: group.name, metric,
      sessions: current.length, lastDate: current.at(-1).date,
      status: reference ? computeDelta(best.score, reference.score).status : 'new',
      current: best, reference,
      pct: reference && metric === 'kg' ? ((best.score - reference.score) / reference.score) * 100 : null,
      record,
    })
  }
  exercises.sort((a, b) => b.sessions - a.sessions || b.lastDate.localeCompare(a.lastDate) || a.name.localeCompare(b.name))

  const fuerza = (workouts ?? []).filter(w => w && w.type === 'fuerza' && w.date && w.date <= today)
  const periodSessions = fuerza.filter(w => within(w, range))
  const normalSessions = periodSessions.filter(w => w.deload !== true)
  const previousSessions = comparable ? fuerza.filter(w => w.deload !== true && within(w, range.previous)) : []
  const perSession = (list) => (list.length ? Math.round(sum(list.map(workoutVolume)) / list.length) : null)

  return {
    comparable,
    sessions: normalSessions.length,
    deloadSessions: periodSessions.length - normalSessions.length,
    exercises,
    improved: exercises.filter(e => e.status === 'better').length,
    compared: exercises.filter(e => e.status !== 'new').length,
    volume: { current: perSession(normalSessions), previous: perSession(previousSessions) },
  }
}

// ─── Textos ──────────────────────────────────────────────────────────────────

const exercisesText = (n) => `${formatNumber(n)} ${n === 1 ? 'ejercicio' : 'ejercicios'}`

export function strengthHeadline({ exercises, improved, compared }) {
  if (improved > 0) return `Mejoraste en ${formatNumber(improved)} de ${exercisesText(compared)}`
  if (compared > 0) return `Mantuviste tu nivel en ${exercisesText(compared)}`
  const n = exercises.length
  if (n > 0) return `${exercisesText(n)} ${n === 1 ? 'nuevo' : 'nuevos'} en este período`
  return 'Todavía no hay series completas para comparar'
}

// "40 kg × 10" · "45 seg" · "12 reps"
export function setSummary(set, metric) {
  if (metric === 'kg') return `${formatKg(set.weight)} × ${formatNumber(set.reps)}`
  return `${formatNumber(set.reps)} ${metric === 'secs' ? 'seg' : 'reps'}`
}

const arrowOf = (n) => (n > 0 ? '↑' : '↓')
const signed = (n) => `${n > 0 ? '+' : '−'}${formatNumber(Math.abs(n))}`

// El cambio que se muestra a la derecha de cada fila: { main, sub, color }. La flecha dice para dónde fue el número
// mostrado (peso, reps o segundos); el color, si el ejercicio mejoró (1RM estimado, o segundos/reps).
export function describeChange({ status, metric, current, reference, pct }) {
  if (status === 'new') return { main: 'Nuevo', sub: null, color: NEW_COLOR }
  if (status === 'same') return { main: '= Igual', sub: null, color: DELTA_COLORS.same }
  const color = computeDelta(current.score, reference.score).color

  const kg = metric === 'kg' ? diffKg(current.weight, reference.weight) : 0
  if (kg !== 0) return { main: `${arrowOf(kg)} ${formatDeltaKg(kg)}`, sub: formatPct(pct), color }

  const reps = current.reps - reference.reps
  const unit = metric === 'secs' ? 'seg' : Math.abs(reps) === 1 ? 'rep' : 'reps'
  return { main: `${arrowOf(reps)} ${signed(reps)} ${unit}`, sub: metric === 'kg' ? 'mismo peso' : null, color }
}
