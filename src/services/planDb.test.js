// savePlanAnswers escribe con merge solo sus campos: los campos viejos (respuestas v1, plan de carrera) quedan en
// Firestore sin tocar. En clases y caminata, los días que no van se borran con deleteField.
import { describe, it, expect, vi } from 'vitest'

const { setDoc } = vi.hoisted(() => ({ setDoc: vi.fn(async () => {}) }))
vi.mock('../firebase', () => ({ db: {} }))
vi.mock('firebase/firestore', () => ({
  doc: (_db, ...path) => path.join('/'), setDoc, getDoc: vi.fn(), updateDoc: vi.fn(), collection: vi.fn(), addDoc: vi.fn(),
  getDocs: vi.fn(), query: vi.fn(), orderBy: vi.fn(), limit: vi.fn(), deleteDoc: vi.fn(), serverTimestamp: () => 'TS',
  Timestamp: { fromDate: vi.fn() }, deleteField: () => 'BORRAR',
}))

import { savePlanAnswers } from './db'
import { emptyRespuestas } from '../utils/planAnswers'

describe('guardado del plan en Firestore', () => {
  it('respuestas v2: version, respuestas y actualizadoEl, con merge (no toca los campos viejos)', async () => {
    const semana = { lun: 'gimnasio', mar: 'descanso', mie: 'gimnasio', jue: 'descanso', vie: 'gimnasio', sab: 'descanso', dom: 'extra' }
    const respuestas = { ...emptyRespuestas(), objetivo: 'musculo', semana, caminata: { lun: true, mie: true, vie: true }, minutos: 45 }
    const devuelto = await savePlanAnswers('u1', respuestas)
    const [ref, data, opts] = setDoc.mock.calls.at(-1)
    expect(ref).toBe('users/u1/data/plan')
    expect(Object.keys(data).sort()).toEqual(['actualizadoEl', 'respuestas', 'version'])
    expect(data.version).toBe(2)
    expect(opts).toEqual({ merge: true })
    expect(data.respuestas.caminata).toEqual({ lun: true, mar: 'BORRAR', mie: true, jue: 'BORRAR', vie: true, sab: 'BORRAR', dom: 'BORRAR' })
    expect(Object.values(data.respuestas.clases).every(v => v === 'BORRAR')).toBe(true)
    expect(devuelto.respuestas.caminata).toEqual({ lun: true, mie: true, vie: true })
  })
})
