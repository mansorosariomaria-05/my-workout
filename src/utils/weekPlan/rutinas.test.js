// Estancamiento de los principales (sinMejora). El armado de las sesiones está en ejerciciosFoco.test.js.
import { describe, it, expect } from 'vitest'
import { sinMejora, SEMANAS_BLOQUE } from './rutinas.js'
import { addDays } from '../weeks.js'

const LUNES = '2026-12-14'
// 4 sesiones de un ejercicio desde `desde`, con el peso/reps de cada una.
const sesiones = (id, desde, marcas) => marcas.map(([w, r], i) => ({
  type: 'fuerza', date: addDays(desde, 2 + i * 7),
  exercises: [{ exerciseId: id, sets: [{ weight: w, reps: r }, { weight: w, reps: r }, { weight: w, reps: r }] }],
}))

describe('sinMejora', () => {
  const lunes = addDays(LUNES, 35)
  it('3 sesiones sin mejorar → true; con más peso o más repeticiones → false', () => {
    expect(SEMANAS_BLOQUE).toBe(6)
    const estancado = sesiones('glut_02', LUNES, [[20, 10], [20, 10], [20, 9], [20, 9]])
    expect(sinMejora(estancado, 'glut_02', LUNES, lunes)).toBe(true)
    expect(sinMejora(sesiones('glut_02', LUNES, [[20, 10], [20, 10], [22, 8], [22, 8]]), 'glut_02', LUNES, lunes)).toBe(false)
    expect(sinMejora(sesiones('glut_02', LUNES, [[20, 10], [20, 10], [20, 10], [20, 11]]), 'glut_02', LUNES, lunes)).toBe(false)
  })
  it('hacen falta 4 sesiones dentro del rango', () => {
    const estancado = sesiones('glut_02', LUNES, [[20, 10], [20, 10], [20, 9], [20, 9]])
    expect(sinMejora(estancado.slice(1), 'glut_02', LUNES, lunes)).toBe(false)
    expect(sinMejora(estancado, 'glut_02', addDays(LUNES, 8), lunes)).toBe(false)
    expect(sinMejora(estancado, 'glut_02', LUNES, addDays(LUNES, 20))).toBe(false)
  })
})
