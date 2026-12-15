import { describe, it, expect } from 'vitest'
import { workoutCreatedMs, compareWorkoutsDesc, compareWorkoutsAsc, sortWorkoutsDesc } from './workoutOrder.js'

// Imita un Timestamp de Firestore (toMillis) y su forma serializada por JSON.stringify.
const ts = (ms) => ({ seconds: Math.floor(ms / 1000), nanoseconds: (ms % 1000) * 1e6, toMillis: () => ms })
const ids = (list) => list.map(w => w.id)

describe('workoutCreatedMs', () => {
  it('Timestamp de Firestore', () => expect(workoutCreatedMs({ createdAt: ts(1_700_000_000_123) })).toBe(1_700_000_000_123))
  it('serializado desde el caché (seconds/nanoseconds)', () => {
    const cached = JSON.parse(JSON.stringify({ createdAt: ts(1_700_000_000_500) }))
    expect(cached.createdAt.toMillis).toBeUndefined()
    expect(workoutCreatedMs(cached)).toBe(1_700_000_000_500)
    expect(workoutCreatedMs({ createdAt: { _seconds: 10, _nanoseconds: 0 } })).toBe(10_000)
  })
  it('número, Date y _draftCreatedAt', () => {
    expect(workoutCreatedMs({ createdAt: 42 })).toBe(42)
    expect(workoutCreatedMs({ createdAt: new Date(5000) })).toBe(5000)
    expect(workoutCreatedMs({ _draftCreatedAt: 7 })).toBe(7)
  })
  it('sin dato → null', () => {
    ;[{}, null, { createdAt: null }, { createdAt: 'x' }, { createdAt: {} }, { _draftCreatedAt: 'x' }].forEach(w => expect(workoutCreatedMs(w)).toBeNull())
  })
})

describe('compareWorkoutsDesc', () => {
  it('primero por fecha descendente', () => {
    const list = [{ id: 'a', date: '2026-12-01', createdAt: 999 }, { id: 'b', date: '2026-12-03', createdAt: 1 }, { id: 'c', date: '2026-12-02' }]
    expect(ids(sortWorkoutsDesc(list))).toEqual(['b', 'c', 'a'])
  })
  it('mismo día: el creado después va primero', () => {
    const list = [{ id: 'manana', date: '2026-12-10', createdAt: ts(1000) }, { id: 'tarde', date: '2026-12-10', createdAt: ts(5000) }]
    expect(ids(sortWorkoutsDesc(list))).toEqual(['tarde', 'manana'])
  })
  it('mismo día: el que no tiene dato queda después', () => {
    const list = [{ id: 'sin', date: '2026-12-10' }, { id: 'con', date: '2026-12-10', createdAt: ts(1) }]
    expect(ids(sortWorkoutsDesc(list))).toEqual(['con', 'sin'])
  })
  it('mismo día, a los dos les falta: orden estable', () => {
    const list = [{ id: 'x', date: '2026-12-10' }, { id: 'y', date: '2026-12-10' }, { id: 'z', date: '2026-12-10' }]
    expect(ids(sortWorkoutsDesc(list))).toEqual(['x', 'y', 'z'])
  })
  it('borrador pendiente contra uno sincronizado del mismo día', () => {
    const synced = { id: 's', date: '2026-12-10', createdAt: ts(1_000_000) }
    const draft = { id: 'd', date: '2026-12-10', _pendingSync: true, _draftCreatedAt: 2_000_000 }
    expect(ids(sortWorkoutsDesc([synced, draft]))).toEqual(['d', 's'])
    const olderDraft = { ...draft, _draftCreatedAt: 500_000 }
    expect(ids(sortWorkoutsDesc([olderDraft, synced]))).toEqual(['s', 'd'])
  })
  it('mezcla de caché serializado y Timestamp vivo', () => {
    const cached = JSON.parse(JSON.stringify({ id: 'cache', date: '2026-12-10', createdAt: ts(9000) }))
    const live = { id: 'live', date: '2026-12-10', createdAt: ts(3000) }
    expect(ids(sortWorkoutsDesc([live, cached]))).toEqual(['cache', 'live'])
  })
  it('importados a la medianoche de su fecha: el orden entre ellos no cambia', () => {
    const mid = new Date(2026, 11, 10).getTime()
    const list = [{ id: 'i1', date: '2026-12-10', createdAt: ts(mid) }, { id: 'i2', date: '2026-12-10', createdAt: ts(mid) }]
    expect(ids(sortWorkoutsDesc(list))).toEqual(['i1', 'i2'])
  })
  it('compareWorkoutsAsc es el inverso', () => {
    const a = { date: '2026-12-10', createdAt: 1 }
    const b = { date: '2026-12-10', createdAt: 2 }
    expect(compareWorkoutsAsc(a, b)).toBeLessThan(0)
    expect(compareWorkoutsDesc(a, b)).toBeGreaterThan(0)
  })
})
