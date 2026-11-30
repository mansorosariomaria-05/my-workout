import { describe, it, expect } from 'vitest'
import { computePeriodOverview, computeSeries, weekDots, computeSinceStart, lastAchievement } from './progressOverview.js'

const TODAY = '2026-11-12' // jueves
const wk = (type, date, extra = {}) => ({ type, date, fatigue: 5, ...extra })
const strength = (date, kg, extra = {}) =>
  wk('fuerza', date, { exercises: [{ exerciseId: 'glut_01', name: 'Hip Thrust', sets: [{ reps: 10, weight: kg }] }], ...extra })
const run = (date, km, seconds) => wk('cardio', date, { activity: 'Running', distancia: km, durationSeconds: seconds })
const desc = (ws) => [...ws].sort((a, b) => b.date.localeCompare(a.date))

describe('computePeriodOverview', () => {
  const WORKOUTS = desc([
    strength('2026-11-03', 50, { durationSeconds: 3600 }), run('2026-11-04', 5, 1800), wk('clase', '2026-11-05', { duracion: 30 }),
    wk('cardio', '2026-11-06', { tiempo: 30 }), strength('2026-11-07', 40),
    strength('2026-10-27', 40, { durationSeconds: 1800 }),
  ])
  const overview = computePeriodOverview(WORKOUTS, 'lastWeek', TODAY)

  it('entrenamientos y horas: suma durationSeconds, duracion y el cardio viejo; sin duración no suma', () => {
    expect(overview.trainings).toEqual({ current: 5, previous: 1 })
    expect(overview.hours).toEqual({ current: 2.5, previous: 0.5 })
  })

  it('fuerza: volumen y récords del período', () => {
    expect(overview.strength.volume).toEqual({ current: 900, previous: 400 })
    expect(overview.strength.records).toEqual({ current: 1, previous: 0 })
  })

  it('cardio: la métrica que antes valía 0 queda en 0 (se mostrará "nuevo") y sin ritmo previo es null', () => {
    expect(overview.cardio.km).toEqual({ current: 5, previous: 0 })
    expect(overview.cardio.pace).toEqual({ current: 360, previous: null })
    expect(overview.cardio.fewRunsForPace).toBe(false)
  })

  it('con pocas carreras en un lado no se compara el ritmo', () => {
    const o = computePeriodOverview(desc([run('2026-11-04', 5, 1800), run('2026-10-27', 5, 2000)]), 'lastWeek', TODAY)
    expect(o.cardio.fewRunsForPace).toBe(true)
  })

  it('sin datos en el período anterior, todo previous es null', () => {
    const o = computePeriodOverview([strength('2026-11-03', 50)], 'lastWeek', TODAY)
    expect([o.trainings.previous, o.hours.previous, o.strength.volume.previous, o.cardio.km.previous]).toEqual([null, null, null, null])
  })

  it('"Todo" no se compara, y sus récords son los ejercicios que superaron alguna vez su marca', () => {
    const all = computePeriodOverview(WORKOUTS, 'all', TODAY)
    expect(all.comparable).toBe(false)
    expect(all.strength.records.current).toBe(1)
  })
})

describe('computeSeries', () => {
  it('por día hasta 15 días, por semana en el resto y por mes en el año', () => {
    const ws = [strength('2026-11-10', 50)]
    expect(computeSeries(ws, 'lastWeek', TODAY).volume).toHaveLength(7)
    expect(computeSeries(ws, '13w', TODAY).volume).toHaveLength(13)
    expect(computeSeries(ws, '13w', TODAY).volume.at(-1).value).toBe(500)
    expect(computeSeries(ws, '52w', TODAY).volume).toHaveLength(13)
  })
})

describe('weekDots', () => {
  it('lunes a domingo de la semana en curso', () => {
    const { days, count } = weekDots([wk('clase', '2026-11-09'), wk('cardio', '2026-11-11'), wk('pausa', '2026-11-10'), wk('clase', '2026-11-08')], TODAY)
    expect(days.map(d => d.letter).join('')).toBe('LMMJVSD')
    expect(days.map(d => d.trained)).toEqual([true, false, true, false, false, false, false])
    expect(days[3].isToday).toBe(true)
    expect(days[4].future).toBe(true)
    expect(count).toBe(2)
  })
})

describe('computeSinceStart', () => {
  const streak = { current: 6, history: [{ semanas: 2 }, { semanas: 3 }] }

  it('mejora de fuerza: del primer peso máximo al mejor, solo con 2 sesiones o más', () => {
    const ws = desc([strength('2026-09-01', 40), strength('2026-10-01', 60), strength('2026-11-01', 50),
      wk('fuerza', '2026-11-02', { exercises: [{ exerciseId: 'x', name: 'Otro', sets: [{ reps: 8, weight: 10 }] }] })])
    expect(computeSinceStart(ws, streak, TODAY).strength).toEqual({ pct: 50, exercises: 1 })
  })

  it('racha actual contra el promedio de las pasadas', () => {
    expect(computeSinceStart([], streak, TODAY).streak).toEqual({ current: 6, average: 2.5, count: 2 })
  })

  it('ritmo: primeras 3 contra últimas 3 carreras válidas', () => {
    const ws = desc([1, 2, 3].map(d => run(`2026-09-0${d}`, 5, 2100)).concat([1, 2, 3].map(d => run(`2026-11-0${d}`, 5, 1800))))
    expect(computeSinceStart(ws, streak, TODAY).pace).toEqual({ from: 420, to: 360 })
  })

  it('cada métrica es null sin datos suficientes', () => {
    expect(computeSinceStart([strength('2026-11-01', 40), run('2026-11-02', 5, 1800)], { current: 1, history: [] }, TODAY))
      .toEqual({ strength: null, streak: null, pace: null })
  })
})

describe('lastAchievement', () => {
  const META = [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }, { key: 'c', label: 'C' }]

  it('devuelve el desbloqueado más reciente', () => {
    const achieved = { a: { unlocked: true, at: { seconds: 100 } }, b: { unlocked: true, at: { seconds: 200 }, detail: 'd' } }
    expect(lastAchievement(achieved, META)).toMatchObject({ key: 'b', at: 200000, detail: 'd' })
  })

  it('sin logros devuelve null', () => {
    expect(lastAchievement({}, META)).toBeNull()
    expect(lastAchievement(null, META)).toBeNull()
  })
})
