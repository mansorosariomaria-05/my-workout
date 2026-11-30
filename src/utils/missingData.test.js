// Fatiga y duraciones sin cargar (null): se guardan como null y ningún cálculo las cuenta como 0.
import { describe, it, expect } from 'vitest'
import { fatigueToSave, classMinutesToSave } from './optionalFields.js'
import { finiteFatigue, getFatigueStatus, durationMinutes } from './progressStats.js'
import { computeBodySummary, computeMonthReport } from './progressView.js'
import { computePeriodOverview } from './progressOverview.js'
import { computeRunningDetail } from './running.js'
import { computeDelta } from './delta.js'

const TODAY = '2026-11-12' // jueves; las 2 semanas completas previas van del 26/10 al 8/11
const wk = (date, fatigue, extra = {}) => ({ type: 'clase', date, fatigue, duracion: 60, ...extra })

describe('guardado', () => {
  it('fatiga sin marcar → null; marcada → el número', () => {
    for (const empty of [null, undefined, '', 0, 11, 'x']) expect(fatigueToSave(empty)).toBeNull()
    expect([fatigueToSave(1), fatigueToSave(5), fatigueToSave(10), fatigueToSave('7')]).toEqual([1, 5, 10, 7])
  })

  it('clase sin duración → null; con duración → el número', () => {
    for (const empty of [null, undefined, '', 0, -10, NaN]) expect(classMinutesToSave(empty)).toBeNull()
    expect([classMinutesToSave(45), classMinutesToSave('50'), classMinutesToSave(60)]).toEqual([45, 50, 60])
  })
})

describe('esfuerzo con mezcla de null y valores', () => {
  const ws = [wk('2026-11-02', 8), wk('2026-11-03', null), wk('2026-11-04', undefined), wk('2026-11-05', 6), wk('2026-11-06', 7)]

  it('promedio y nivel salen solo de los que tienen valor', () => {
    expect(computeBodySummary(ws, 'month', TODAY)).toMatchObject({ avg: 7, count: 3, level: 'alto' })
  })

  it('el mínimo de 3 registros no cuenta los null', () => {
    const few = [wk('2026-11-02', 8), wk('2026-11-03', 8), wk('2026-11-04', null), wk('2026-11-05', null)]
    expect(computeBodySummary(few, 'month', TODAY)).toMatchObject({ avg: null, count: 2, level: null })
  })

  it('tendencia: si el período anterior solo tiene null, no hay datos previos', () => {
    const body = computeBodySummary([...ws, wk('2026-10-02', null), wk('2026-10-03', null), wk('2026-10-05', null)], 'month', TODAY)
    expect(body).toMatchObject({ previous: null, trend: null })
    expect(computeDelta(body.avg, body.previous, { lowerIsBetter: true }).status).toBe('no-data')
  })

  it('una semana sin valores queda sin punto, no en 0', () => {
    const weekly = computeBodySummary([wk('2026-11-02', null), wk('2026-11-10', 5)], 'month', TODAY).weekly
    expect(weekly.find(w => w.weekStart === '2026-11-02')).toMatchObject({ avg: null, count: 0 })
  })

  it('el resumen del mes no cuenta los null como 0', () => {
    const row = computeMonthReport(ws, TODAY).rows.find(r => r.key === 'effort')
    expect(row.current).toBe(7)
  })

  it('sin ningún valor no hay número', () => {
    expect(finiteFatigue({ fatigue: null })).toBeNull()
    expect(computeMonthReport([wk('2026-11-02', null)], TODAY).rows.find(r => r.key === 'effort')).toBeUndefined()
  })

  it('running: las carreras sin esfuerzo no bajan los promedios', () => {
    const run = (date, fatigue) => ({ type: 'cardio', date, fatigue, activity: 'Running', distancia: 5, durationSeconds: 1800 })
    const detail = computeRunningDetail([run('2026-11-10', null), run('2026-11-03', 6)], 'month', TODAY)
    expect(detail.effortCount).toBe(1)
    expect(detail.series.map(s => s.fatigue)).toEqual([6, null])
  })
})

describe('sugerencia de descarga con fatiga null', () => {
  it('los null no alcanzan el mínimo de registros', () => {
    const ws = [wk('2026-10-28', 9), wk('2026-11-03', 9), wk('2026-11-04', null), wk('2026-11-05', null)]
    expect(getFatigueStatus(ws, TODAY)).toMatchObject({ status: 'sin-datos', high: false, count: 2 })
  })

  it('tampoco bajan el promedio de los que sí tienen valor', () => {
    const ws = [wk('2026-10-28', 8), wk('2026-11-03', 8), wk('2026-11-04', 7), wk('2026-11-05', null), wk('2026-11-06', null)]
    expect(getFatigueStatus(ws, TODAY)).toMatchObject({ high: true, avg: 7.7, count: 3 })
  })

  it('solo null: sin datos y sin promedio', () => {
    expect(getFatigueStatus([wk('2026-11-03', null)], TODAY)).toMatchObject({ status: 'sin-datos', avg: null, count: 0 })
  })
})

describe('tiempo entrenado con duraciones null', () => {
  const ws = [
    wk('2026-11-02', 5, { duracion: null }),
    wk('2026-11-03', 5, { duracion: 30 }),
    { type: 'fuerza', date: '2026-11-04', durationSeconds: null },
    { type: 'cardio', date: '2026-11-05', durationSeconds: null, tiempo: null },
    wk('2026-10-27', 5, { duracion: null }),
  ]

  it('los workouts sin duración no suman (pero sí cuentan como entrenamientos)', () => {
    const o = computePeriodOverview(ws, 'lastWeek', TODAY)
    expect(o.trainings).toEqual({ current: 4, previous: 1 })
    expect(o.hours.current).toBe(0.5)
    expect(ws.map(durationMinutes)).toEqual([null, 30, null, null, null])
  })

  it('si el período anterior no tiene ninguna duración, "sin datos previos"', () => {
    const { hours } = computePeriodOverview(ws, 'lastWeek', TODAY)
    expect(hours.previous).toBeNull()
    expect(computeDelta(hours.current, hours.previous).status).toBe('no-data')
  })

  it('un 60 o un 5 ya guardados se siguen usando', () => {
    expect(durationMinutes(wk('2026-11-03', 5))).toBe(60)
    expect(finiteFatigue(wk('2026-11-03', 5))).toBe(5)
  })
})
