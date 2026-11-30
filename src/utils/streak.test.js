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
  it('una semana vacía no corta: 3 + vacía + 1 → 4', () => {
    expect(run([3, 3, 3, 0, 3])).toEqual({ current: 4, record: 4, history: [], currentInicio: monday(0) })
  })

  it('dos vacías sin justificar cortan y guardan la racha en history', () => {
    expect(run([3, 3, 3, 0, 0])).toEqual({
      current: 0,
      record: 3,
      history: [{ inicio: monday(0), fin: addDays(monday(2), 6), semanas: 3 }],
      currentInicio: null,
    })
  })

  it('dos vacías con la 2ª justificada como viaje → 3', () => {
    expect(run([3, 3, 3, 0, 0], justify([4])).current).toBe(3)
  })

  it('4 vacías justificadas → 3 (la 4ª usa el comodín); una 5ª corta', () => {
    const justificadas = justify([3, 4, 5, 6, 7], 'enfermedad')
    expect(run([3, 3, 3, 0, 0, 0, 0], justificadas).current).toBe(3)
    expect(run([3, 3, 3, 0, 0, 0, 0, 0], justificadas).current).toBe(0)
  })

  it('el máximo de 3 cuenta semanas justificadas, no la posición en el bloque', () => {
    expect(run([3, 3, 3, 0, 0, 0, 0], justify([4, 5, 6])).current).toBe(3)
  })

  it('una semana de 1 día cierra el bloque vacío', () => {
    const r = run([3, 3, 3, 0, 1, 0])
    expect(r.current).toBe(3)
    expect(r.history).toEqual([])
  })

  it('la semana en curso sin entrenamientos no cuenta como vacía', () => {
    const r = computeStreak(build([3, 3, 3, 0]), {}, addDays(monday(4), 6)) // domingo de la semana en curso
    expect(r.current).toBe(3)
    expect(r.history).toEqual([])
  })

  it('la semana en curso suma apenas llega a 3 días', () => {
    expect(computeStreak(build([3, 3]), {}, addDays(monday(1), 2)).current).toBe(2)
  })

  it('después de un corte, record conserva el máximo y currentInicio es el de la racha nueva', () => {
    const r = run([3, 3, 3, 0, 0, 0, 2, 3, 4])
    expect(r).toMatchObject({ current: 2, record: 3, currentInicio: monday(7) })
    expect(r.history).toHaveLength(1)
  })

  it('el fin de una racha cortada es el domingo de la última semana que sumó, no de la neutra', () => {
    expect(run([3, 2, 3, 1, 0, 0]).history).toEqual([{ inicio: monday(0), fin: addDays(monday(2), 6), semanas: 2 }])
  })

  it('una lesión justifica la semana', () => {
    expect(run([3, 3, 3, 0, 0], justify([4], 'lesion')).current).toBe(3)
  })

  it("'otro' cuenta como sin justificar", () => {
    const r = run([3, 3, 3, 0, 0], justify([4], 'otro'))
    expect(r.current).toBe(0)
    expect(r.history).toHaveLength(1)
  })

  it('un motivo desconocido no justifica', () => {
    expect(run([3, 0, 0], { [monday(2)]: 'pereza' }).current).toBe(0)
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
    const empty = { current: 0, record: 0, history: [], currentInicio: null }
    expect(computeStreak([])).toEqual(empty)
    expect(computeStreak(undefined, null)).toEqual(empty)
  })
})
