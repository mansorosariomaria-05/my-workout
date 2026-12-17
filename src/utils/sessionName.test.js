import { describe, it, expect } from 'vitest'
import { nombreSesion } from './sessionName.js'

const sets = (n) => Array.from({ length: n }, () => ({ reps: 10, weight: 20 }))
const ex = (muscle, n = 3, extra = {}) => ({ name: `${muscle} ej`, muscle, sets: sets(n), ...extra })

describe('nombreSesion', () => {
  it('Hip Thrust + Jalón + Step-up + Press hombros + B-stance + Gemelos (3 series c/u) → "Glúteos y Espalda"', () => {
    const exercises = [
      ex('Glúteos', 3, { name: 'Hip Thrust' }),
      ex('Espalda', 3, { name: 'Jalón al pecho' }),
      ex('Glúteos', 3, { name: 'Step-ups al cajón alto' }),
      ex('Hombros', 3, { name: 'Press hombros' }),
      ex('Isquios', 3, { name: 'Peso muerto B-stance' }),
      ex('Gemelos', 3, { name: 'Elevación de talones de pie' }),
    ]
    expect(nombreSesion(exercises)).toBe('Glúteos y Espalda')
  })

  it('solo piernas: los dos de abajo con más series', () => {
    expect(nombreSesion([ex('Cuádriceps', 4), ex('Glúteos', 5), ex('Gemelos', 2)])).toBe('Glúteos y Cuádriceps')
  })

  it('solo arriba: los dos de arriba con más series', () => {
    expect(nombreSesion([ex('Bíceps', 3), ex('Pecho', 4), ex('Tríceps', 4)])).toBe('Pecho y Tríceps')
  })

  it('un solo músculo: ese solo', () => {
    expect(nombreSesion([ex('Pecho'), ex('Pecho', 4)])).toBe('Pecho')
  })

  it('core solo aparece si no hay otro músculo', () => {
    expect(nombreSesion([ex('Abdominales', 3)])).toBe('Abdominales')
    expect(nombreSesion([ex('Core & Estabilidad', 4), ex('Abdominales', 3)])).toBe('Core & Estabilidad y Abdominales')
    expect(nombreSesion([ex('Abdominales', 9), ex('Hombros', 1)])).toBe('Hombros')
    expect(nombreSesion([ex('Abdominales', 9), ex('Glúteos', 1), ex('Pecho', 1)])).toBe('Glúteos y Pecho')
  })

  it('empate: gana el que aparece primero en la rutina', () => {
    expect(nombreSesion([ex('Cuádriceps', 3), ex('Glúteos', 3), ex('Bíceps', 3), ex('Espalda', 3)])).toBe('Cuádriceps y Bíceps')
    expect(nombreSesion([ex('Glúteos', 3), ex('Cuádriceps', 3), ex('Espalda', 3), ex('Bíceps', 3)])).toBe('Glúteos y Espalda')
    expect(nombreSesion([ex('Core & Estabilidad', 3), ex('Abdominales', 3)])).toBe('Core & Estabilidad y Abdominales')
    // Más series gana aunque aparezca después.
    expect(nombreSesion([ex('Hombros', 3), ex('Gemelos', 3), ex('Espalda', 4)])).toBe('Gemelos y Espalda')
  })

  it('usa originalMuscle si existe (ejercicio reemplazado)', () => {
    expect(nombreSesion([ex('Glúteos', 3, { originalMuscle: 'Isquios' }), ex('Pecho', 2)])).toBe('Isquios y Pecho')
  })

  it('ejercicios sin series (rutina generada) suman 1 cada uno', () => {
    const generated = [{ muscle: 'Pecho', sets: 3 }, { muscle: 'Cuádriceps' }, { muscle: 'Cuádriceps', sets: [] }, { muscle: 'Glúteos' }]
    expect(nombreSesion(generated)).toBe('Cuádriceps y Pecho')
  })

  it('movilidad no cuenta; lista vacía, sin datos o sin músculos válidos → "Fuerza"', () => {
    expect(nombreSesion([ex('Movilidad', 5), ex('Hombros', 1)])).toBe('Hombros')
    expect(nombreSesion([])).toBe('Fuerza')
    expect(nombreSesion(undefined)).toBe('Fuerza')
    expect(nombreSesion([ex('Movilidad', 3), { name: 'sin músculo' }])).toBe('Fuerza')
  })
})
