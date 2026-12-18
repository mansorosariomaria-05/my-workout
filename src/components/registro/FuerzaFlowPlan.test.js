// Sesión del plan en el registro: carga la rutina del día (completa o corta) con la precarga de siempre, el interruptor
// "Con máquinas" y el aviso de qué día del plan es. Entorno Node: se renderiza a HTML y se ejecutan a mano los efectos.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const mountEffects = []
vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, useEffect: (fn) => { mountEffects.push(fn) } }
})

const db = vi.hoisted(() => ({
  getCustomExercises: vi.fn(() => Promise.resolve([])),
  saveCustomExercise: vi.fn(() => Promise.resolve()),
  getCustomRoutines: vi.fn(() => Promise.resolve([])),
  getNeverList: vi.fn(() => Promise.resolve([])),
  getPlan: vi.fn(() => Promise.resolve(null)),
}))
vi.mock('../../services/db', () => db)
vi.mock('../../context/AuthContext', () => ({ useAuthContext: () => ({ user: { uid: 'u1' } }) }))

const { armarSemanaPlan } = await import('../../utils/weekPlan/semanasPlan.js')
const LUNES = '2026-12-14'
const RESPUESTAS = {
  objetivo: 'fuerza',
  semana: { lun: 'gimnasio', mar: 'running', mie: 'gimnasio', jue: 'descanso', vie: 'gimnasio', sab: 'running_largo', dom: 'extra' },
  clases: {}, caminata: {}, minutos: 75, evitar: { espalda: false },
}
const semana = armarSemanaPlan({ respuestas: RESPUESTAS, lunes: LUNES }).semana
const PLAN = { respuestas: RESPUESTAS, semanas: { [LUNES]: semana } }
vi.mock('../../hooks/usePlan', () => ({ usePlan: () => ({ plan: PLAN, loaded: true }) }))

const { default: FuerzaFlow } = await import('./FuerzaFlow.jsx')

// Precarga: la última sesión de cada ejercicio (acá, 4×8 con 20 kg para todos).
const workoutsHook = {
  workouts: [],
  getLastWeightsForExercise: () => [{ date: '2026-12-01', sets: [{ reps: 8, weight: 20 }, { reps: 8, weight: 20 }, { reps: 8, weight: 20 }, { reps: 8, weight: 20 }] }],
  getExerciseSessions: () => [],
  getPRForExercise: () => null,
  getLearnedWeights: () => [20],
}

function montar(data, initialPlan = null) {
  mountEffects.length = 0
  const onChange = vi.fn()
  const html = renderToStaticMarkup(h(FuerzaFlow, {
    data, onChange, profile: {}, workoutsHook, deloadHook: { isActive: false }, onTimerStart: () => {}, initialPlan,
  }))
  // Los efectos de las tarjetas usan el DOM (no hay en Node): se ignoran sus errores.
  for (const effect of [...mountEffects]) { try { effect() } catch { /* efecto de DOM */ } }
  return { html, onChange }
}

describe('sesión del plan en el registro', () => {
  beforeEach(() => vi.clearAllMocks())

  it('Empezar: carga la rutina del día en orden, con la precarga de la última sesión', () => {
    const { onChange } = montar({}, { lunes: LUNES, dia: 'lun', corta: false })
    const data = onChange.mock.calls.at(-1)[0]
    expect(data.exercises.map(e => e.exerciseId)).toEqual(semana.rutinas.lun.ids)
    expect(data.exercises[0].sets).toEqual(Array.from({ length: 4 }, () => ({ reps: 8, weight: 20 })))
    expect(data.planSesion).toEqual({ lunes: LUNES, dia: 'lun', corta: false, conMaquinas: false, nombre: semana.rutinas.lun.nombre })
  })

  it('Versión corta: solo los dos primeros pares', () => {
    const { onChange } = montar({}, { lunes: LUNES, dia: 'lun', corta: true })
    expect(onChange.mock.calls.at(-1)[0].exercises.map(e => e.exerciseId)).toEqual(semana.rutinas.lun.ids.slice(0, 4))
  })

  it('no pisa una sesión que ya tiene ejercicios (borrador)', () => {
    const { onChange } = montar({ exercises: [{ exerciseId: 'pec_03', sets: [] }] }, { lunes: LUNES, dia: 'lun' })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('el interruptor "Con máquinas" aparece solo en sesiones del plan, apagado por defecto', () => {
    const exercises = semana.rutinas.lun.ids.map(id => ({ exerciseId: id, sets: [{ reps: 8, weight: 20 }] }))
    const planSesion = { lunes: LUNES, dia: 'lun', corta: false, conMaquinas: false, nombre: semana.rutinas.lun.nombre }
    const conPlan = montar({ exercises, planSesion, mode: 'prearmada' }).html
    expect(conPlan).toContain('Con máquinas')
    expect(conPlan).toContain('aria-checked="false"')
    expect(conPlan).toContain(semana.rutinas.lun.nombre)
    expect(montar({ exercises, mode: 'prearmada' }).html).not.toContain('Con máquinas')
  })

  it('"Versión corta": debajo de "Con máquinas", apagado por defecto y prendido si la sesión se abrió corta', () => {
    const exercises = semana.rutinas.lun.ids.map(id => ({ exerciseId: id, sets: [{ reps: 8, weight: 20 }] }))
    const planSesion = { lunes: LUNES, dia: 'lun', corta: false, conMaquinas: false, nombre: semana.rutinas.lun.nombre }
    const html = montar({ exercises, planSesion, mode: 'prearmada' }).html
    expect(html).toContain('Versión corta')
    expect(html.indexOf('Con máquinas')).toBeLessThan(html.indexOf('Versión corta'))
    expect(html.match(/role="switch" aria-checked="false"/g)).toHaveLength(2)
    const corta = montar({ exercises: exercises.slice(0, 4), planSesion: { ...planSesion, corta: true }, mode: 'prearmada' }).html
    expect(corta.slice(corta.indexOf('Con máquinas'))).toMatch(/aria-checked="true"[^]*Versión corta/)
    expect(montar({ exercises, mode: 'prearmada' }).html).not.toContain('Versión corta')
  })

  it('"Gimnasio corto" de un Extra abre la sesión con la versión corta prendida', () => {
    const { onChange } = montar({}, { lunes: LUNES, dia: 'lun', corta: true, extra: true })
    expect(onChange.mock.calls.at(-1)[0].planSesion).toMatchObject({ corta: true, extra: true })
  })
})

it('explica la reducción sin activar versión corta en el registro', () => {
  const r = semana.rutinas.lun
  try {
    semana.rutinas.lun = { ...r, minutosGenerados: 30, minutosSolicitados: 90 }
    const planSesion = { lunes: LUNES, dia: 'lun', corta: false, conMaquinas: false, nombre: r.nombre }
    const { html } = montar({ exercises: r.ids.map(exerciseId => ({ exerciseId, sets: [{ reps: 8, weight: 10 }] })), planSesion, mode: 'prearmada' })
    expect(html).toContain('90 a 30 min')
    expect(html).toContain('Versión corta')
  } finally { semana.rutinas.lun = r }
})
