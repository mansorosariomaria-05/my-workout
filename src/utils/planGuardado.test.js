// Lo que se sigue leyendo del plan semanal eliminado (planGuardado.js).
import { describe, it, expect } from 'vitest'
import { minimosRacha, evitabaEspalda } from './planGuardado.js'
import { computeStreak } from './streak.js'
import { addDays } from './weeks.js'

const LUNES = '2026-12-14'
const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']
const semana = (lunes, tipos, cambios = {}) => ({ dias: DIAS.map((dia, i) => ({ dia, fecha: addDays(lunes, i), tipo: tipos[i], ...(cambios[dia] ?? {}) })), ediciones: {} })
const DOS = ['gimnasio', 'descanso', 'running', 'descanso', 'descanso', 'extra', 'descanso']
const respuestas = { objetivo: 'fuerza', semana: Object.fromEntries(DIAS.map((d, i) => [d, DOS[i]])) }

describe('mínimo de la racha de las semanas que tuvieron plan', () => {
  it('cuenta las sesiones planificadas, sin Descanso ni Extra, y respeta el cambio de un día', () => {
    const s = semana(LUNES, DOS)
    expect(minimosRacha({ respuestas, inicio: LUNES, semanas: { [LUNES]: s } })).toEqual({ [LUNES]: 2 })
    expect(minimosRacha({ respuestas, inicio: LUNES, semanas: { [LUNES]: { ...s, ediciones: { mar: 'clase' } } } })).toEqual({ [LUNES]: 3 })
  })
  it('los días anteriores al inicio y los no disponibles no cuentan', () => {
    expect(minimosRacha({ respuestas, inicio: addDays(LUNES, 1), semanas: { [LUNES]: semana(LUNES, DOS) } })).toEqual({ [LUNES]: 1 })
    expect(minimosRacha({ respuestas, inicio: LUNES, semanas: { [LUNES]: semana(LUNES, DOS, { lun: { noDisponible: true } }) } })).toEqual({ [LUNES]: 1 })
  })
  it('un descanso sugerido cuenta recién cuando la semana terminó', () => {
    const plan = { respuestas, inicio: LUNES, semanas: { [LUNES]: semana(LUNES, DOS, { lun: { descansoSugerido: true } }) } }
    expect(minimosRacha(plan, LUNES)).toEqual({ [LUNES]: 1 })
    expect(minimosRacha(plan, addDays(LUNES, 7))).toEqual({ [LUNES]: 2 })
  })
  it('la semana del inicio, si no quedó guardada, sale de las respuestas', () => {
    expect(minimosRacha({ respuestas, inicio: addDays(LUNES, 1), semanas: {} })).toEqual({ [LUNES]: 1 })
  })
  it('sin plan, sin respuestas o con datos de otra forma: {}', () => {
    for (const p of [null, undefined, {}, { semanas: { [LUNES]: semana(LUNES, DOS) } }, { respuestas, semanas: [1, 2] }]) expect(minimosRacha(p)).toEqual({})
  })
  it('la racha no se corta por una semana cumplida con 2 días planificados; las de después piden 3', () => {
    const dia = (n) => ({ type: 'cardio', date: addDays(LUNES, n) })
    const minimos = minimosRacha({ respuestas, inicio: LUNES, semanas: { [LUNES]: semana(LUNES, DOS) } }, addDays(LUNES, 14))
    const workouts = [dia(0), dia(2), dia(7), dia(8)]
    expect(computeStreak(workouts, {}, addDays(LUNES, 8), minimos).current).toBe(1)
    expect(computeStreak([...workouts, dia(9)], {}, addDays(LUNES, 9), minimos).current).toBe(2)
    expect(computeStreak(workouts, {}, addDays(LUNES, 14), minimos).current).toBe(0)
  })
})

it('peso en la espalda baja: lo elegido en el cuestionario, también en las respuestas de la primera versión', () => {
  expect(evitabaEspalda({ respuestas: { objetivo: 'fuerza', evitar: { espalda: true } } })).toBe(true)
  expect(evitabaEspalda({ respuestas: { objetivo: 'fuerza', evitar: { espalda: false } } })).toBe(false)
  expect(evitabaEspalda({ respuestas: { objetivoPrincipal: 'x', lesiones: { tiene: true, detalle: 'Dolor lumbar' } } })).toBe(true)
  expect(evitabaEspalda({ respuestas: { objetivoPrincipal: 'x', lesiones: { tiene: false, detalle: 'lumbar' } } })).toBe(false)
  expect(evitabaEspalda(null)).toBe(false)
})
