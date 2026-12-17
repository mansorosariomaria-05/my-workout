import { describe, it, expect } from 'vitest'
import { computeStreak, semanaEnCurso, minimoSemana } from './streak.js'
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

  it('una semana de 1 día corta (ya no es neutra)', () => {
    const r = run([3, 3, 3, 1, 3])
    expect(r).toMatchObject({ current: 1, record: 3 })
    expect(r.history).toEqual([{ inicio: monday(0), fin: addDays(monday(2), 6), semanas: 3, corte: monday(3), motivo: 'sin_responder' }])
  })

  it('justificadas: hasta 3 seguidas; una semana que suma vuelve a empezar la cuenta', () => {
    expect(run([3, 0, 0, 0, 3, 0, 0, 0, 3], justify([1, 2, 3, 5, 6, 7])).current).toBe(3)
    expect(run([3, 1, 2, 0], justify([1, 2, 3])).current).toBe(1) // también semanas de 1 o 2 días justificadas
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
    expect(r.history).toHaveLength(1) // la semana de 2 días cortó una racha de 0: no queda en el historial
  })

  it('el fin de una racha cortada es el domingo de la última semana que sumó', () => {
    expect(run([3, 3, 1]).history).toEqual([{ inicio: monday(0), fin: addDays(monday(1), 6), semanas: 2, corte: monday(2), motivo: 'sin_responder' }])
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

describe('regla nueva: mínimo por semana', () => {
  const hoyEn = (i) => addDays(monday(i), 2) // miércoles de la semana i
  const plan = (pares) => Object.fromEntries(pares.map(([i, p]) => [monday(i), p]))

  it('con mínimo 3 (sin plan): 0, 1 y 2 días cortan; 3 suma', () => {
    for (const dias of [0, 1, 2]) expect(run([3, dias]).current).toBe(0)
    expect(run([3, 3]).current).toBe(2)
  })

  it('semana con 2 planificadas: 2 días suman', () => {
    const minimos = plan([[0, 2], [1, 2]])
    expect(computeStreak(build([2, 2]), {}, hoyEn(2), minimos).current).toBe(2)
    expect(computeStreak(build([2, 1]), {}, hoyEn(2), minimos).current).toBe(0)
  })

  it('semana con 5 planificadas: el mínimo es 3', () => {
    expect(minimoSemana(plan([[0, 5]]), monday(0))).toBe(3)
    expect(computeStreak(build([3]), {}, hoyEn(1), plan([[0, 5]])).current).toBe(1)
    expect(computeStreak(build([3, 2]), {}, hoyEn(2), plan([[1, 5]])).current).toBe(0)
  })

  it('semana con 0 planificadas: neutra (no suma ni corta)', () => {
    expect(computeStreak(build([3, 0, 3]), {}, hoyEn(3), plan([[1, 0]])).current).toBe(2)
    expect(computeStreak(build([3, 4, 3]), {}, hoyEn(3), plan([[1, 0]])).current).toBe(2)
  })

  it('semana en curso por debajo del mínimo: no corta ni suma (fuego apagado); al llegar, suma', () => {
    const debajo = build([3, 3, 1])
    expect(computeStreak(debajo, {}, hoyEn(2)).current).toBe(2)
    expect(semanaEnCurso(debajo, hoyEn(2))).toEqual({ lunes: monday(2), dias: 1, minimo: 3, cumplida: false })
    const llego = build([3, 3, 3])
    expect(computeStreak(llego, {}, hoyEn(2)).current).toBe(3)
    expect(semanaEnCurso(llego, hoyEn(2)).cumplida).toBe(true)
    // Con 2 planificadas esta semana, 2 días alcanzan.
    expect(semanaEnCurso(build([3, 3, 2]), hoyEn(2), plan([[2, 2]])).cumplida).toBe(true)
  })

  it('caso real: semana con 3 días + semana con 1 día + semana en curso con 0 → racha 0', () => {
    const r = computeStreak(build([3, 1, 0]), {}, hoyEn(2))
    expect(r.current).toBe(0)
    expect(r.record).toBe(1)
    expect(r.history).toEqual([{ inicio: monday(0), fin: addDays(monday(0), 6), semanas: 1, corte: monday(1), motivo: 'sin_responder' }])
  })
})
