// Montar el flujo de fuerza no borra ejercicios propios. Antes, FuerzaFlow borraba al montarse los ejercicios
// propios llamados "Reverse Frog" o "Abducción con pausa". Entorno Node sin DOM: se renderiza a HTML y después se
// ejecutan a mano los efectos de montaje (useEffect se intercepta), como haría React al montar.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const mountEffects = []
vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, useEffect: (fn) => { mountEffects.push(fn) } }
})

const db = vi.hoisted(() => ({
  getCustomExercises: vi.fn(),
  deleteCustomExercise: vi.fn(() => Promise.resolve()),
  saveCustomExercise: vi.fn(() => Promise.resolve()),
  getCustomRoutines: vi.fn(() => Promise.resolve([])),
  getNeverList: vi.fn(() => Promise.resolve([])),
  getPlan: vi.fn(() => Promise.resolve(null)),
}))
vi.mock('../../services/db', () => db)
vi.mock('../../context/AuthContext', () => ({ useAuthContext: () => ({ user: { uid: 'u1' } }) }))

const { default: FuerzaFlow } = await import('./FuerzaFlow.jsx')

const workoutsHook = {
  workouts: [],
  getLastWeightsForExercise: () => null,
  getExerciseSessions: () => [],
  getPRForExercise: () => null,
  getLearnedWeights: () => [],
}

async function mount() {
  mountEffects.length = 0
  renderToStaticMarkup(h(FuerzaFlow, {
    data: {}, onChange: () => {}, profile: {}, workoutsHook, deloadHook: { isActive: false }, onTimerStart: () => {},
  }))
  for (const effect of [...mountEffects]) effect()
  await new Promise(r => setTimeout(r, 0)) // deja resolver las lecturas
}

describe('FuerzaFlow al montarse', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lee los ejercicios propios y no borra ninguno (ni "Reverse Frog" ni "Abducción con pausa")', async () => {
    db.getCustomExercises.mockResolvedValue([
      { id: 'custom_1', name: 'Reverse Frog', muscle: 'Glúteos' },
      { id: 'custom_2', name: 'Abducción con pausa', muscle: 'Abductores' },
      { id: 'custom_3', name: 'Mi ejercicio', muscle: 'Pecho' },
    ])
    await mount()
    expect(db.getCustomExercises).toHaveBeenCalledWith('u1')
    expect(db.deleteCustomExercise).not.toHaveBeenCalled()
  })

  it('sin conexión (la lectura falla) no rompe ni borra nada', async () => {
    db.getCustomExercises.mockRejectedValue(new Error('offline'))
    await expect(mount()).resolves.toBeUndefined()
    expect(db.deleteCustomExercise).not.toHaveBeenCalled()
  })
})

describe('serie de progreso en el registro: sobre una serie existente, sin filas nuevas', () => {
  beforeEach(() => { vi.clearAllMocks(); db.getCustomExercises.mockResolvedValue([]) })

  const session = (pairs) => ({ date: '2026-12-01', sets: pairs.map(([weight, reps]) => ({ weight, reps })) })
  const hookWith = (history) => ({ ...workoutsHook, getLastWeightsForExercise: () => history, getLearnedWeights: () => [23, 25] })
  const entry = (pairs) => ({ exerciseId: 'glut_01', name: 'Hip Thrust', muscle: 'Glúteos', originalMuscle: 'Glúteos', unit: 'reps',
    sets: pairs.map(([weight, reps]) => ({ weight, reps })) })
  const render = (data, hook) => {
    let changed = null
    mountEffects.length = 0
    const html = renderToStaticMarkup(h(FuerzaFlow, {
      data, onChange: (d) => { changed = d }, profile: {}, workoutsHook: hook, deloadHook: { isActive: false }, onTimerStart: () => {},
    }))
    // Algunos efectos de montaje usan el DOM (no existe en Node): se ignoran; el que marca la serie verde no.
    for (const effect of [...mountEffects]) { try { effect() } catch (e) { if (!/document|window/.test(String(e))) throw e } }
    return { html, changed }
  }
  const rows = (html) => (html.match(/aria-label="Eliminar serie \d+"/g) ?? []).length

  it('escalera 23·23·25: marca en verde la 2ª serie con sus opciones y no agrega filas', () => {
    const pairs = [[23, 10], [23, 10], [25, 6]]
    const hook = hookWith([session(pairs)])
    const data = { exercises: [entry(pairs)], mode: 'libre' }
    const first = render(data, hook)
    const sets = first.changed.exercises[0].sets
    expect(sets).toHaveLength(3)
    expect(sets.map(s => !!s._progress)).toEqual([false, true, false])
    expect(sets[1]._progress.weight).toEqual({ weight: 25, reps: 6 })
    expect(sets[1].weight).toBe(23)                                       // sin tocar: queda con lo precargado
    expect(first.changed.exercises[0].progressMarked).toBe(true)

    const { html } = render(first.changed, hook)
    expect(rows(html)).toBe(3)
    expect((html.match(/data-progress="suggested"/g) ?? []).length).toBe(1)
    expect(html).toContain('+ peso')
    expect(html).toContain('+ reps')
  })

  it('sin sugerencia (la de 25 en 5 reps): ninguna serie verde y el objetivo de la escalera', () => {
    const pairs = [[23, 10], [23, 10], [25, 5]]
    const hook = hookWith([session(pairs)])
    const { html, changed } = render({ exercises: [entry(pairs)], mode: 'libre' }, hook)
    expect(changed?.exercises?.[0]?.progressMarked).toBeFalsy()
    expect(rows(html)).toBe(3)
    expect(html).not.toContain('data-progress')
    expect(html).toContain('Objetivo: 6 reps en las series de 25')
  })

  it('si la serie verde ya se borró (progressMarked), la sugerencia no pasa a otra serie', () => {
    const pairs = [[23, 10], [23, 10], [25, 6]]
    const hook = hookWith([session(pairs)])
    const data = { exercises: [{ ...entry([[23, 10], [25, 6]]), progressMarked: true }], mode: 'libre' }
    const { html, changed } = render(data, hook)
    expect(changed?.exercises?.[0]?.sets?.some(s => s._progress)).toBeFalsy()
    expect(html).not.toContain('data-progress')
  })
})

describe('pares y descanso en el registro', () => {
  beforeEach(() => { vi.clearAllMocks(); db.getCustomExercises.mockResolvedValue([]) })
  const ent = (exerciseId, extra = {}) => ({ exerciseId, name: exerciseId, muscle: 'X', unit: 'reps', sets: [{ weight: 10, reps: 10 }], ...extra })
  const html = (exercises) => renderToStaticMarkup(h(FuerzaFlow, {
    data: { exercises, mode: 'libre' }, onChange: () => {}, profile: {}, deloadHook: { isActive: false }, onTimerStart: () => {},
    workoutsHook: { ...workoutsHook, getLastWeightsForExercise: () => [] },
  }))

  it('agrupa el par con su título; el primero sin timer, el segundo 2:00; suelto C/D 1:15', () => {
    // Sentadilla Libre (A) + Flexiones (B) = par; Puente de Glúteo (C) suelto.
    const out = html([ent('cua_01'), ent('pec_03'), ent('glut_07')])
    expect((out.match(/data-par="/g) ?? []).length).toBe(1)
    expect(out).toContain('Par 1 · Hacé una serie de cada uno y después descansá')
    expect(out).not.toMatch(/superserie/i)
    expect((out.match(/Pasá al siguiente/g) ?? []).length).toBe(1)
    expect(out).toContain('⏱ 2:00')
    expect(out).toContain('⏱ 1:15')
  })
  it('sin pares compatibles: todos sueltos (A/B 2:00)', () => {
    const out = html([ent('cua_01'), ent('glut_01')])
    expect(out).not.toContain('data-par=')
    expect((out.match(/⏱ 2:00/g) ?? []).length).toBe(2)
  })
  it('el descanso elegido a mano se respeta, también en el primero del par', () => {
    const out = html([ent('cua_01', { restSecs: 90 }), ent('pec_03', { restSecs: 45 })])
    expect(out).toContain('⏱ 1:30')
    expect(out).toContain('⏱ 0:45')
    expect(out).not.toContain('Pasá al siguiente')
  })
})
