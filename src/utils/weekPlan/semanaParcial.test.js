// Primera semana parcial: los días anteriores al inicio del plan (data/plan.inicio) quedan fuera del plan.
import { describe, it, expect } from 'vitest'
import { armarSemanaPlan, inicioDelPlan, diasDeLaSemana } from './semanasPlan.js'
import { armarSemana } from './semana.js'
import { estadoHoy, tiraSemana, anilloSemana, minimosRacha, planificadasSemana } from './inicioPlan.js'
import { computeStreak } from '../streak.js'
import { addDays } from '../weeks.js'

const LUNES = '2026-12-14'
const RESPUESTAS = {
  objetivo: 'fuerza',
  semana: { lun: 'gimnasio', mar: 'running', mie: 'gimnasio', jue: 'descanso', vie: 'gimnasio', sab: 'running_largo', dom: 'extra' },
  clases: {}, caminata: {}, minutos: 60, evitar: { espalda: false },
}
const planDesde = (inicio, { guardada = true, hoy = inicio } = {}) => ({
  version: 2, respuestas: RESPUESTAS, inicio,
  semanas: guardada ? { [LUNES]: armarSemanaPlan({ respuestas: RESPUESTAS, lunes: LUNES, hoy, inicio }).semana } : {},
})
const fuerza = (date) => ({ type: 'fuerza', date })
const running = (date) => ({ type: 'cardio', activity: 'Running', date })

describe('plan que empieza un jueves', () => {
  const JUEVES = '2026-12-17'
  const plan = planDesde(JUEVES)

  it('lun-mié quedan fuera del plan: sin rutina, sin contar en planificadas ni en la extra', () => {
    const s = plan.semanas[LUNES]
    expect(s.dias.map(d => !!d.antesDelPlan)).toEqual([true, true, true, false, false, false, false])
    expect(Object.keys(s.rutinas)).toEqual(['vie'])
    const a = armarSemana(RESPUESTAS, LUNES, { inicio: JUEVES })
    expect(a.planificadas).toBe(2) // vie gimnasio y sáb running largo
    expect(a.extra).toBe('dom')
    expect(armarSemana(RESPUESTAS, LUNES, { inicio: '2026-12-21' }).extra).toBeNull()
    expect(planificadasSemana(plan, LUNES)).toBe(2)
  })

  it('tira: sin ícono ni apagado, ✓ si se entrenó; no editables', () => {
    const tira = tiraSemana({ plan, lunes: LUNES, hoy: JUEVES, workouts: [running('2026-12-15')] })
    const [lun, mar, mie, jue] = tira
    expect([lun, mar, mie].every(d => d.antesDelPlan && d.tipo === null && !d.pasado && !d.editable)).toBe(true)
    expect(lun.hecho).toBe(false)
    expect(mar.hecho).toBe(true)
    expect(jue.antesDelPlan).toBe(false)
  })

  it('anillo: hechas / planificadas solo desde el jueves', () => {
    const r = anilloSemana({ plan, lunes: LUNES, workouts: [fuerza(LUNES), fuerza('2026-12-18')] })
    expect([r.valor, r.total]).toEqual([1, 2])
  })

  it('Hoy no ofrece como pendiente un gimnasio anterior al inicio', () => {
    expect(estadoHoy({ plan, lunes: LUNES, hoy: JUEVES, workouts: [] }).estado).toBe('descanso')
    // Sin inicio, el miércoles sin hacer sí quedaría pendiente.
    const sinInicio = { ...planDesde(null), inicio: undefined }
    expect(estadoHoy({ plan: sinInicio, lunes: LUNES, hoy: JUEVES, workouts: [] }).estado).toBe('pendiente')
  })

  it('sin la semana guardada (armada desde las respuestas), igual', () => {
    const p = planDesde(JUEVES, { guardada: false })
    expect(tiraSemana({ plan: p, lunes: LUNES, hoy: JUEVES }).slice(0, 3).every(d => d.antesDelPlan)).toBe(true)
    expect(anilloSemana({ plan: p, lunes: LUNES }).total).toBe(2)
  })

  it('racha: el mínimo de esa semana es min(3, planificadas desde el inicio) y cuentan los días de lun-mié', () => {
    expect(minimosRacha(plan)).toEqual({ [LUNES]: 2 })
    const workouts = [fuerza(LUNES), running('2026-12-15')] // los dos antes del inicio
    const domingo = addDays(LUNES, 6)
    expect(computeStreak(workouts, {}, domingo, minimosRacha(plan)).current).toBe(1)
    expect(computeStreak(workouts, {}, domingo).current).toBe(0) // con el mínimo de siempre (3) no sumaba
  })
})

describe('plan que empieza un lunes', () => {
  it('nada cambia', () => {
    const plan = planDesde(LUNES)
    const sinInicio = { ...planDesde(null) }
    expect(plan.semanas[LUNES].dias.some(d => d.antesDelPlan)).toBe(false)
    expect(Object.keys(plan.semanas[LUNES].rutinas)).toEqual(Object.keys(sinInicio.semanas[LUNES].rutinas))
    expect(minimosRacha(plan)).toEqual({ [LUNES]: 5 }) // semana completa: mínimo 3
    expect(anilloSemana({ plan, lunes: LUNES }).total).toBe(5)
    expect(planificadasSemana(plan, LUNES)).toBe(5)
  })
})

describe('plan que empieza un domingo', () => {
  it('0 planificadas desde ahí (solo la extra): la semana es neutra en la racha', () => {
    const DOMINGO = '2026-12-20'
    const plan = planDesde(DOMINGO)
    expect(minimosRacha(plan)).toEqual({ [LUNES]: 0 })
    expect(anilloSemana({ plan, lunes: LUNES }).total).toBe(0)
    // Semana anterior con 3 días (suma 1); la del inicio sin entrenar no corta; la siguiente vuelve a sumar.
    const antes = addDays(LUNES, -7)
    const workouts = [fuerza(antes), fuerza(addDays(antes, 2)), fuerza(addDays(antes, 4)),
      fuerza(addDays(LUNES, 7)), fuerza(addDays(LUNES, 9)), fuerza(addDays(LUNES, 11))]
    const hoy = addDays(LUNES, 13)
    expect(computeStreak(workouts, {}, hoy, minimosRacha(plan)).current).toBe(2)
    expect(computeStreak(workouts, {}, hoy).current).toBe(1) // sin el mínimo parcial, esa semana cortaba
  })
})

describe('planes viejos sin inicio', () => {
  const semanas = { [LUNES]: { dias: [] }, [addDays(LUNES, 7)]: { dias: [] } }

  it('usa la fecha guardada más vieja (creadoEl / actualizadoEl), Timestamp o { seconds }', () => {
    const ts = (y, m, d) => ({ toDate: () => new Date(y, m - 1, d, 12) })
    expect(inicioDelPlan({ respuestas: RESPUESTAS, actualizadoEl: ts(2026, 12, 16), semanas })).toBe('2026-12-16')
    expect(inicioDelPlan({ respuestas: RESPUESTAS, creadoEl: ts(2026, 12, 15), actualizadoEl: ts(2026, 12, 17) })).toBe('2026-12-15')
    expect(inicioDelPlan({ respuestas: RESPUESTAS, actualizadoEl: { seconds: new Date(2026, 11, 16, 12).getTime() / 1000 } })).toBe('2026-12-16')
  })

  it('sin fechas: el lunes de la primera semana guardada; una fecha posterior a esa semana no vale', () => {
    expect(inicioDelPlan({ respuestas: RESPUESTAS, semanas })).toBe(LUNES)
    const tarde = { toDate: () => new Date(2026, 11, 24, 12) }
    expect(inicioDelPlan({ respuestas: RESPUESTAS, actualizadoEl: tarde, semanas })).toBe(LUNES)
    expect(inicioDelPlan({ respuestas: RESPUESTAS })).toBeNull()
  })

  it('el inicio guardado manda', () => {
    expect(inicioDelPlan({ inicio: '2026-12-17', actualizadoEl: { seconds: 0 } })).toBe('2026-12-17')
  })

  it('una semana guardada antes de este cambio (sin antesDelPlan) se lee igual con el inicio', () => {
    const vieja = armarSemanaPlan({ respuestas: RESPUESTAS, lunes: LUNES }).semana
    const dias = diasDeLaSemana(vieja, LUNES, [], { inicio: '2026-12-17' })
    expect(dias.slice(0, 3).every(d => d.antesDelPlan && d.tipo === null && d.rutina === null)).toBe(true)
    expect(dias[4].tipo).toBe('gimnasio')
  })
})
