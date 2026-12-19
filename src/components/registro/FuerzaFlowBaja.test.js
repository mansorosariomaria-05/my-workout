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
  getNeverList: vi.fn(() => Promise.resolve({ ids: [], cache: false })),
  getPlan: vi.fn(() => Promise.resolve(null)),
}))
vi.mock('../../services/db', () => db)
vi.mock('../../context/AuthContext', () => ({ useAuthContext: () => ({ user: { uid: 'u1' } }) }))

const { default: FuerzaFlow } = await import('./FuerzaFlow.jsx')
const { todayStr } = await import('../../utils/dates.js')
const { addDays } = await import('../../utils/weeks.js')
const { exercises: CATALOGO } = await import('../../data/exercises.js')

const RUTINA = 'rutina-cadena-posterior'
const HOY = todayStr()
const fuerzaHace = (dias) => ({ id: `w${dias}`, type: 'fuerza', date: addDays(HOY, -dias), exercises: [{ exerciseId: 'cua_01', sets: [{ reps: 8, weight: 40 }] }] })
const hook = (workouts) => ({
  workouts,
  getLastWeightsForExercise: () => [{ date: '2026-11-01', sets: [{ reps: 8, weight: 40 }, { reps: 8, weight: 40 }] }],
  getExerciseSessions: () => [],
  getPRForExercise: () => null,
  getLearnedWeights: () => [],
})

function montar(workouts, data = {}, initialRoutineId = null, extraHook = {}) {
  mountEffects.length = 0
  const onChange = vi.fn()
  const html = renderToStaticMarkup(h(FuerzaFlow, {
    data, onChange, profile: {}, workoutsHook: { ...hook(workouts), ...extraHook }, deloadHook: { isActive: false }, onTimerStart: () => {}, initialRoutineId,
  }))
  for (const effect of [...mountEffects]) { try { effect() } catch { /* efecto de DOM */ } }
  return { html, onChange }
}
const pesos = (onChange) => onChange.mock.calls.at(-1)[0].exercises.flatMap(e => e.sets.map(s => s.weight))

describe('baja automática de pesos en la precarga', () => {
  beforeEach(() => vi.clearAllMocks())

  it('14 días: precarga normal y sin cartel', () => {
    const { html, onChange } = montar([fuerzaHace(14)], {}, RUTINA)
    expect(html).not.toContain('Volvés después de')
    expect(new Set(pesos(onChange))).toEqual(new Set([40]))
  })

  it('30 días: rutina prearmada con los pesos bajados y el cartel arriba', () => {
    const { html, onChange } = montar([fuerzaHace(30)], {}, RUTINA)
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
    const { html, onChange } = montar([fuerzaHace(30), fuerzaHace(0)], {}, RUTINA)
    expect(html).not.toContain('Volvés después de')
    expect(new Set(pesos(onChange))).toEqual(new Set([40]))
  })
})

describe('series de la precarga', () => {
  const series = (onChange) => onChange.mock.calls.at(-1)[0].exercises.map(e => e.sets.length)

  it('rutina prearmada: cada ejercicio trae las series de la última vez, sin importar su lugar en la lista', () => {
    const { onChange } = montar([fuerzaHace(3)], {}, RUTINA)
    expect(new Set(series(onChange))).toEqual(new Set([2]))
  })

  it('rutina generada sin historial: 3 series en todos', () => {
    const ids = CATALOGO.filter(e => e.muscle === 'Pecho').slice(0, 4).map(e => e.id)
    const { onChange } = montar([], { exercises: [], mode: 'libre', selectedMuscles: [], pendingGeneratedIds: ids }, null, { getLastWeightsForExercise: () => [] })
    expect(series(onChange)).toEqual([3, 3, 3, 3])
  })

  it('un borrador que quedó de una sesión del plan se abre sin errores', () => {
    const ex = CATALOGO.find(e => e.id === 'cua_01')
    const { html } = montar([], { mode: 'prearmada', exercises: [{ exerciseId: ex.id, name: ex.name, muscle: ex.muscle, sets: [{ reps: 8, weight: 40 }] }], planSesion: { lunes: '2026-12-14', dia: 'lun', corta: true, nombre: 'Cadera' } })
    expect(html).toContain(ex.name)
    expect(html).not.toContain('Versión corta')
  })
})
