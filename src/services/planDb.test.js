// savePlanAnswers escribe con merge solo sus campos: los campos viejos del plan de carrera (semanas, factibilidad,
// estado, motorVersion) quedan en Firestore sin tocar.
import { describe, it, expect, vi } from 'vitest'

const { setDoc } = vi.hoisted(() => ({ setDoc: vi.fn(async () => {}) }))
vi.mock('../firebase', () => ({ db: {} }))
vi.mock('firebase/firestore', () => ({
  doc: (_db, ...path) => path.join('/'), setDoc, getDoc: vi.fn(), updateDoc: vi.fn(), collection: vi.fn(), addDoc: vi.fn(),
  getDocs: vi.fn(), query: vi.fn(), orderBy: vi.fn(), limit: vi.fn(), deleteDoc: vi.fn(), serverTimestamp: () => 'TS',
  Timestamp: { fromDate: vi.fn() },
}))

import { savePlanAnswers } from './db'
import { emptyRespuestas } from '../utils/planAnswers'

describe('guardado del plan en Firestore', () => {
  it('respuestas: version, respuestas y actualizadoEl, con merge (no toca los campos viejos)', async () => {
    await savePlanAnswers('u1', { ...emptyRespuestas(), objetivoPrincipal: 'masa' })
    const [ref, data, opts] = setDoc.mock.calls.at(-1)
    expect(ref).toBe('users/u1/data/plan')
    expect(Object.keys(data).sort()).toEqual(['actualizadoEl', 'respuestas', 'version'])
    expect(opts).toEqual({ merge: true })
  })
})
