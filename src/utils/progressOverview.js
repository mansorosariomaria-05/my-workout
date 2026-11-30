// Métricas de las tarjetas de Progreso: "Tus números", Constancia (semana), "Evolución del rendimiento",
// "Desde el inicio" y último logro. Funciones PURAS. Fórmulas en LOGICA_TECNICA.md (sección 29).
import { workoutVolume, durationMinutes, groupExercises, computeRecords, round1 } from './progressStats.js'
import { countWeightRecords, strengthSessions } from './progressView.js'
import {
  MONTH_SHORT, realWorkouts, resolveViewPeriod, workoutsInRange, weekStartsOf, isMonthlyPeriod,
} from './viewPeriod.js'
import { validRuns, runsInWindow, paceOf, countPaced, firstLastPace, COMPARE_MIN_RUNS } from './running.js'
import { addDays, daysBetween, mondayOf, monthOf } from './weeks.js'

const sum = (arr) => arr.reduce((a, b) => a + b, 0)
const DAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const DAILY_MAX_DAYS = 15 // hasta acá los mini gráficos van por día

// Horas de las sesiones con duración (las que no la tienen no suman). null si ninguna la tiene.
function hoursOf(list) {
  const minutes = list.map(durationMinutes).filter(m => m != null)
  return minutes.length ? sum(minutes) / 60 : null
}

// Ejercicios que alguna vez superaron su marca de peso (todo el historial).
const exercisesWithRecord = (workouts) =>
  new Set(computeRecords(workouts).events.filter(e => e.unit === 'kg').map(e => e.exerciseKey)).size

// Totales del período y del anterior. En cada métrica, previous es null si el período anterior no tiene datos
// ("sin datos previos"); comparable = false en "Todo" (no se compara nada).
export function computePeriodOverview(workouts, periodKey, today) {
  const range = resolveViewPeriod(periodKey, today, workouts)
  const comparable = !!range.previous
  const cur = workoutsInRange(workouts, range, today)
  const prev = comparable ? workoutsInRange(workouts, range.previous, today) : []
  const metric = (current, previous) => ({ current, previous: prev.length ? previous : null })

  const sessions = strengthSessions(workouts, today)
  const strengthCur = cur.filter(w => w.type === 'fuerza')

  const runs = validRuns(workouts, today)
  const runsCur = runsInWindow(runs, range.start, range.end)
  const runsPrev = comparable ? runsInWindow(runs, range.previous.start, range.previous.end) : []
  const pace = (list) => { const p = paceOf(list); return p == null ? null : Math.round(p) }

  return {
    periodKey: range.key,
    comparable,
    trainings: metric(cur.length, prev.length),
    hours: { current: hoursOf(cur) ?? 0, previous: hoursOf(prev) },
    strength: {
      sessions: strengthCur.length,
      volume: metric(sum(strengthCur.map(workoutVolume)), sum(prev.map(workoutVolume))),
      // En "Todo" no hay nada anterior contra qué medir: cuenta los ejercicios que superaron alguna vez su marca.
      records: comparable
        ? metric(countWeightRecords(sessions, range), countWeightRecords(sessions, range.previous))
        : metric(exercisesWithRecord(realWorkouts(workouts, today)), null),
    },
    cardio: {
      runs: runsCur.length,
      km: metric(sum(runsCur.map(r => r.km)), sum(runsPrev.map(r => r.km))),
      pace: { current: pace(runsCur), previous: pace(runsPrev) },
      // Mismo mínimo que en "Tu running": con menos de 3 carreras de ritmo válido en un lado no se compara.
      fewRunsForPace: runsPrev.length > 0 && (countPaced(runsCur) < COMPARE_MIN_RUNS || countPaced(runsPrev) < COMPARE_MIN_RUNS),
    },
  }
}

// Tramos de los mini gráficos: por día hasta 15 días, por mes en "Año" y "Todo", y por semana en el resto.
function bucketsOf(workouts, periodKey, today) {
  const range = resolveViewPeriod(periodKey, today, workouts)
  if (isMonthlyPeriod(range.key)) {
    const keys = []
    let [y, m] = monthOf(range.start).split('-').map(Number)
    for (;;) {
      const key = `${y}-${String(m).padStart(2, '0')}`
      keys.push(key)
      if (key >= monthOf(range.end)) break
      if (++m > 12) { m = 1; y += 1 }
    }
    return { range, keys, keyOf: monthOf, label: (k) => MONTH_SHORT[Number(k.slice(5, 7)) - 1] }
  }
  const label = (k) => `${Number(k.slice(8, 10))}/${Number(k.slice(5, 7))}`
  const days = daysBetween(range.start, range.end) + 1
  if (days <= DAILY_MAX_DAYS) {
    return { range, keys: Array.from({ length: days }, (_, i) => addDays(range.start, i)), keyOf: (d) => d, label }
  }
  return { range, keys: weekStartsOf(range), keyOf: mondayOf, label }
}

function series(items, { keys, keyOf, label }, valueOf) {
  const totals = new Map(keys.map(k => [k, 0]))
  items.forEach(item => {
    const k = keyOf(item.date)
    if (totals.has(k)) totals.set(k, totals.get(k) + valueOf(item))
  })
  return keys.map(k => ({ key: k, label: label(k), value: totals.get(k) }))
}

// Volumen de fuerza y km corridos por tramo del período.
export function computeSeries(workouts, periodKey, today) {
  const buckets = bucketsOf(workouts, periodKey, today)
  const { range } = buckets
  return {
    volume: series(workoutsInRange(workouts, range, today), buckets, workoutVolume),
    km: series(runsInWindow(validRuns(workouts, today), range.start, range.end), buckets, r => r.km),
  }
}

// La semana en curso, de lunes a domingo: qué días tuvieron entrenamiento real.
export function weekDots(workouts, today) {
  const trained = new Set(realWorkouts(workouts, today).map(w => w.date))
  const monday = mondayOf(today)
  const days = DAY_LETTERS.map((letter, i) => {
    const date = addDays(monday, i)
    return { letter, date, trained: trained.has(date), isToday: date === today, future: date > today }
  })
  return { days, count: days.filter(d => d.trained).length }
}

// "Desde el inicio" (no depende del selector). Cada métrica es null si no hay datos suficientes.
//   strength  promedio, entre los ejercicios con 2 o más sesiones con peso, de (mejor peso − primero) / primero, en %
//   streak    racha actual contra el promedio de las rachas ya terminadas
//   pace      ritmo (seg/km) de las primeras 3 carreras válidas (from) contra las últimas 3 (to); necesita 6 o más
export function computeSinceStart(workouts, streak, today) {
  const past = realWorkouts(workouts, today)
  const gains = []
  for (const group of groupExercises(past).values()) {
    const weights = group.sessions.map(s => s.maxWeight).filter(kg => kg > 0)
    if (weights.length < 2) continue
    gains.push(((Math.max(...weights) - weights[0]) / weights[0]) * 100)
  }

  const finished = streak?.history ?? []
  const pace = firstLastPace(validRuns(workouts, today))

  return {
    strength: gains.length ? { pct: Math.round(sum(gains) / gains.length), exercises: gains.length } : null,
    streak: finished.length
      ? { current: streak.current, average: round1(sum(finished.map(h => h.semanas)) / finished.length), count: finished.length }
      : null,
    pace: pace ? { from: pace.from, to: pace.to } : null,
  }
}

const millis = (at) => at?.toMillis?.() ?? (at?.seconds ? at.seconds * 1000 : 0)

// El logro desbloqueado más recientemente: { ...meta, at (ms), detail } o null.
export function lastAchievement(achieved, meta) {
  const unlocked = meta
    .filter(m => achieved?.[m.key]?.unlocked)
    .map(m => ({ ...m, at: millis(achieved[m.key].at), detail: achieved[m.key].detail ?? null }))
  return unlocked.sort((a, b) => b.at - a.at)[0] ?? null
}
