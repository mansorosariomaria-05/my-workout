import { describe, it, expect } from 'vitest'
import { estadoHoy, tiraSemana, anilloSemana } from './inicioPlan.js'
import { armarSemanaPlan, idsDeSesion } from './semanasPlan.js'
import { addDays } from '../weeks.js'

const LUNES = '2026-12-14'
const fecha = (i) => addDays(LUNES, i)
const RESPUESTAS = {
  objetivo: 'fuerza',
  semana: { lun: 'gimnasio', mar: 'running', mie: 'gimnasio', jue: 'clase', vie: 'gimnasio', sab: 'running_largo', dom: 'extra' },
  clases: { jue: 'Strong' }, caminata: { mie: true }, minutos: 75, evitar: { espalda: false },
}
const semana = armarSemanaPlan({ respuestas: RESPUESTAS, lunes: LUNES }).semana
const PLAN = { respuestas: RESPUESTAS, semanas: { [LUNES]: semana } }
// Misma semana con el jueves en Descanso (edición del día).
const PLAN_DESC = { ...PLAN, semanas: { [LUNES]: { ...semana, ediciones: { jue: 'descanso' } } } }

const fuerza = (date, extra = {}) => ({ type: 'fuerza', date, exercises: [], ...extra })
const running = (date) => ({ type: 'cardio', activity: 'Running', date })
const clase = (date) => ({ type: 'clase', clase: 'Strong', date })
const hoyEs = (i, workouts = [], plan = PLAN) => estadoHoy({ plan, lunes: LUNES, hoy: fecha(i), workouts })

describe('tarjeta Hoy', () => {
  it('sin plan: Iniciar plan', () => {
    expect(hoyEs(0, [], null)).toEqual({ estado: 'sin_plan' })
    expect(hoyEs(0, [], { respuestas: {} }).estado).toBe('sin_plan')
  })

  it('gimnasio: rutina, cantidad de ejercicios, Empezar y Versión corta', () => {
    const e = hoyEs(0)
    expect(e.estado).toBe('gimnasio')
    expect(e.nombre).toBe(semana.rutinas.lun.nombre)
    expect(e.ejercicios).toBe(idsDeSesion(semana.rutinas.lun).length)
    expect(e.empezar).toEqual({ path: '/registro', state: { type: 'fuerza', plan: { lunes: LUNES, dia: 'lun', corta: false } } })
    expect(e.corta.state.plan.corta).toBe(true)
    expect(e.caminata).toBe(false)
  })

  it('gimnasio con caminata: "+ Caminata al final"', () => {
    // El miércoles tiene caminata; el lunes está hecho para que no aparezca como pendiente.
    expect(hoyEs(2, [fuerza(fecha(0))]).caminata).toBe(true)
  })

  it('running y running largo: Registrar con la actividad precargada', () => {
    const r = hoyEs(1, [fuerza(fecha(0))])
    expect(r).toMatchObject({ estado: 'running', titulo: 'Running', meta: null })
    expect(r.registrar).toEqual({ path: '/registro', state: { type: 'cardio', detail: { activity: 'Running' } } })
    const l = hoyEs(5, [fuerza(fecha(0)), fuerza(fecha(2)), fuerza(fecha(4))])
    expect(l).toMatchObject({ estado: 'running', titulo: 'Running largo' })
    expect(l.registrar.state.detail).toEqual({ activity: 'Running', runType: 'larga' })
  })

  it('clase: "Clase · Strong" y Registrar con la clase precargada', () => {
    const c = hoyEs(3, [fuerza(fecha(0)), fuerza(fecha(2))])
    expect(c).toMatchObject({ estado: 'clase', titulo: 'Clase · Strong' })
    expect(c.registrar).toEqual({ path: '/registro', state: { type: 'clase', detail: { clase: 'Strong' } } })
  })

  it('extra: Gimnasio corto (de la última sesión de la semana si no queda ninguna) y Running suave', () => {
    const hechos = [fuerza(fecha(0)), fuerza(fecha(2)), fuerza(fecha(4))]
    // Con el running largo el día anterior, una sesión de piernas pesadas no se ofrece: queda Running suave.
    expect(hoyEs(6, hechos)).toMatchObject({ estado: 'extra', gimnasioCorto: null })
    const sinLargo = { ...PLAN, semanas: { [LUNES]: { ...semana, ediciones: { sab: 'descanso' } } } }
    const e = hoyEs(6, hechos, sinLargo)
    expect(e.estado).toBe('extra')
    expect(e.gimnasioCorto.state.plan).toEqual({ lunes: LUNES, dia: 'vie', corta: true, extra: true })
    expect(e.runningSuave.state).toEqual({ type: 'cardio', detail: { activity: 'Running', runType: 'suave' } })
  })

  it('descanso: Hoy descansás', () => {
    expect(hoyEs(3, [fuerza(fecha(0)), fuerza(fecha(2))], PLAN_DESC)).toEqual({ estado: 'descanso' })
  })

  it('ya hecho hoy: Listo por hoy y la próxima sesión', () => {
    const e = hoyEs(0, [fuerza(fecha(0))])
    expect(e.estado).toBe('listo')
    expect(e.proxima).toEqual({ dia: 'mar', diaNombre: 'Martes', texto: 'Running' })
    // Gimnasio del miércoles: la próxima es la clase del jueves.
    expect(hoyEs(2, [fuerza(fecha(0)), fuerza(fecha(2))]).proxima).toEqual({ dia: 'jue', diaNombre: 'Jueves', texto: 'Clase · Strong' })
    // Domingo hecho: la próxima es el lunes de la semana que viene, con su rutina.
    const dom = hoyEs(6, [running(fecha(6))])
    expect(dom.estado).toBe('listo')
    expect(dom.proxima.dia).toBe('lun')
  })

  it('pendiente: un gimnasio anterior sin hacer se ofrece en un Descanso o un Extra', () => {
    const e = hoyEs(3, [fuerza(fecha(0))], PLAN_DESC)
    expect(e).toMatchObject({ estado: 'pendiente', hoy: 'descanso', dia: 'mie', diaNombre: 'Miércoles', nombre: semana.rutinas.mie.nombre })
    expect(e.empezar.state.plan).toEqual({ lunes: LUNES, dia: 'mie', corta: false })
    expect(hoyEs(6, [fuerza(fecha(0)), fuerza(fecha(2))]).estado).toBe('pendiente') // falta el viernes
    // En un día de running no se ofrece.
    expect(hoyEs(1).estado).toBe('running')
  })

  it('una sesión del plan hecha otro día (planDia) cuenta para su día', () => {
    const w = [fuerza(fecha(0)), fuerza(fecha(3), { planDia: { lunes: LUNES, dia: 'mie' } })]
    expect(hoyEs(3, [w[0]], PLAN_DESC).estado).toBe('pendiente')
    expect(hoyEs(3, w, PLAN_DESC).estado).toBe('listo')
  })
})

describe('tira de la semana', () => {
  it('con plan: letra, tipo, hecho y hoy', () => {
    const t = tiraSemana({ plan: PLAN, lunes: LUNES, hoy: fecha(2), workouts: [fuerza(fecha(0)), clase(fecha(1))] })
    expect(t.map(d => d.letra).join('')).toBe('LMXJVSD')
    expect(t.map(d => d.tipo)).toEqual(['gimnasio', 'running', 'gimnasio', 'clase', 'gimnasio', 'running_largo', 'extra'])
    expect(t.map(d => d.hecho)).toEqual([true, false, false, false, false, false, false]) // la clase del martes no es running
    expect(t.filter(d => d.esHoy).map(d => d.dia)).toEqual(['mie'])
    expect(t[1].entrenamientos).toBe(1) // igual se puede ver su detalle
    expect(t[3].futuro).toBe(true)
  })
  it('sin plan: solo los días entrenados', () => {
    const t = tiraSemana({ plan: null, lunes: LUNES, hoy: fecha(4), workouts: [running(fecha(1)), { type: 'pausa', date: fecha(2) }] })
    expect(t.map(d => d.tipo)).toEqual(Array(7).fill(null))
    expect(t.map(d => d.hecho)).toEqual([false, true, false, false, false, false, false])
  })
})

describe('anillo Esta semana', () => {
  const todo = [fuerza(fecha(0)), running(fecha(1)), fuerza(fecha(2)), clase(fecha(3)), fuerza(fecha(4)), running(fecha(5))]
  it('con plan: hechas / planificadas sin contar la extra', () => {
    expect(anilloSemana({ plan: PLAN, lunes: LUNES, workouts: todo.slice(0, 2) })).toMatchObject({ conPlan: true, valor: 2, total: 6, completo: false, extra: false })
  })
  it('completo: dorado (🏅); con la extra también, ⭐', () => {
    expect(anilloSemana({ plan: PLAN, lunes: LUNES, workouts: todo })).toMatchObject({ valor: 6, total: 6, completo: true, extra: false })
    expect(anilloSemana({ plan: PLAN, lunes: LUNES, workouts: [...todo, running(fecha(6))] })).toMatchObject({ completo: true, extra: true })
  })
  it('la extra sola no completa ni da ⭐', () => {
    expect(anilloSemana({ plan: PLAN, lunes: LUNES, workouts: [running(fecha(6))] })).toMatchObject({ valor: 0, completo: false, extra: false })
  })
  it('sin plan: días entrenados sobre el objetivo', () => {
    expect(anilloSemana({ plan: null, lunes: LUNES, workouts: [], diasEntrenados: 2, objetivo: 4 })).toEqual({ conPlan: false, valor: 2, total: 4, unidad: 'días' })
  })
})
