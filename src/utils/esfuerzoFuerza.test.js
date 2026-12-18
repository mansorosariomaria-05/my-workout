// Esfuerzo en fuerza (rpe), freno de '+ peso' por esfuerzo 9-10, series que bajan de peso y "listos para subir".
import { describe, it, expect } from 'vitest'
import {
  getProgressionAdvice, progressOptionsForSet, esfuerzoUltimaFuerza, hayFreno, TEXTO_FRENO,
} from './progression.js'
import { readEsfuerzo, sessionExtrasToSave } from './optionalFields.js'
import { esfuerzoDe, getFatigueStatus } from './progressStats.js'
import { listosParaSubir, textoSubirHoy } from './listosParaSubir.js'
import { exercises } from '../data/exercises.js'
import { getExerciseUnit } from './exerciseUnit.js'
import { hasProgression } from './exerciseTipo.js'
import { getEquipCategory } from './weights.js'

const S = (...pairs) => ({ date: '2026-12-01', sets: pairs.map(([weight, reps]) => ({ weight, reps })) })
const hip = (history, opciones, learned = [17, 20, 22.5, 23, 25]) =>
  getProgressionAdvice('glut_01', 'Hip Thrust', 'A', history, learned, 'Barra/Mancuerna', null, 'reps', opciones)
const LISTO = [S([23, 10], [23, 10], [23, 10]), S([23, 10], [23, 10], [23, 10])]

describe('esfuerzo en fuerza', () => {
  it('se guarda en rpe, como en cardio y clase', () => {
    expect(sessionExtrasToSave('fuerza', { rpe: 8 })).toEqual({ rpe: 8 })
    expect(sessionExtrasToSave('fuerza', {})).toEqual({ rpe: null })
  })
  it('workouts viejos con fatigue se siguen leyendo: rpe y, si no hay, fatigue', () => {
    expect(readEsfuerzo({ rpe: 7, fatigue: 3 })).toBe(7)
    expect(readEsfuerzo({ fatigue: 6 })).toBe(6)
    expect(readEsfuerzo({})).toBeNull()
    expect(esfuerzoDe({ fatigue: 4 })).toBe(4)
    // El estado de las 2 semanas completas mezcla workouts nuevos (rpe) y viejos (fatigue).
    const ws = [
      { type: 'fuerza', date: '2026-12-01', rpe: 8 }, { type: 'fuerza', date: '2026-12-03', fatigue: 8 },
      { type: 'fuerza', date: '2026-12-09', rpe: 8, fatigue: 2 },
    ]
    expect(getFatigueStatus(ws, '2026-12-16')).toMatchObject({ avg: 8, count: 3, high: true })
  })
})

describe('freno por esfuerzo', () => {
  it('sin freno, con la sesión lista, se ofrece + peso', () => {
    const a = hip(LISTO)
    expect(a.suggestType).toBe('weight')
    expect(a.options.weight).not.toBeNull()
  })

  it('esfuerzo 9 o 10 en la última sesión: solo + reps, con el texto corto', () => {
    for (const ultimoEsfuerzo of [9, 10]) {
      const a = hip(LISTO, { ultimoEsfuerzo })
      expect(a).toMatchObject({ suggest: true, suggestType: 'reps', freno: true, frenado: true, setIndex: 2 })
      expect(a.options).toEqual({ weight: null, reps: { weight: 23, reps: 12 }, defaultKey: 'reps' })
      expect(a.newWeight).toBeUndefined()
      // La serie verde del registro recalcula las opciones con el mismo consejo: tampoco hay + peso.
      expect(progressOptionsForSet({ sets: LISTO[0].sets, index: 2, advice: a, level: 'A', equip: 'Barra/Mancuerna' }).weight).toBeNull()
    }
    expect(TEXTO_FRENO).toBe('Tu última sesión fue muy exigente: hoy sumá repeticiones')
  })

  it('con 8 no frena', () => {
    const a = hip(LISTO, { ultimoEsfuerzo: 8 })
    expect(a.suggestType).toBe('weight')
    expect(a.freno).toBeUndefined()
    expect(hayFreno(8)).toBe(false)
    expect(hayFreno(null)).toBe(false)
  })

  it('sin + reps posible (25 reps), con freno no queda nada', () => {
    const tope = [S([23, 25], [23, 25], [23, 25]), S([23, 25], [23, 25], [23, 25])]
    const a = hip(tope, { ultimoEsfuerzo: 9 })
    expect(a.options.defaultKey).toBeNull()
    expect(a.setIndex).toBeNull()
  })

  it('la última sesión de fuerza (cualquier ejercicio), con fatigue en las viejas', () => {
    const ws = [
      { type: 'fuerza', date: '2026-12-10', rpe: 9 },
      { type: 'cardio', date: '2026-12-12', rpe: 10 },
      { type: 'fuerza', date: '2026-12-11', rpe: 6 },
    ]
    expect(esfuerzoUltimaFuerza(ws, '2026-12-14')).toBe(6) // la de cardio no cuenta
    expect(esfuerzoUltimaFuerza([{ type: 'fuerza', date: '2026-12-11', fatigue: 9 }], '2026-12-14')).toBe(9)
    expect(esfuerzoUltimaFuerza([{ type: 'fuerza', date: '2026-12-11' }], '2026-12-14')).toBeNull()
    expect(esfuerzoUltimaFuerza([], '2026-12-14')).toBeNull()
  })
})

describe('series que bajan de peso (25·23·21)', () => {
  it('+ peso sube la última al menos al peso de la anterior: 21 → 23', () => {
    const a = hip([S([25, 10], [23, 10], [21, 10]), S([25, 10], [23, 10], [21, 10])], undefined, [21, 23, 25])
    expect(a.pattern).toBe('mixed')
    expect(a.setIndex).toBe(2)
    expect(a.options.weight.weight).toBe(23)
    expect(a.options.weight.reps).toBeLessThanOrEqual(10)
    expect(a.options.weight.reps).toBeGreaterThanOrEqual(6)
  })
  it('si el siguiente escalón ya pasa a la anterior, queda ese', () => {
    const sets = [{ weight: 25, reps: 10 }, { weight: 21, reps: 10 }, { weight: 23, reps: 10 }]
    const o = progressOptionsForSet({ sets, index: 2, advice: { pattern: 'mixed', workingStart: 0 }, level: 'A', equip: 'Barra/Mancuerna', learnedWeights: [21, 23, 25] })
    expect(o.weight.weight).toBeGreaterThan(23)
  })
})

describe('listos para subir', () => {
  const ejercicio = exercises.find(e => getExerciseUnit({ exerciseId: e.id, name: e.name }) === 'reps'
    && hasProgression({ exerciseId: e.id, name: e.name }) && getEquipCategory(e.equip) !== 'bodyweight')
  const ses = (date, extra = {}) => ({ type: 'fuerza', date, exercises: [{ exerciseId: ejercicio.id, sets: [1, 2, 3].map(() => ({ weight: 20, reps: 20 })) }], ...extra })
  const HOY = '2026-12-14'

  it('el ejercicio con + peso disponible aparece con el peso al que puede subir', () => {
    const r = listosParaSubir({ ids: [ejercicio.id, 'no_existe'], workouts: [ses('2026-12-11'), ses('2026-12-08')], today: HOY })
    expect(Object.keys(r)).toEqual([ejercicio.id])
    expect(r[ejercicio.id]).toBeGreaterThan(20)
  })
  it('con una sola sesión, o con freno por esfuerzo 9-10 (también fatigue vieja), no aparece', () => {
    expect(listosParaSubir({ ids: [ejercicio.id], workouts: [ses('2026-12-11')], today: HOY })).toEqual({})
    expect(listosParaSubir({ ids: [ejercicio.id], workouts: [ses('2026-12-11', { rpe: 9 }), ses('2026-12-08')], today: HOY })).toEqual({})
    expect(listosParaSubir({ ids: [ejercicio.id], workouts: [ses('2026-12-11', { fatigue: 10 }), ses('2026-12-08')], today: HOY })).toEqual({})
    expect(Object.keys(listosParaSubir({ ids: [ejercicio.id], workouts: [ses('2026-12-11', { rpe: 8 }), ses('2026-12-08')], today: HOY }))).toHaveLength(1)
  })
  it('después de un parate largo (baja de pesos) no hay listos', () => {
    expect(listosParaSubir({ ids: [ejercicio.id], workouts: [ses('2026-11-11'), ses('2026-11-08')], today: HOY })).toEqual({})
  })
  it('texto de la tarjeta Hoy', () => {
    expect(textoSubirHoy(0)).toBeNull()
    expect(textoSubirHoy(1)).toBe('Hoy podés subir peso en 1 ejercicio')
    expect(textoSubirHoy(3)).toBe('Hoy podés subir peso en 3 ejercicios')
  })
})
