import { describe, it, expect } from 'vitest'
import { VIEW_PERIODS, resolveViewPeriod, normalizeViewPeriod, completeWeeksOf } from './viewPeriod.js'
import { computeConstanciaBars, countWeightImprovements, computeBodySummary, computePeriodSummary } from './progressView.js'
import { computeStrengthProgress } from './strengthProgress.js'
import { computeRunningSummary, computeRunningDetail } from './running.js'
import { addDays, daysBetween } from './weeks.js'

const wk = (type, date, extra = {}) => ({ type, date, fatigue: 5, ...extra })
const range = (key, today, workouts) => {
  const { start, end, previous } = resolveViewPeriod(key, today, workouts)
  return { start, end, previous: previous && { start: previous.start, end: previous.end } }
}
const days = (r) => daysBetween(r.start, r.end) + 1

describe('selector', () => {
  it('ocho opciones en orden, "Este mes" por defecto', () => {
    expect(VIEW_PERIODS.map(p => p.label)).toEqual(
      ['Semana pasada', 'Últimos 15 días', 'Este mes', 'Mes pasado', '3 meses', '6 meses', 'Año', 'Todo'])
    expect(normalizeViewPeriod(undefined)).toBe('month')
    expect(VIEW_PERIODS.every(p => normalizeViewPeriod(p.key) === p.key)).toBe(true)
  })
})

describe('semana pasada', () => {
  const expected = {
    start: '2026-11-02', end: '2026-11-08', previous: { start: '2026-10-26', end: '2026-11-01' },
  }

  it('es la última semana completa, contra la anterior, sea cual sea el día de hoy', () => {
    for (const today of ['2026-11-09', '2026-11-12', '2026-11-15']) expect(range('lastWeek', today)).toEqual(expected)
  })

  it('cruza el año', () => {
    expect(range('lastWeek', '2026-01-07')).toEqual({
      start: '2025-12-29', end: '2026-01-04', previous: { start: '2025-12-22', end: '2025-12-28' },
    })
  })
})

describe('últimos 15 días', () => {
  it('hoy y los 14 anteriores, contra los 15 previos, sin huecos', () => {
    const r = range('15d', '2026-03-05')
    expect(r).toEqual({ start: '2026-02-19', end: '2026-03-05', previous: { start: '2026-02-04', end: '2026-02-18' } })
    expect([days(r), days(r.previous)]).toEqual([15, 15])
  })
})

describe('mes pasado: bordes de mes', () => {
  const lastMonth = (today) => range('lastMonth', today)

  it('mes calendario completo contra el mes previo', () => {
    expect(lastMonth('2026-11-12')).toEqual({
      start: '2026-10-01', end: '2026-10-31', previous: { start: '2026-09-01', end: '2026-09-30' },
    })
  })

  it('el día 1 ya mira el mes que acaba de cerrar', () => {
    expect(lastMonth('2026-12-01').start).toBe('2026-11-01')
  })

  it('febrero, en año común y bisiesto', () => {
    expect(lastMonth('2026-03-31')).toMatchObject({ start: '2026-02-01', end: '2026-02-28' })
    expect(lastMonth('2028-03-15')).toMatchObject({ start: '2028-02-01', end: '2028-02-29' })
    expect(lastMonth('2026-04-10').previous).toEqual({ start: '2026-02-01', end: '2026-02-28' })
  })

  it('enero y febrero cruzan el año', () => {
    expect(lastMonth('2026-01-15')).toEqual({
      start: '2025-12-01', end: '2025-12-31', previous: { start: '2025-11-01', end: '2025-11-30' },
    })
    expect(lastMonth('2026-02-15').previous).toEqual({ start: '2025-12-01', end: '2025-12-31' })
  })
})

describe('3 meses, 6 meses y año', () => {
  const TODAY = '2026-11-12' // jueves; la semana en curso empieza el 9

  it.each([['13w', 13], ['26w', 26], ['52w', 52]])('%s: %i semanas contra las previas, con la misma duración', (key, n) => {
    const r = range(key, TODAY)
    expect(r.start).toBe(addDays('2026-11-09', -7 * (n - 1)))
    expect(r.end).toBe(TODAY)
    expect(r.previous.start).toBe(addDays(r.start, -7 * n))
    expect(days(r.previous)).toBe(days(r))
  })

  it('año: fechas concretas', () => {
    expect(range('52w', TODAY)).toEqual({
      start: '2025-11-17', end: TODAY, previous: { start: '2024-11-18', end: '2025-11-13' },
    })
  })

  it('todo: sin comparación', () => {
    expect(range('all', TODAY, [wk('clase', '2026-04-22')])).toEqual({ start: '2026-04-20', end: TODAY, previous: null })
  })

  it('semanas completas: nunca la semana en curso ni las que asoman fuera', () => {
    expect(completeWeeksOf(resolveViewPeriod('13w', TODAY), TODAY)).toHaveLength(12)
    expect(completeWeeksOf(resolveViewPeriod('52w', TODAY), TODAY)).toHaveLength(51)
    expect(completeWeeksOf(resolveViewPeriod('15d', TODAY), TODAY)).toEqual(['2026-11-02'])
  })
})

describe('todos los cálculos funcionan con todos los períodos', () => {
  const TODAY = '2026-11-12'
  const run = (date) => wk('cardio', date, { activity: 'Running', distancia: 5, durationSeconds: 1800 })
  const WORKOUTS = [
    run('2026-11-11'), run('2026-11-03'), wk('clase', '2026-10-20'), run('2026-06-02'), wk('clase', '2025-09-01'),
  ]

  it.each(VIEW_PERIODS.map(p => p.key))('%s', (key) => {
    const chart = computeConstanciaBars(WORKOUTS, key, TODAY, 4)
    expect(chart.bars.length).toBeGreaterThan(0)
    expect(chart.kind).toBe(key === '52w' || key === 'all' ? 'month' : 'week')
    expect(countWeightImprovements(WORKOUTS, key, TODAY)).toBe(0)
    expect(computeStrengthProgress(WORKOUTS, key, TODAY).exercises).toEqual([])
    expect(computeBodySummary(WORKOUTS, key, TODAY).weekly.length).toBeGreaterThan(0)
    expect(computePeriodSummary(WORKOUTS, key, TODAY, 4).headline.text).toBeTruthy()
    expect(computeRunningSummary(WORKOUTS, key, TODAY).bars.bars).toBeDefined()
    expect(computeRunningDetail(WORKOUTS, key, TODAY).periodKey).toBe(key)
  })

  it('semana pasada: una barra con los días de esa semana', () => {
    expect(computeConstanciaBars(WORKOUTS, 'lastWeek', TODAY, 4).bars.map(b => [b.key, b.total, b.current]))
      .toEqual([['2026-11-02', 1, false]])
  })

  it('año: una barra por mes y los km del último año', () => {
    expect(computeConstanciaBars(WORKOUTS, '52w', TODAY).bars).toHaveLength(13) // nov 2025 a nov 2026
    expect(computeRunningSummary(WORKOUTS, '52w', TODAY)).toMatchObject({ count: 3, km: 15 })
  })
})
