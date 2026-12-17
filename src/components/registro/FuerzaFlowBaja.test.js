// Baja automática de pesos después de un parate (15+ días sin fuerza): la precarga baja en cualquier sesión de fuerza y
// aparece el cartel. Entorno Node: se renderiza a HTML y se ejecutan a mano los efectos.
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
const { todayStr } = await import('../../utils/dates.js')
const { addDays } = await import('../../utils/weeks.js')
const { exercises: CATALOGO } = await import('../../data/exercises.js')

const HOY = todayStr()
const fuerzaHace = (dias) => ({ id: `w${dias}`, type: 'fuerza', date: addDays(HOY, -dias), exercises: [{ exerciseId: 'cua_01', sets: [{ reps: 8, weight: 40 }] }] })
const hook = (workouts) => ({
  workouts,
  getLastWeightsForExercise: () => [{ date: '2026-11-01', sets: [{ reps: 8, weight: 40 }, { reps: 8, weight: 40 }] }],
  getExerciseSessions: () => [],
  getPRForExercise: () => null,
  getLearnedWeights: () => [],
})

function montar(workouts, data = {}, initialPlan = null) {
  mountEffects.length = 0
  const onChange = vi.fn()
  const html = renderToStaticMarkup(h(FuerzaFlow, {
    data, onChange, profile: {}, workoutsHook: hook(workouts), deloadHook: { isActive: false }, onTimerStart: () => {}, initialPlan,
  }))
  for (const effect of [...mountEffects]) { try { effect() } catch { /* efecto de DOM */ } }
  return { html, onChange }
}
const pesos = (onChange) => onChange.mock.calls.at(-1)[0].exercises.flatMap(e => e.sets.map(s => s.weight))

describe('baja automática de pesos en la precarga', () => {
  beforeEach(() => vi.clearAllMocks())

  it('14 días: precarga normal y sin cartel', () => {
    const { html, onChange } = montar([fuerzaHace(14)], {}, { lunes: LUNES, dia: 'lun' })
    expect(html).not.toContain('Volvés después de')
    expect(new Set(pesos(onChange))).toEqual(new Set([40]))
  })

  it('30 días: sesión del plan con los pesos bajados y el cartel arriba', () => {
    const { html, onChange } = montar([fuerzaHace(30)], {}, { lunes: LUNES, dia: 'lun' })
    expect(html).toContain('Volvés después de 30 días: bajamos los pesos un 15 %')
    expect(html.indexOf('Volvés después de')).toBeLessThan(html.indexOf('Pre-armada'))
    const p = pesos(onChange)
    expect(p.length).toBeGreaterThan(0)
    p.forEach(w => { expect(w).toBeLessThan(40); expect(w).toBeGreaterThanOrEqual(30) })
  })

  it('también baja lo que se agrega a mano y las rutinas pendientes del generador', () => {
    const ids = CATALOGO.filter(e => e.muscle === 'Pecho').slice(0, 2).map(e => e.id)
    const { onChange } = montar([fuerzaHace(60)], { exercises: [], mode: 'libre', selectedMuscles: [], pendingGeneratedIds: ids })
    const p = pesos(onChange)
    expect(p.length).toBeGreaterThan(0)
    p.forEach(w => expect(w).toBeLessThan(40))
  })

  it('la segunda sesión (ya hay fuerza hoy o ayer) no baja', () => {
    const { html, onChange } = montar([fuerzaHace(30), fuerzaHace(0)], {}, { lunes: LUNES, dia: 'lun' })
    expect(html).not.toContain('Volvés después de')
    expect(new Set(pesos(onChange))).toEqual(new Set([40]))
  })
})