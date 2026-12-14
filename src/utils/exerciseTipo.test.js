import { describe, it, expect } from 'vitest'
import { getExerciseTipo, isStrengthExercise, isRunnerExercise, isTrainedMuscle } from './exerciseTipo.js'

describe('getExerciseTipo', () => {
  it('devuelve el tipo del catálogo', () => {
    expect(getExerciseTipo({ tipo: 'pliometria' })).toBe('pliometria')
    expect(getExerciseTipo({ tipo: 'movilidad' })).toBe('movilidad')
    expect(getExerciseTipo({ tipo: 'fuerza' })).toBe('fuerza')
  })
  it("sin campo (ejercicios propios, datos viejos) o desconocido → 'fuerza'", () => {
    expect(getExerciseTipo({ id: 'custom_1', name: 'Mío', custom: true })).toBe('fuerza')
    expect(getExerciseTipo({ tipo: 'yoga' })).toBe('fuerza')
    expect(getExerciseTipo(null)).toBe('fuerza')
    expect(getExerciseTipo(undefined)).toBe('fuerza')
  })
  it('isStrengthExercise sigue a getExerciseTipo', () => {
    expect(isStrengthExercise({})).toBe(true)
    expect(isStrengthExercise({ tipo: 'movilidad' })).toBe(false)
  })
})

describe('isRunnerExercise / isTrainedMuscle', () => {
  it('runner: solo true explícito', () => {
    expect(isRunnerExercise({ runner: true })).toBe(true)
    expect(isRunnerExercise({})).toBe(false)
    expect(isRunnerExercise(null)).toBe(false)
  })
  it('Movilidad no cuenta como músculo entrenado', () => {
    expect(isTrainedMuscle('Movilidad')).toBe(false)
    expect(isTrainedMuscle('Gemelos')).toBe(true)
    expect(isTrainedMuscle('')).toBe(false)
    expect(isTrainedMuscle(undefined)).toBe(false)
  })
})
