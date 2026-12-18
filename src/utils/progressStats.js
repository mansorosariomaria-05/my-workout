// Módulo único de cálculos de la sección Progreso. Funciones PURAS (sin React ni Firestore): reciben
// workouts, el catálogo de ejercicios y el perfil, y devuelven datos listos para mostrar.
// Cada métrica, con su fórmula exacta, está documentada en LOGICA_TECNICA.md (sección 26).
//
// Convenciones:
//   · Solo cuentan los workouts REAL_WORKOUT_TYPES (fuerza, cardio, clase, tabata) con fecha.
//   · Semanas de lunes a domingo. Todas las fechas son 'YYYY-MM-DD' (sin zona horaria).
//   · "Sin dato" (ausente, null, '' o 0 en duraciones) NUNCA cuenta como 0.
//   · Los ejercicios se agrupan por id del catálogo; si el id no está en el catálogo, por nombre
//     normalizado (así las alternativas alt-… no fragmentan el historial).

import { compareWorkoutsAsc } from './workoutOrder.js'
import { exercises as DEFAULT_CATALOG, canonicalExerciseId } from '../data/exercises.js'
import { REAL_WORKOUT_TYPES, diasPorSemana, minimoSemana } from './streak.js'
import { getExerciseUnit } from './exerciseUnit.js'
import { getSessionDurationSeconds } from './sessionDuration.js'
import { getEffectiveDurationSeconds } from './cardio.js'
import { getTodayLocal } from './dates.js'
import { formatScore } from './format.js'
import { readRpe } from './optionalFields.js'
import { addDays, mondayOf, monthOf } from './weeks.js'

const REAL = new Set(REAL_WORKOUT_TYPES)

export const MIN_SESSIONS_MAYOR_PROGRESO = 3  // un ejercicio necesita al menos 3 sesiones con dato
export const FATIGUE_HIGH_THRESHOLD = 7       // promedio de las últimas 2 semanas ≥ 7 → "alto"
export const FATIGUE_MIN_RECORDS = 3          // mínimo de registros en esas 2 semanas
export const FATIGUE_WEEKS = 2
export const DEFAULT_WEEKLY_GOAL = 3          // respaldo si el perfil no tiene diasSemana

// ─── Utilidades ──────────────────────────────────────────────────────────────

export const round1 = (x) => Math.round(x * 10) / 10
const round2 = (x) => Math.round(x * 100) / 100
const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length

// Variación % = (actual − anterior) / anterior × 100, redondeada. null si falta alguno o el anterior es 0.
export function pctChange(current, previous) {
  if (current == null || previous == null || !(previous > 0)) return null
  return Math.round(((current - previous) / previous) * 100)
}

// Objetivo semanal (días): profile.diasSemana, o 3 si no existe.
export function getWeeklyGoal(profile) {
  const n = Number(profile?.diasSemana)
  return Number.isFinite(n) && n >= 1 ? n : DEFAULT_WEEKLY_GOAL
}

export const normalizeName = (name) =>
  String(name ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

const realWorkouts = (workouts, today) =>
  (workouts ?? []).filter(w => w && w.date && REAL.has(w.type) && (!today || w.date <= today))

// ─── Catálogo y agrupación de ejercicios ─────────────────────────────────────

const catalogIndexCache = new WeakMap()
function getCatalogIndex(catalog) {
  let idx = catalogIndexCache.get(catalog)
  if (!idx) {
    idx = { byId: new Map(), byName: new Map() }
    catalog.forEach(e => { idx.byId.set(e.id, e); if (!idx.byName.has(normalizeName(e.name))) idx.byName.set(normalizeName(e.name), e) })
    catalogIndexCache.set(catalog, idx)
  }
  return idx
}

// Clave de agrupación: id del catálogo; si no, nombre normalizado (y si el nombre coincide con un ejercicio
// del catálogo, ese id); si no hay ni nombre, el id crudo; si no hay nada, null.
function groupRef(entry, idx) {
  let id = entry.exerciseId
  // Defensa: un id de ejercicio fusionado que llegara sin normalizar (EXERCISE_ALIASES) se agrupa con su canónico.
  if (id != null && !idx.byId.has(id)) { const c = canonicalExerciseId(id); if (c !== id && idx.byId.has(c)) id = c }
  if (id != null && idx.byId.has(id)) return { key: id, cat: idx.byId.get(id) }
  const n = normalizeName(entry.name)
  if (n) {
    const cat = idx.byName.get(n)
    return cat ? { key: cat.id, cat } : { key: 'name:' + n, cat: null }
  }
  return id != null ? { key: 'id:' + id, cat: null } : null
}

// Clave y ficha de catálogo de un ejercicio guardado (la agrupación de groupExercises): { key, cat } o null.
export const exerciseRef = (entry, catalog = DEFAULT_CATALOG) => groupRef(entry, getCatalogIndex(catalog))

const validUnit = (u) => (u === 'secs' ? 'secs' : 'reps')

// Agrupa el historial de fuerza por ejercicio. Cada grupo tiene sus sesiones en orden cronológico
// (fecha ascendente; ante empate de fecha se asume la lista en orden descendente, como la entrega el
// proveedor, así que el elemento de más abajo es el más viejo). Una sesión = un workout (si el mismo
// ejercicio aparece dos veces en un workout se fusiona).
export function groupExercises(workouts, catalog = DEFAULT_CATALOG) {
  const idx = getCatalogIndex(catalog)
  const fuerza = []
  ;(workouts ?? []).forEach((w, i) => { if (w && w.type === 'fuerza' && w.date && Array.isArray(w.exercises)) fuerza.push({ w, i }) })
  fuerza.sort((a, b) => compareWorkoutsAsc(a.w, b.w) || b.i - a.i) // mismo día: por creación

  const groups = new Map()
  for (const { w } of fuerza) {
    const inWorkout = new Map()
    for (const e of w.exercises) {
      if (!e) continue
      const ref = groupRef(e, idx)
      if (!ref) continue
      let g = groups.get(ref.key)
      if (!g) { g = { key: ref.key, catalogId: ref.cat?.id ?? null, name: ref.cat?.name ?? e.name ?? ref.key, unit: 'reps', lastEntry: e, sessions: [] }; groups.set(ref.key, g) }
      if (!ref.cat && e.name) g.name = e.name
      g.lastEntry = e
      let s = inWorkout.get(ref.key)
      if (!s) { s = { date: w.date, maxWeight: 0, maxReps: 0, validSets: 0, secsByWeight: new Map() }; inWorkout.set(ref.key, s); g.sessions.push(s) }
      for (const set of Array.isArray(e.sets) ? e.sets : []) {
        const kg = Number(set?.weight) || 0
        const reps = Number(set?.reps) || 0
        if (kg > s.maxWeight) s.maxWeight = kg
        if (reps > s.maxReps) s.maxReps = reps
        if (reps > 0) {
          s.validSets += 1
          if (reps > (s.secsByWeight.get(kg) ?? 0)) s.secsByWeight.set(kg, reps)
        }
      }
    }
  }
  for (const g of groups.values()) {
    const cat = g.catalogId ? idx.byId.get(g.catalogId) : null
    g.unit = cat ? validUnit(cat.unit) : getExerciseUnit(g.lastEntry)
  }
  return groups
}

const sessionHasData = (s) => s.maxWeight > 0 || s.validSets > 0

// Métrica principal de un ejercicio: kg si alguna vez tuvo peso > 0; si no, segundos si su unit es 'secs';
// si no, repeticiones. Devuelve { metric, unit, valueOf(sesión) }.
function mainMetric(g) {
  if (g.sessions.some(s => s.maxWeight > 0)) return { metric: 'kg', unit: 'kg', valueOf: (s) => s.maxWeight }
  if (g.unit === 'secs') return { metric: 'secs', unit: 'seg', valueOf: (s) => s.maxReps }
  return { metric: 'reps', unit: 'reps', valueOf: (s) => s.maxReps }
}

// ─── Récords (fuente única) ──────────────────────────────────────────────────

// Récord = la mejor marca de una sesión (en la métrica principal del ejercicio) que SUPERA estrictamente la
// mejor marca previa de ese ejercicio. La primera sesión con valor > 0 es la base y no cuenta.
// Devuelve { events, total, last, mostRecords, distinctExercises, byExercise }.
export function computeRecords(workouts, catalog = DEFAULT_CATALOG) {
  const groups = groupExercises(workouts, catalog)
  const events = []
  for (const g of groups.values()) {
    const { unit, valueOf } = mainMetric(g)
    let best = null
    for (const s of g.sessions) {
      const v = valueOf(s)
      if (!(v > 0)) continue
      if (best == null) { best = v; continue }
      if (v > best) {
        events.push({ exerciseKey: g.key, exerciseId: g.catalogId, name: g.name, date: s.date, previous: best, value: v, unit })
        best = v
      }
    }
  }
  events.sort((a, b) => a.date.localeCompare(b.date))

  const counts = new Map()
  events.forEach(e => {
    const c = counts.get(e.exerciseKey) ?? { exerciseKey: e.exerciseKey, name: e.name, count: 0, lastDate: e.date }
    c.count += 1; c.lastDate = e.date
    counts.set(e.exerciseKey, c)
  })
  const byExercise = [...counts.values()].sort((a, b) => b.count - a.count || b.lastDate.localeCompare(a.lastDate) || a.name.localeCompare(b.name))
  return {
    events,
    total: events.length,
    last: events.length ? events[events.length - 1] : null,
    mostRecords: byExercise[0] ?? null,
    distinctExercises: byExercise.length,
    byExercise,
  }
}

// ─── Mayor progreso ──────────────────────────────────────────────────────────

// Primera marca contra la MEJOR marca (misma métrica principal), solo ejercicios con al menos 3 sesiones con
// dato. % = (mejor − primera) / primera × 100, redondeado. Ranking por % (empate: más sesiones, luego nombre).
// `top` = el primero del ranking con % > 0 (o null).
export function computeMayorProgreso(workouts, catalog = DEFAULT_CATALOG) {
  const groups = groupExercises(workouts, catalog)
  const ranking = []
  for (const g of groups.values()) {
    const { unit, valueOf } = mainMetric(g)
    const withValue = g.sessions.filter(s => valueOf(s) > 0)
    if (withValue.length < MIN_SESSIONS_MAYOR_PROGRESO) continue
    const first = withValue[0]
    let best = first
    for (const s of withValue) if (valueOf(s) > valueOf(best)) best = s
    const firstValue = valueOf(first), bestValue = valueOf(best)
    ranking.push({
      exerciseKey: g.key, exerciseId: g.catalogId, name: g.name, unit,
      firstValue, firstDate: first.date, bestValue, bestDate: best.date,
      pct: Math.round(((bestValue - firstValue) / firstValue) * 100),
      sessions: withValue.length,
    })
  }
  ranking.sort((a, b) => b.pct - a.pct || b.sessions - a.sessions || a.name.localeCompare(b.name))
  return { ranking, top: ranking.find(r => r.pct > 0) ?? null }
}

// ─── Más trabajado ───────────────────────────────────────────────────────────

// Sesiones por ejercicio (todos, incluidos los sin peso y en segundos), con primera y última fecha y total de
// series (series con repeticiones o segundos > 0). Ranking: más sesiones, luego más series, luego nombre.
export function computeMasTrabajado(workouts, catalog = DEFAULT_CATALOG) {
  const groups = groupExercises(workouts, catalog)
  const ranking = []
  for (const g of groups.values()) {
    const sessions = g.sessions.filter(sessionHasData)
    if (!sessions.length) continue
    ranking.push({
      exerciseKey: g.key, exerciseId: g.catalogId, name: g.name, unit: g.unit === 'secs' ? 'seg' : 'reps',
      sessions: sessions.length, firstDate: sessions[0].date, lastDate: sessions[sessions.length - 1].date,
      totalSets: sessions.reduce((a, s) => a + s.validSets, 0),
    })
  }
  ranking.sort((a, b) => b.sessions - a.sessions || b.totalSets - a.totalSets || a.name.localeCompare(b.name))
  return { ranking, top: ranking[0] ?? null }
}

// ─── Entrenamientos totales (todo el historial) ──────────────────────────────

export function computeTotals(workouts, today = getTodayLocal()) {
  const real = realWorkouts(workouts, today)
  const byType = { fuerza: 0, cardio: 0, clase: 0, tabata: 0 }
  real.forEach(w => { byType[w.type] += 1 })
  const dates = new Set(real.map(w => w.date))
  const perMonth = new Map()
  dates.forEach(d => perMonth.set(monthOf(d), (perMonth.get(monthOf(d)) ?? 0) + 1))
  const months = [...perMonth.entries()].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))
  return {
    total: real.length,
    uniqueDays: dates.size,
    byType,
    firstDate: real.length ? real.reduce((min, w) => (w.date < min ? w.date : min), real[0].date) : null,
    monthMostDays: months.length ? { month: months[0][0], days: months[0][1] } : null,
  }
}

// ─── Semanas cumplidas ───────────────────────────────────────────────────────

// "Semanas cumplidas": cantidad TOTAL de semanas (lunes a domingo) de todo el historial que llegaron a su mínimo
// (minimoSemana: el menor entre 3 y las planificadas del plan guardado; 3 sin plan), el mismo criterio que la racha.
// No exige semanas consecutivas y nunca baja por un parate. Una semana con mínimo 0 (sin planificadas) no cuenta.
// La semana en curso suma apenas llega a su mínimo. minimos: { lunes: planificadas } (minimosRacha).
export function computeSemanasCumplidas(workouts, today = getTodayLocal(), minimos = {}) {
  const weeks = diasPorSemana(workouts, today)
  let total = 0
  weeks.forEach((days, mon) => {
    const minimo = minimoSemana(minimos, mon)
    if (minimo > 0 && days.size >= minimo) total += 1
  })
  const currentWeekStart = mondayOf(today)
  const currentWeekDays = weeks.get(currentWeekStart)?.size ?? 0
  const minDays = minimoSemana(minimos, currentWeekStart)
  return { total, minDays, currentWeekStart, currentWeekDays, currentWeekCounts: currentWeekDays >= minDays }
}
// Reparte 100 entre las categorías con el método del resto mayor (los porcentajes enteros suman exactamente
// 100). Desempate: mayor resto, luego mayor cantidad, luego el orden recibido.
export function percentagesSummingTo100(entries) {
  const total = entries.reduce((a, e) => a + e.count, 0)
  const rows = entries.map((e, i) => {
    const exact = (e.count * 100) / total
    return { ...e, i, floor: Math.floor(exact), rest: exact - Math.floor(exact) }
  })
  let left = 100 - rows.reduce((a, r) => a + r.floor, 0)
  const order = [...rows].sort((a, b) => b.rest - a.rest || b.count - a.count || a.i - b.i)
  for (const r of order) { if (left <= 0) break; if (r.count > 0 || r.rest > 0) { r.floor += 1; left -= 1 } }
  return Object.fromEntries(rows.map(r => [r.key, r.floor]))
}

// Un decimal con coma: 3.5 → "3,5"; 4 → "4,0".
export const formatDaysPerWeek = (n) => formatScore(n)

// Dorso de la tarjeta: resumen del MES CALENDARIO en curso (del día 1 hasta hoy).
//   avgDaysPerWeek = días distintos entrenados en el mes / (días transcurridos del mes / 7), con un decimal
//   percentages    = % de fuerza, cardio y clase sobre la cantidad de entrenamientos reales del mes (workouts,
//                    no días), redondeados para que sumen 100; "otros" (p. ej. tabata) solo si existen
// Sin entrenamientos en el mes → { empty: true, ... }.
export function computeMonthSummary(workouts, today = getTodayLocal()) {
  const month = monthOf(today)
  const daysElapsed = Number(today.slice(8, 10))
  const real = realWorkouts(workouts, today).filter(w => w.date >= month + '-01')
  if (!real.length) return { empty: true, month, daysElapsed, trainedDays: 0, workouts: 0, avgDaysPerWeek: null, counts: null, percentages: null }

  const count = (t) => real.filter(w => w.type === t).length
  const counts = { fuerza: count('fuerza'), cardio: count('cardio'), clase: count('clase') }
  const otros = real.length - counts.fuerza - counts.cardio - counts.clase
  if (otros > 0) counts.otros = otros
  const entries = Object.entries(counts).map(([key, c]) => ({ key, count: c }))
  const trainedDays = new Set(real.map(w => w.date)).size
  return {
    empty: false, month, daysElapsed, trainedDays, workouts: real.length,
    avgDaysPerWeek: Math.round((trainedDays / (daysElapsed / 7)) * 10) / 10,
    counts,
    percentages: percentagesSummingTo100(entries),
  }
}

// ─── Esfuerzo (antes "cansancio"; fuente única del estado) ───────────────────

// Esfuerzo de un workout para los promedios: rpe y, si no hay, fatigue (workouts viejos).
export const esfuerzoDe = (w) => readRpe(w) ?? finiteFatigue(w)

export const finiteFatigue = (w) => {
  if (w.fatigue == null || w.fatigue === '') return null
  const n = Number(w.fatigue)
  return Number.isFinite(n) ? n : null
}

// Estado del cansancio: promedio de las últimas 2 semanas COMPLETAS (lunes a domingo, sin la semana en curso)
// con al menos 3 registros. 'alto' si el promedio (redondeado a 1 decimal, como se muestra) es ≥ 7;
// 'sin-datos' si hay menos de 3 registros; 'normal' en el resto. Escala 1-10.
// La usan Progreso (dato clave) y la sugerencia de descarga (Configuración, useDeload).
export function getFatigueStatus(workouts, today = getTodayLocal()) {
  const thisMonday = mondayOf(today)
  const start = addDays(thisMonday, -7 * FATIGUE_WEEKS)
  const end = addDays(thisMonday, -1)
  const values = realWorkouts(workouts, today).filter(w => w.date >= start && w.date <= end).map(esfuerzoDe).filter(v => v != null)
  const count = values.length
  const avg = count ? round1(mean(values)) : null
  const status = count < FATIGUE_MIN_RECORDS ? 'sin-datos' : avg >= FATIGUE_HIGH_THRESHOLD ? 'alto' : 'normal'
  return { status, high: status === 'alto', avg, count, start, end, threshold: FATIGUE_HIGH_THRESHOLD, minRecords: FATIGUE_MIN_RECORDS }
}

// ─── Volumen y duración de una sesión ────────────────────────────────────────

export function workoutVolume(w) {
  if (w.type !== 'fuerza') return 0
  let v = 0
  for (const e of w.exercises ?? []) {
    if (!e || getExerciseUnit(e) !== 'reps') continue
    for (const s of e.sets ?? []) {
      const kg = Number(s?.weight) || 0
      if (kg > 0) v += kg * (Number(s?.reps) || 0)
    }
  }
  return round2(v)
}

// Minutos de una sesión o null si no hay dato (nunca 0). Fuerza y cardio: durationSeconds (el cardio viejo lo deriva
// de `tiempo`, utils/cardio.js); clase: duracion (minutos).
export function durationMinutes(w) {
  let sec = null
  if (w.type === 'fuerza') sec = getSessionDurationSeconds(w)
  else if (w.type === 'cardio') { const s = getEffectiveDurationSeconds(w); sec = s != null && Number(s) > 0 ? Number(s) : null }
  else if (w.type === 'clase') { const m = Number(w.duracion); sec = Number.isFinite(m) && m > 0 ? m * 60 : null }
  return sec == null ? null : sec / 60
}
