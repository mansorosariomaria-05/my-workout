import { describe, it, expect } from 'vitest'
import { computeStrengthProgress, estimated1RM, strengthHeadline, describeChange, setSummary, NEW_COLOR } from './strengthProgress.js'
import { DELTA_COLORS } from './delta.js'

const TODAY = '2026-11-12' // jueves; "Este mes" va del 01 al 12, y se compara contra el 01-12 de octubre

// Series como [reps, peso]
const ex = (exerciseId, sets, extra = {}) => ({ exerciseId, name: exerciseId, sets: sets.map(([reps, weight]) => ({ reps, weight })), ...extra })
const F = (date, exercises, extra = {}) => ({ type: 'fuerza', date, exercises, ...extra })
const desc = (ws) => [...ws].sort((a, b) => b.date.localeCompare(a.date))
const month = (ws) => computeStrengthProgress(desc(ws), 'month', TODAY)
const all = (ws) => computeStrengthProgress(desc(ws), 'all', TODAY)
const only = (ws) => month(ws).exercises[0]

describe('1RM estimado (Epley)', () => {
  it('peso × (1 + reps/30); con 1 repetición es el peso', () => {
    expect(estimated1RM(60, 1)).toBe(60)
    expect(estimated1RM(60, 10)).toBeCloseTo(80)
    expect(estimated1RM(100, 15)).toBeCloseTo(150)
  })

  it('la mejor serie es la de mayor 1RM, no la de mayor peso', () => {
    const row = only([F('2026-11-03', [ex('x', [[2, 50], [12, 40], [5, 45]])])])
    expect(row.current).toMatchObject({ weight: 40, reps: 12 }) // 56 contra 53,3 y 52,5
  })

  it('ignora las series con peso o reps vacíos', () => {
    const row = only([F('2026-11-03', [ex('x', [['', 90], [null, 80], [10, ''], [8, 20]])])])
    expect(row.current).toMatchObject({ weight: 20, reps: 8 })
    expect(month([F('2026-11-03', [ex('x', [['', 90], ['', '']])])]).exercises).toEqual([])
  })
})

describe('referencia y resultado', () => {
  it('la referencia es la mejor serie de la ÚLTIMA sesión anterior al período (no la mejor de siempre)', () => {
    const row = only([
      F('2026-09-01', [ex('x', [[10, 60]])]),
      F('2026-10-20', [ex('x', [[10, 40], [8, 40]])]),
      F('2026-11-03', [ex('x', [[10, 45]])]),
    ])
    expect(row.reference).toMatchObject({ weight: 40, reps: 10 })
    expect(row.status).toBe('better')
    expect(row.pct).toBeCloseTo(12.5)
  })

  it('igual y baja', () => {
    expect(only([F('2026-10-20', [ex('x', [[10, 40]])]), F('2026-11-03', [ex('x', [[10, 40]])])]).status).toBe('same')
    expect(only([F('2026-10-20', [ex('x', [[10, 40]])]), F('2026-11-03', [ex('x', [[8, 40]])])]).status).toBe('worse')
  })

  it('sin sesión anterior es "nuevo" y no cuenta en Y', () => {
    const p = month([F('2026-11-03', [ex('x', [[10, 40]])]), F('2026-11-10', [ex('x', [[10, 50]])])])
    expect(p.exercises[0]).toMatchObject({ status: 'new', reference: null, record: false })
    expect([p.improved, p.compared]).toEqual([0, 0])
  })

  it('en "Todo" la referencia es la primera sesión registrada; con una sola sesión es "nuevo"', () => {
    const ws = [F('2026-08-01', [ex('x', [[10, 20]])]), F('2026-10-20', [ex('x', [[10, 40]])]), F('2026-11-03', [ex('x', [[10, 30]])])]
    const row = all(ws).exercises[0]
    expect(row.reference).toMatchObject({ weight: 20 })
    expect(row.current).toMatchObject({ weight: 40 })
    expect(row).toMatchObject({ status: 'better', record: false })
    expect(all([F('2026-11-03', [ex('x', [[10, 40]])])]).exercises[0].status).toBe('new')
    expect(all(ws).comparable).toBe(false)
  })
})

describe('ejercicios por tiempo y sin peso', () => {
  it('por tiempo: se comparan los segundos, aunque tenga peso', () => {
    const plank = (date, secs, kg) => F(date, [ex('p', [[secs, kg]], { unit: 'secs' })])
    const row = only([plank('2026-10-20', 45, 20), plank('2026-11-03', 60, 10)])
    expect(row).toMatchObject({ metric: 'secs', status: 'better', pct: null })
    expect(describeChange(row)).toMatchObject({ main: '↑ +15 seg', sub: null })
    expect(setSummary(row.current, row.metric)).toBe('60 seg')
  })

  it('sin peso (vacío o 0): se comparan las repeticiones', () => {
    const row = only([F('2026-10-20', [ex('d', [[8, ''], [10, 0]])]), F('2026-11-03', [ex('d', [[12, null]])])])
    expect(row).toMatchObject({ metric: 'reps', status: 'better' })
    expect(describeChange(row)).toMatchObject({ main: '↑ +2 reps', sub: null })
    expect(setSummary(row.reference, row.metric)).toBe('10 reps')
  })

  it('sin peso ahora y con peso antes: no se mezclan (queda "nuevo")', () => {
    const row = only([F('2026-10-20', [ex('d', [[8, 20]])]), F('2026-11-03', [ex('d', [[12, 0]])])])
    expect(row).toMatchObject({ metric: 'reps', status: 'new' })
  })
})

describe('semanas de descarga', () => {
  it('las sesiones con deload no son ni referencia ni mejor serie del período', () => {
    const row = only([
      F('2026-10-10', [ex('x', [[10, 40]])]),
      F('2026-10-28', [ex('x', [[10, 20]])], { deload: true }),
      F('2026-11-03', [ex('x', [[10, 42.5]])]),
      F('2026-11-10', [ex('x', [[10, 90]])], { deload: true }),
    ])
    expect(row.reference.weight).toBe(40)
    expect(row.current.weight).toBe(42.5)
    expect(row.sessions).toBe(1)
  })

  it('un período con solo descargas no tiene filas', () => {
    const p = month([F('2026-11-03', [ex('x', [[10, 40]])], { deload: true })])
    expect(p).toMatchObject({ sessions: 0, deloadSessions: 1, exercises: [] })
  })
})

describe('récord', () => {
  const ws = (kg) => [F('2026-08-01', [ex('x', [[10, 50]])]), F('2026-10-20', [ex('x', [[10, 40]])]), F('2026-11-03', [ex('x', [[10, kg]])])]

  it('solo si supera el máximo histórico previo, no solo la referencia', () => {
    expect(only(ws(45))).toMatchObject({ status: 'better', record: false })
    expect(only(ws(50))).toMatchObject({ record: false }) // igualarlo no es récord
    expect(only(ws(52.5))).toMatchObject({ record: true })
  })

  it('una marca hecha en descarga también cuenta como previa', () => {
    const row = only([...ws(45).slice(1), F('2026-08-01', [ex('x', [[10, 80]])], { deload: true })])
    expect(row.record).toBe(false)
  })
})

describe('orden y los 5 que se muestran', () => {
  it('más sesiones primero; con empate, el hecho más recientemente', () => {
    const p = month([
      F('2026-11-02', [ex('a', [[10, 10]]), ex('b', [[10, 10]]), ex('c', [[10, 10]])]),
      F('2026-11-05', [ex('a', [[10, 10]])]),
      F('2026-11-09', [ex('c', [[10, 10]])]),
      F('2026-11-10', [ex('d', [[10, 10]])]),
    ])
    expect(p.exercises.map(e => e.key)).toEqual(['name:c', 'name:a', 'name:d', 'name:b'])
  })

  it('las alternativas con id propio se agrupan por nombre', () => {
    const alt = (id) => ex(id, [[10, 10]], { name: 'Remo inventado' })
    const p = month([F('2026-11-02', [alt('alt-0-1')]), F('2026-11-05', [alt('alt-0-2')])])
    expect(p.exercises).toHaveLength(1)
    expect(p.exercises[0].sessions).toBe(2)
  })
})

describe('volumen por sesión', () => {
  const ws = [
    F('2026-10-05', [ex('x', [[10, 20]])]),                          // 200
    F('2026-11-03', [ex('x', [[10, 30]])]),                          // 300
    F('2026-11-05', [ex('x', [[10, 40], [5, 40]])]),                 // 600
    F('2026-11-10', [ex('x', [[10, 99]])], { deload: true }),        // no entra
  ]

  it('volumen total dividido por las sesiones, sin las de descarga, y el del período anterior', () => {
    expect(month(ws).volume).toEqual({ current: 450, previous: 200 })
    expect(month(ws)).toMatchObject({ sessions: 2, deloadSessions: 1 })
  })

  it('sin sesiones en el período anterior, o en "Todo", no hay comparación', () => {
    expect(month(ws.slice(1)).volume.previous).toBeNull()
    expect(all(ws).volume.previous).toBeNull()
  })
})

describe('titular y textos de cambio', () => {
  const pair = (before, now) => only([F('2026-10-05', [ex('x', [before])]), F('2026-11-03', [ex('x', [now])])])

  it('mejoraste en X de Y: Y solo cuenta los que tienen referencia', () => {
    const p = month([
      F('2026-10-05', [ex('a', [[10, 10]]), ex('b', [[10, 10]])]),
      F('2026-11-03', [ex('a', [[10, 12]]), ex('b', [[10, 10]]), ex('nuevo', [[10, 10]])]),
    ])
    expect(strengthHeadline(p)).toBe('Mejoraste en 1 de 2 ejercicios')
  })

  it('sin mejoras y todo nuevo', () => {
    expect(strengthHeadline({ exercises: [{}, {}], improved: 0, compared: 2 })).toBe('Mantuviste tu nivel en 2 ejercicios')
    expect(strengthHeadline({ exercises: [{}], improved: 0, compared: 0 })).toBe('1 ejercicio nuevo en este período')
  })

  it('cambió el peso: kg y el % del 1RM estimado', () => {
    expect(describeChange(pair([10, 40], [10, 45]))).toEqual({ main: '↑ +5 kg', sub: '+13 %', color: DELTA_COLORS.better })
  })

  it('subió el peso pero bajó el 1RM: el color sigue al 1RM', () => {
    expect(describeChange(pair([12, 40], [5, 45]))).toMatchObject({ main: '↑ +5 kg', color: DELTA_COLORS.worse })
  })

  it('mismo peso: las repeticiones', () => {
    expect(describeChange(pair([8, 40], [10, 40]))).toEqual({ main: '↑ +2 reps', sub: 'mismo peso', color: DELTA_COLORS.better })
    expect(describeChange(pair([10, 40], [9, 40]))).toMatchObject({ main: '↓ −1 rep', color: DELTA_COLORS.worse })
  })

  it('igual y nuevo', () => {
    expect(describeChange(pair([10, 40], [10, 40]))).toEqual({ main: '= Igual', sub: null, color: DELTA_COLORS.same })
    expect(describeChange(only([F('2026-11-03', [ex('x', [[10, 40]])])]))).toEqual({ main: 'Nuevo', sub: null, color: NEW_COLOR })
  })
})
