import { describe, it, expect } from 'vitest'
import { computeStreak } from './streak.js'
import { addDays } from './weeks.js'

const START = '2026-01-05' // lunes
const monday = (i) => addDays(START, 7 * i)

// weeks: cantidad de días entrenados en cada semana desde START (0 = vacía).
const build = (weeks) => weeks.flatMap((days, i) =>
  Array.from({ length: days }, (_, d) => ({ date: addDays(monday(i), d), type: 'fuerza' })))

// "Hoy" es el miércoles de la semana siguiente a la última del escenario: así todas las del escenario están cerradas.
const run = (weeks, justificadas) => computeStreak(build(weeks), justificadas, addDays(monday(weeks.length), 2))

const justify = (indexes, motivo = 'viaje') => Object.fromEntries(indexes.map(i => [monday(i), motivo]))

describe('computeStreak', () => {
  it('una vacía sin justificar corta: la racha nueva arranca en 1', () => {
    expect(run([3, 3, 3, 0, 3])).toEqual({
      current: 1,
      record: 3,
      history: [{ inicio: monday(0), fin: addDays(monday(2), 6), semanas: 3, corte: monday(3), motivo: 'sin_responder' }],
      currentInicio: monday(4),
      currentFin: addDays(monday(4), 6),
    })
  })

  it('una vacía justificada como viaje es neutra → 4', () => {
    expect(run([3, 3, 3, 0, 3], justify([3]))).toEqual({
      current: 4, record: 4, history: [], currentInicio: monday(0), currentFin: addDays(monday(4), 6),
    })
  })

  it('tres vacías justificadas (viaje, enfermedad, lesion) son neutras → 4', () => {
    const justificadas = { [monday(3)]: 'viaje', [monday(4)]: 'enfermedad', [monday(5)]: 'lesion' }
    expect(run([3, 3, 3, 0, 0, 0, 3], justificadas).current).toBe(4)
  })

  it('la 4ª justificada del bloque corta', () => {
    expect(run([3, 3, 3, 0, 0, 0, 0], justify([3, 4, 5, 6]))).toEqual({
      current: 0,
      record: 3,
      history: [{ inicio: monday(0), fin: addDays(monday(2), 6), semanas: 3, corte: monday(6), motivo: 'cuarta_justificada' }],
      currentInicio: null,
      currentFin: null,
    })
  })

  it("una vacía respondida como 'otro' corta", () => {
    expect(run([3, 3, 3, 0], justify([3], 'otro'))).toEqual({
      current: 0,
      record: 3,
      history: [{ inicio: monday(0), fin: addDays(monday(2), 6), semanas: 3, corte: monday(3), motivo: 'otro' }],
      currentInicio: null,
      currentFin: null,
    })
  })

  it('una sin justificar corta aunque las demás del bloque estén justificadas', () => {
    expect(run([3, 3, 3, 0, 0, 0], justify([3, 5])).current).toBe(0)
  })

  it('una semana de 1 día es neutra → 4', () => {
    expect(run([3, 3, 3, 1, 3])).toMatchObject({ current: 4, history: [] })
  })

  it('una semana de 1 día cierra el bloque: el máximo de 3 vuelve a empezar', () => {
    expect(run([3, 3, 3, 0, 0, 0, 1, 0, 0, 0], justify([3, 4, 5, 7, 8, 9])).current).toBe(3)
  })

  it('la semana en curso sin entrenamientos no cuenta como vacía', () => {
    const r = computeStreak(build([3, 3, 3]), {}, addDays(monday(3), 6)) // domingo de la semana en curso
    expect(r).toMatchObject({ current: 3, history: [] })
  })

  it('la semana en curso suma apenas llega a 3 días', () => {
    expect(computeStreak(build([3, 3]), {}, addDays(monday(1), 2)).current).toBe(2)
  })

  it('después de un corte, record se mantiene como máximo histórico', () => {
    const r = run([3, 3, 3, 0, 2, 3, 4])
    expect(r).toMatchObject({ current: 2, record: 3, currentInicio: monday(5) })
    expect(r.history).toHaveLength(1)
  })

  it('el fin de una racha cortada es el domingo de la última semana que sumó, no de la neutra', () => {
    expect(run([3, 2, 3, 1, 0]).history).toEqual([{ inicio: monday(0), fin: addDays(monday(2), 6), semanas: 2, corte: monday(4), motivo: 'sin_responder' }])
  })

  it('un motivo desconocido no justifica', () => {
    expect(run([3, 0], { [monday(1)]: 'pereza' }).current).toBe(0)
  })

  it('ignora tipos no reales, fechas futuras y días repetidos', () => {
    const workouts = [
      { date: monday(0), type: 'fuerza' },
      { date: monday(0), type: 'cardio' },
      { date: addDays(monday(0), 1), type: 'clase' },
      { date: addDays(monday(0), 2), type: 'pausa' },
      { date: addDays(monday(0), 4), type: 'fuerza' },
    ]
    expect(computeStreak(workouts, {}, addDays(monday(0), 3)).current).toBe(0)
  })

  it('sin entrenamientos, y con parámetros ausentes', () => {
    const empty = { current: 0, record: 0, history: [], currentInicio: null, currentFin: null }
    expect(computeStreak([])).toEqual(empty)
    expect(computeStreak(undefined, null)).toEqual(empty)
  })
})
