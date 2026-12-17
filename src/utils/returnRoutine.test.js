import { describe, it, expect } from 'vitest'
import { bajaPorParate, textoBaja, reduceWeight } from './returnRoutine.js'
import { addDays } from './weeks.js'

const HOY = '2026-12-17'
const fuerza = (diasAtras, ids = ['cua_01']) => ({
  type: 'fuerza', date: addDays(HOY, -diasAtras), exercises: ids.map(exerciseId => ({ exerciseId, sets: [{ weight: 20, reps: 8 }] })),
})

describe('baja automática de pesos después de un parate', () => {
  it('14 días: no baja', () => {
    expect(bajaPorParate({ workouts: [fuerza(14)], today: HOY })).toBeNull()
  })
  it('15, 30 y 60 días: baja según la tabla', () => {
    expect(bajaPorParate({ workouts: [fuerza(15)], today: HOY })).toMatchObject({ days: 15, pct: 10 })
    expect(bajaPorParate({ workouts: [fuerza(30)], today: HOY })).toMatchObject({ days: 30, pct: 15 })
    expect(bajaPorParate({ workouts: [fuerza(60)], today: HOY })).toMatchObject({ days: 60, pct: 20 })
  })
  it('principiante y parate por enfermedad o lesión suman 5 % cada uno', () => {
    const profile = { nivel: 'principiante', inactividad: { motivo: 'lesion', lastWorkoutDate: addDays(HOY, -30) } }
    expect(bajaPorParate({ workouts: [fuerza(30)], today: HOY, profile }).pct).toBe(25)
  })
  it('cardio, clase y tabata no cuentan: solo la fuerza corta el parate', () => {
    const otros = ['cardio', 'clase', 'tabata'].map(type => ({ type, date: addDays(HOY, -2) }))
    expect(bajaPorParate({ workouts: [fuerza(20), ...otros], today: HOY })).toMatchObject({ days: 20 })
  })
  it('la segunda sesión después del parate no baja', () => {
    // La primera (ayer o hoy mismo) ya es un entrenamiento de fuerza reciente.
    expect(bajaPorParate({ workouts: [fuerza(30), fuerza(1)], today: HOY })).toBeNull()
    expect(bajaPorParate({ workouts: [fuerza(30), fuerza(0)], today: HOY })).toBeNull()
  })
  it('un ejercicio que no se hizo en un mes no baja si hubo otras sesiones de fuerza en los últimos 14 días', () => {
    const workouts = [fuerza(35, ['cua_01']), fuerza(10, ['pec_03'])]
    expect(bajaPorParate({ workouts, today: HOY })).toBeNull()
  })
  it('sin fuerza previa no hay parate', () => {
    expect(bajaPorParate({ workouts: [], today: HOY })).toBeNull()
  })
  it('texto del cartel', () => {
    expect(textoBaja({ days: 30, pct: 15 })).toBe('Volvés después de 30 días: bajamos los pesos un 15 %')
  })
  it('reduceWeight redondea hacia abajo y nunca sube', () => {
    expect(reduceWeight(20, 10, [])).toBeLessThan(20)
    expect(reduceWeight('', 10)).toBe('')
    expect(reduceWeight(0, 10)).toBe(0)
    expect(reduceWeight(20, 0)).toBe(20)
  })
})
