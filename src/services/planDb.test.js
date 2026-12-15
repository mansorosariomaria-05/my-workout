// savePlanAnswers y savePlanGenerado escriben con merge solo sus campos: guardar respuestas no borra el plan
// generado, y generar no borra las respuestas.
import { describe, it, expect, vi } from 'vitest'

const { setDoc } = vi.hoisted(() => ({ setDoc: vi.fn(async () => {}) }))
vi.mock('../firebase', () => ({ db: {} }))
vi.mock('firebase/firestore', () => ({
  doc: (_db, ...path) => path.join('/'), setDoc, getDoc: vi.fn(), updateDoc: vi.fn(), collection: vi.fn(), addDoc: vi.fn(),
  getDocs: vi.fn(), query: vi.fn(), orderBy: vi.fn(), limit: vi.fn(), deleteDoc: vi.fn(), serverTimestamp: () => 'TS',
  Timestamp: { fromDate: vi.fn() },
}))

import { savePlanAnswers, savePlanGenerado } from './db'
import { emptyRespuestas } from '../utils/planAnswers'

describe('guardado del plan en Firestore', () => {
  it('respuestas: version, respuestas y actualizadoEl, con merge', async () => {
    await savePlanAnswers('u1', { ...emptyRespuestas(), objetivoPrincipal: 'masa' })
    const [ref, data, opts] = setDoc.mock.calls.at(-1)
    expect(ref).toBe('users/u1/data/plan')
    expect(Object.keys(data).sort()).toEqual(['actualizadoEl', 'respuestas', 'version'])
    expect(opts).toEqual({ merge: true })
  })
  it('plan generado: estado, factibilidad, semanas y generadoEl, con merge y sin respuestas', async () => {
    await savePlanGenerado('u1', { estado: 'generado', factibilidad: { riesgo: false }, semanas: [] })
    const [, data, opts] = setDoc.mock.calls.at(-1)
    expect(Object.keys(data).sort()).toEqual(['estado', 'factibilidad', 'generadoEl', 'motorVersion', 'semanas'])
    expect(opts).toEqual({ merge: true })
  })
  it('sin motor para el objetivo: solo el estado', async () => {
    await savePlanGenerado('u1', { estado: 'respuestas' })
    expect(setDoc.mock.calls.at(-1)[1]).toEqual({ estado: 'respuestas' })
  })
})
