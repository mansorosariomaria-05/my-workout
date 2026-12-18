import { describe, it, expect } from 'vitest'
import {
  fatigueToSave, RUN_TYPES, runTypeToSave, rpeToSave, readRunType, readRpe, runTypeLabel, rpeGuide, sessionExtrasToSave,
} from './optionalFields.js'

describe('runTypeToSave', () => {
  it('los 7 valores, solo en Running', () => {
    expect(RUN_TYPES.map(t => t.value)).toEqual(['suave', 'larga', 'regenerativo', 'tempo', 'intervalos', 'ritmo_carrera', 'competencia'])
    RUN_TYPES.forEach(t => expect(runTypeToSave(t.value, 'Running')).toBe(t.value))
  })
  it('fuera de Running → null', () => {
    ;['Caminata', 'Bici', 'Tenis', 'otra', '', undefined].forEach(a => expect(runTypeToSave('tempo', a)).toBeNull())
  })
  it('sin elección o valor desconocido → null', () => {
    ;[null, undefined, '', 'fartlek', 0].forEach(v => expect(runTypeToSave(v, 'Running')).toBeNull())
  })
})

describe('rpeToSave', () => {
  it('1 a 10 enteros (también como texto)', () => {
    for (let n = 1; n <= 10; n++) expect(rpeToSave(n)).toBe(n)
    expect(rpeToSave('7')).toBe(7)
  })
  it('sin dato o fuera de rango → null, nunca 0', () => {
    ;[null, undefined, '', 0, '0', -1, 11, 100, 5.5, NaN, 'abc'].forEach(v => expect(rpeToSave(v), String(v)).toBeNull())
  })
})

describe('lectura de workouts viejos', () => {
  it('sin runType ni rpe → null', () => {
    const viejo = { type: 'cardio', activity: 'Running', fatigue: 5 }
    expect(readRunType(viejo)).toBeNull()
    expect(readRpe(viejo)).toBeNull()
    expect(readRunType(null)).toBeNull()
    expect(readRpe(undefined)).toBeNull()
  })
  it('con datos', () => {
    expect(readRunType({ runType: 'larga' })).toBe('larga')
    expect(readRpe({ rpe: 8 })).toBe(8)
    expect(readRunType({ runType: 'otra cosa' })).toBeNull()
    expect(runTypeLabel('ritmo_carrera')).toBe('Ritmo de carrera')
    expect(runTypeLabel(null)).toBeNull()
  })
})

describe('rpeGuide', () => {
  it('guía por rango', () => {
    expect(rpeGuide(null)).toBeNull()
    expect(rpeGuide(1)).toBe('Muy fácil')
    expect(rpeGuide(2)).toBe('Muy fácil')
    expect(rpeGuide(3)).toMatch(/^Fácil/)
    expect(rpeGuide(4)).toMatch(/^Fácil/)
    ;[5, 6, 7].forEach(n => expect(rpeGuide(n)).toMatch(/^Moderado a exigente/))
    ;[8, 9].forEach(n => expect(rpeGuide(n)).toMatch(/^Muy duro/))
    expect(rpeGuide(10)).toBe('Máximo')
  })
})

describe('sessionExtrasToSave (guardado)', () => {
  it('cardio Running con tipo de salida y esfuerzo', () => {
    expect(sessionExtrasToSave('cardio', { activity: 'Running', runType: 'tempo', rpe: 7 })).toEqual({ runType: 'tempo', rpe: 7 })
  })
  it('cardio sin runType ni rpe → null en los dos', () => {
    expect(sessionExtrasToSave('cardio', { activity: 'Running' })).toEqual({ runType: null, rpe: null })
  })
  it('cardio que no es Running: runType null aunque haya quedado elegido en el borrador', () => {
    expect(sessionExtrasToSave('cardio', { activity: 'Bici', runType: 'larga', rpe: 4 })).toEqual({ runType: null, rpe: 4 })
  })
  it('clase: solo rpe', () => {
    expect(sessionExtrasToSave('clase', { clase: 'HIIT', rpe: 9, runType: 'tempo' })).toEqual({ rpe: 9 })
    expect(sessionExtrasToSave('clase', { clase: 'HIIT' })).toEqual({ rpe: null })
  })
  it('rpe fuera de rango → null', () => {
    expect(sessionExtrasToSave('cardio', { activity: 'Running', rpe: 11 }).rpe).toBeNull()
    expect(sessionExtrasToSave('clase', { rpe: 0 }).rpe).toBeNull()
  })
  it('fuerza: solo rpe (el esfuerzo de la sesión)', () => {
    expect(sessionExtrasToSave('fuerza', { rpe: 8, runType: 'tempo' })).toEqual({ rpe: 8 })
  })
  it('fatigue no cambia: no es parte de los campos nuevos y fatigueToSave sigue igual', () => {
    const detail = { activity: 'Running', runType: 'suave', rpe: 3, fatigue: 8 }
    expect(sessionExtrasToSave('cardio', detail)).not.toHaveProperty('fatigue')
    expect(fatigueToSave(8)).toBe(8)
    expect(fatigueToSave(null)).toBeNull()
    expect(fatigueToSave(0)).toBeNull()
  })
})
