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
